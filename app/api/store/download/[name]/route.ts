import { blobStore } from "../../../../../lib/blob.mjs";
import { resolveDownload, slidingWindowAllow } from "../../../../../lib/download-core.mjs";
import { getSkillReleases, getSkillRoles } from "../../../../../lib/downloads";
import { hasSkillEntitlement } from "../../../../../lib/entitlements";
import { errorResponse, resolveOptionalCliActor, siteBase } from "../../../../../lib/http";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" } as const;
const hits = new Map<string, number[]>();

/** Fail-Closed 下载网关：
 *  - 免费 skill：无 Authorization → 302 签发短时私有 Blob URL（受匿名 IP 限频）；
 *    带有效 Bearer → 200 直出（CLI redirect:'error' 契约）+ X-Content-SHA256 / X-Skill-Version。
 *  - 闭源 paid_skill：仅当有效 Bearer 且（发布者本人或拥有实时生效权益）时 200 直出，否则 402 inactive。
 *  - 孤儿 release：不在 freeSkills/paidSkills 内一律 404 not_found。 */
export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const auth = await resolveOptionalCliActor(request);
  if (!auth.ok) return auth.response;
  const actor = auth.actor;

  if (!actor) {
    const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    if (!slidingWindowAllow(hits, ip, Date.now())) {
      return errorResponse(429, "rate_limited", "下载请求过于频繁，请稍后再试。", NO_STORE);
    }
  }

  const url = new URL(request.url);
  if (url.searchParams.get("format") !== "tar.gz") {
    return errorResponse(400, "invalid_format", "format 仅支持 tar.gz。", NO_STORE);
  }

  const [rows, roles] = await Promise.all([getSkillReleases(name), getSkillRoles()]);
  let entitled = false;
  if (roles.paidSkills.has(name) && actor) {
    entitled = actor.isPublisher || (await hasSkillEntitlement(actor.email, name));
  }

  const decision = resolveDownload({
    skill: name,
    version: url.searchParams.get("version") || null,
    rows,
    freeSkills: roles.freeSkills,
    paidSkills: roles.paidSkills,
    entitled,
  });
  if (!decision.ok) return errorResponse(decision.status, decision.error, decision.message, NO_STORE);

  const store = blobStore();
  if (actor) {
    let bytes: Buffer;
    try {
      bytes = await store.read(decision.row.blob_path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return errorResponse(404, "not_found", "不存在该对象。", NO_STORE);
      }
      return errorResponse(500, "internal", "服务器内部错误。", NO_STORE);
    }
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": "application/gzip",
        "x-content-type-options": "nosniff",
        "x-content-sha256": decision.row.sha256,
        "x-skill-version": decision.row.version,
        ...NO_STORE,
      },
    });
  }

  const location = await store.signedUrl(decision.row.blob_path, { base: siteBase(request) });
  return new Response(null, { status: 302, headers: { location, ...NO_STORE } });
}

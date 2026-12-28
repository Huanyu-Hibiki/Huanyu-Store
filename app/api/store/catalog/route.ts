import { resolveOptionalCliActor } from "../../../../lib/http";
import { listCatalog } from "../../../../lib/store";

export const dynamic = "force-dynamic";

/** 公开目录（默认仅 listed=true，无鉴权不校令牌）；传 ?all=1 时校验 Bearer，有效 publisher 返回含草稿全集。 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  let includeUnlisted = false;
  if (url.searchParams.get("all") === "1") {
    const auth = await resolveOptionalCliActor(request);
    if (!auth.ok) return auth.response;
    includeUnlisted = Boolean(auth.actor?.isPublisher);
  }
  const products = await listCatalog({ includeUnlisted });
  return Response.json({ products }, { headers: { "cache-control": "no-store" } });
}

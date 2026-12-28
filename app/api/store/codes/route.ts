import { listRedemptionCodes, mintRedemptionCodes } from "../../../../lib/entitlements";
import { isTargetSkill, validateMintCodesInput } from "../../../../lib/entitlements-core.mjs";
import { errorResponse, requirePublisherActor } from "../../../../lib/http";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" } as const;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 发布者管理：查询兑换码批次与核销状态（不返回哈希与明文，校验 UUID 与 skill 过滤参数）。 */
export async function GET(request: Request) {
  const gate = await requirePublisherActor(request);
  if (!gate.ok) return gate.response;
  const url = new URL(request.url);
  const rawBatch = url.searchParams.get("batch_id");
  const rawSkill = url.searchParams.get("skill");

  let batchId: string | undefined;
  if (rawBatch !== null && rawBatch !== "") {
    if (!UUID_RE.test(rawBatch.trim())) return errorResponse(400, "invalid_field", "batch_id 须为有效 UUID。", NO_STORE);
    batchId = rawBatch.trim();
  }
  let skill: string | undefined;
  if (rawSkill !== null && rawSkill !== "") {
    if (!isTargetSkill(rawSkill)) return errorResponse(400, "invalid_field", "skill 查询参数无效。", NO_STORE);
    skill = rawSkill;
  }

  const codes = await listRedemptionCodes({ batchId, skill });
  return Response.json({ codes }, { headers: NO_STORE });
}

/** 发布者管理：批量生成一次性兑换码（明文仅此次响应返回一次）。 */
export async function POST(request: Request) {
  const gate = await requirePublisherActor(request);
  if (!gate.ok) return gate.response;
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const parsed = validateMintCodesInput(body);
  if (!parsed.ok) return errorResponse(400, parsed.error, parsed.message, NO_STORE);
  const result = await mintRedemptionCodes({
    ...parsed.value,
    actorEmail: gate.email,
  });
  return Response.json({ ok: true, ...result }, { headers: NO_STORE });
}

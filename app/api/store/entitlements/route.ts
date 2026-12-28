import { grantEntitlement, listEntitlementGrants, revokeEntitlement } from "../../../../lib/entitlements";
import { isTargetSkill, normalizeEmail, validateGrantInput } from "../../../../lib/entitlements-core.mjs";
import { errorResponse, requirePublisherActor } from "../../../../lib/http";
import { CONTROL } from "../../../../lib/store-core.mjs";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" } as const;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 发布者管理：查询权益合约列表（可选 ?email=&skill=，非法过滤参数严格返 400 不静默全量返回）。 */
export async function GET(request: Request) {
  const gate = await requirePublisherActor(request);
  if (!gate.ok) return gate.response;
  const url = new URL(request.url);
  const rawEmail = url.searchParams.get("email");
  const rawSkill = url.searchParams.get("skill");

  let email: string | undefined;
  if (rawEmail !== null && rawEmail !== "") {
    const norm = normalizeEmail(rawEmail);
    if (!norm) return errorResponse(400, "invalid_field", "email 查询参数格式无效。", NO_STORE);
    email = norm;
  }
  let skill: string | undefined;
  if (rawSkill !== null && rawSkill !== "") {
    if (!isTargetSkill(rawSkill)) return errorResponse(400, "invalid_field", "skill 查询参数无效。", NO_STORE);
    skill = rawSkill;
  }

  const grants = await listEntitlementGrants({ email, skill });
  return Response.json({ grants }, { headers: NO_STORE });
}

/** 发布者管理：按邮箱手动授予单品或 '*' 全站权益（支持未注册买家预授权）。 */
export async function POST(request: Request) {
  const gate = await requirePublisherActor(request);
  if (!gate.ok) return gate.response;
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const parsed = validateGrantInput(body);
  if (!parsed.ok) return errorResponse(400, parsed.error, parsed.message, NO_STORE);
  const grant = await grantEntitlement({
    ...parsed.value,
    actorEmail: gate.email,
  });
  return Response.json({ ok: true, grant }, { headers: NO_STORE });
}

/** 发布者管理：吊销指定邮箱+skill（或有效 UUID grant_id）的有效权益并留存审计事件。 */
export async function DELETE(request: Request) {
  const gate = await requirePublisherActor(request);
  if (!gate.ok) return gate.response;
  let body: { email?: unknown; skill?: unknown; grant_id?: unknown; reason?: unknown } | null = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const email = normalizeEmail(body?.email);
  const hasSkill = body?.skill !== undefined && body?.skill !== null;
  const hasGrantId = body?.grant_id !== undefined && body?.grant_id !== null;
  const skill = hasSkill ? (typeof body?.skill === "string" && isTargetSkill(body.skill) ? body.skill : null) : undefined;
  const grantId = hasGrantId ? (typeof body?.grant_id === "string" && UUID_RE.test(body.grant_id.trim()) ? body.grant_id.trim() : null) : undefined;

  if (!email || skill === null || grantId === null || (!skill && !grantId)) {
    return errorResponse(400, "invalid_field", "须提供有效 email 以及合法 skill 或 UUID grant_id。", NO_STORE);
  }
  let reason: string | null = null;
  if (body?.reason !== undefined && body?.reason !== null) {
    if (typeof body.reason !== "string" || body.reason.length > 500 || CONTROL.test(body.reason)) {
      return errorResponse(400, "invalid_field", "reason 无效。", NO_STORE);
    }
    reason = body.reason.trim() || null;
  }
  const result = await revokeEntitlement({ email, targetSkill: skill, grantId, reason, actorEmail: gate.email });
  return Response.json({ ok: true, revoked_count: result.revokedCount }, { headers: NO_STORE });
}

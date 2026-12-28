import { cookies } from "next/headers";
import { getSessionEmail } from "../../../../lib/auth";
import { normalizeIp, SESSION_COOKIE } from "../../../../lib/auth-core.mjs";
import { slidingWindowAllow } from "../../../../lib/download-core.mjs";
import { redeemCode } from "../../../../lib/entitlements";
import { earlyResponse, errorResponse, sameOrigin } from "../../../../lib/http";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" } as const;
const REDEEM_WINDOW_MS = 15 * 60 * 1000;
const REDEEM_EMAIL_MAX = 10;
const REDEEM_IP_MAX = 20;
const emailHits = new Map<string, number[]>();
const ipHits = new Map<string, number[]>();

/** 买家自助激活兑换码（Web Cookie + 同源校验 + 邮箱与规范化 IP 独立双维限频 + 早退清空体）。 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return earlyResponse(request, 403, "forbidden", "非法来源请求。");
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const email = token ? await getSessionEmail(token) : null;
  if (!email) return earlyResponse(request, 401, "unauthorized", "请先登录邮箱账户后再激活兑换码。");

  const rawIp = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipKey = normalizeIp(rawIp) ?? "unknown";
  const now = Date.now();
  if (
    !slidingWindowAllow(emailHits, email, now, { windowMs: REDEEM_WINDOW_MS, max: REDEEM_EMAIL_MAX }) ||
    !slidingWindowAllow(ipHits, ipKey, now, { windowMs: REDEEM_WINDOW_MS, max: REDEEM_IP_MAX })
  ) {
    return earlyResponse(request, 429, "rate_limited", "尝试次数过多，请 15 分钟后再试。");
  }

  let body: { code?: unknown } | null = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  if (!body || typeof body.code !== "string") {
    return errorResponse(400, "invalid_code", "请提供兑换码。", NO_STORE);
  }
  const outcome = await redeemCode({ email, rawCode: body.code });
  if (!outcome.ok) return errorResponse(outcome.status, outcome.error, outcome.message, NO_STORE);
  return Response.json({ ok: true, grant: outcome.grant }, { headers: NO_STORE });
}

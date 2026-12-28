import { isPublisher } from "../../../../lib/device-core.mjs";
import { getCliTokenEmail } from "../../../../lib/device";
import { resolveUserEntitlements } from "../../../../lib/entitlements";
import { bearerToken, errorResponse } from "../../../../lib/http";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" } as const;

/** CLI 契约端点：Bearer 令牌 → {email, subscriptions, publisher}；
 *  '*' 全站通票已在服务端按当前目录 paid_skill 展开，零改动兼容 Huanyu-CLI v0.2.0。 */
export async function GET(request: Request) {
  const token = bearerToken(request);
  const email = token ? await getCliTokenEmail(token) : null;
  if (!email) return errorResponse(401, "unauthorized", "未登录或令牌无效", NO_STORE);
  const publisher = isPublisher(email, process.env.PUBLISHER_EMAILS);
  const resolved = await resolveUserEntitlements(email);
  return Response.json({ email, subscriptions: resolved.subscriptions, publisher }, { headers: NO_STORE });
}

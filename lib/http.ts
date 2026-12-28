import { getCliTokenEmail } from "./device";
import { isPublisher } from "./device-core.mjs";
import { drainBody } from "./publish-core.mjs";

/** 统一错误响应形状 {error: 机器可读码, message: 人类可读说明}，所有 API 路由复用；headers 可选（如 no-store）。 */
export function errorResponse(status: number, error: string, message: string, headers?: Record<string, string>): Response {
  return Response.json({ error, message }, { status, headers });
}

/** 写路由早退响应（任务 5 不变式「早退必须先清空」的收口助手）：未消费的请求体有界丢弃
 *  （不消费完就回响应会毒化 keep-alive 连接）；已被 json() 等消费过的自然跳过（再读会抛错）。 */
export async function earlyResponse(request: Request, status: number, error: string, message: string): Promise<Response> {
  if (request.body && !request.bodyUsed) await drainBody(request.body).catch(() => {});
  return errorResponse(status, error, message, { "cache-control": "no-store" });
}

/** 写路由（publish/products/releases/entitlements/codes）共用鉴权前奏：Bearer + publisher 双门槛；
 *  通过返回发布者邮箱，拒绝返回已清空请求体的早退 Response。 */
export async function requirePublisherActor(
  request: Request,
): Promise<{ ok: true; email: string } | { ok: false; response: Response }> {
  const token = bearerToken(request);
  const email = token ? await getCliTokenEmail(token) : null;
  if (!email) return { ok: false, response: await earlyResponse(request, 401, "unauthorized", "未登录或令牌无效") };
  if (!isPublisher(email, process.env.PUBLISHER_EMAILS)) {
    return { ok: false, response: await earlyResponse(request, 403, "not_a_publisher", "没有发布权限。") };
  }
  return { ok: true, email };
}

/** 兼容既有写路由签名：通过返回 null，否则返回 401/403 Response。 */
export async function requirePublisher(request: Request): Promise<Response | null> {
  const result = await requirePublisherActor(request);
  return result.ok ? null : result.response;
}

/** 可选 CLI Bearer 身份解析（ActorResolver 接缝）：
 *  - 无 Authorization 头 → { ok: true, actor: null }（匿名）
 *  - 带无效令牌 → { ok: false, response: 401 }（绝不静默降级为匿名）
 *  - 带有效令牌 → { ok: true, actor: { email, isPublisher } } */
export async function resolveOptionalCliActor(
  request: Request,
): Promise<{ ok: true; actor: { email: string; isPublisher: boolean } | null } | { ok: false; response: Response }> {
  const token = bearerToken(request);
  if (!token) return { ok: true, actor: null };
  const email = await getCliTokenEmail(token);
  if (!email) return { ok: false, response: errorResponse(401, "unauthorized", "未登录或令牌无效", { "cache-control": "no-store" }) };
  return { ok: true, actor: { email, isPublisher: isPublisher(email, process.env.PUBLISHER_EMAILS) } };
}

/** CSRF 纵深：浏览器专用端点的 Origin 校验——Origin 缺失或与请求主机不一致一律拒。
 *  比对基准是 Host 头（有 x-forwarded-host 时优先，反代/平台控制，不可伪造）；不用 request.url，
 *  dev 下其 host 固定为 localhost 与实际绑定地址不一致。任务 3 的 /api/cli/approve 等直接复用。 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const rawHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const host = rawHost ? rawHost.split(",")[0].trim() : "";
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** 站点基址（协议+主机，无路径）：配置了 SITE_ORIGIN（security L-1 规范源）就一律用它——
 *  请求头可被客户端伪造或被代理链污染，下发 URL（download_url 等）以部署声明的源为准，尾部斜杠归一；
 *  未配置回落 x-forwarded-* 与 Host 头（本地开发），反代链可能给逗号列表，取第一个。
 *  与 sameOrigin 同理不信任 request.url。 */
export function siteBase(request: Request): string {
  const configured = process.env.SITE_ORIGIN;
  if (configured) return configured.replace(/\/+$/, "");
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim();
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() || "http";
  return `${proto}://${host}`;
}

/** Authorization: Bearer <token> 解析；缺失或非 Bearer 方案返回 null。 */
export function bearerToken(request: Request): string | null {
  const match = request.headers.get("authorization")?.match(/^Bearer (.+)$/);
  const token = match ? match[1].trim() : "";
  return token || null;
}

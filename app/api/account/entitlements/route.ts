import { cookies } from "next/headers";
import { getSessionEmail } from "../../../../lib/auth";
import { SESSION_COOKIE } from "../../../../lib/auth-core.mjs";
import { isPublisher } from "../../../../lib/device-core.mjs";
import { resolveUserEntitlements } from "../../../../lib/entitlements";
import { errorResponse } from "../../../../lib/http";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" } as const;

/** 商店前台账户面板数据（Web Cookie 会话）：
 *  - 默认无有效会话返回 401；
 *  - 浏览器首屏静默探测传 ?optional=1 时返回 200 { authenticated: false, ... }，避免控制台红字报错。 */
export async function GET(request: Request) {
  const optional = new URL(request.url).searchParams.get("optional") === "1";
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const email = token ? await getSessionEmail(token) : null;
  if (!email) {
    if (optional) {
      return Response.json(
        { authenticated: false, email: null, publisher: false, has_all_access: false, active_skills: [], entitlements: [] },
        { headers: NO_STORE },
      );
    }
    return errorResponse(401, "unauthorized", "未登录或会话已过期", NO_STORE);
  }
  const publisher = isPublisher(email, process.env.PUBLISHER_EMAILS);
  const resolved = await resolveUserEntitlements(email);
  return Response.json(
    {
      authenticated: true,
      email,
      publisher,
      has_all_access: resolved.hasAllAccess,
      active_skills: [...resolved.activeSkills].sort(),
      entitlements: resolved.activeGrants,
    },
    { headers: NO_STORE },
  );
}

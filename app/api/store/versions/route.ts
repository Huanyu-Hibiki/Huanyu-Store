import { resolveOptionalCliActor, siteBase } from "../../../../lib/http";
import { downloadUrlFor } from "../../../../lib/publish-core.mjs";
import { listVersions } from "../../../../lib/releases";

export const dynamic = "force-dynamic";

/** 版本表（Fail-Closed 可见性隔离）：
 *  - 匿名/普通用户：仅暴露已上架商品的 free_skill（含 download_url/sha256）与 paid_skill（仅 latest+history），
 *    彻底隐藏未登记孤儿版本；
 *  - 认证发布者（Bearer + PUBLISHER_EMAILS）：额外包含孤儿版本，保障 hy product 与 publish --repo 预检；
 *  - 无效 Bearer 返回 401，不静默降级。 */
export async function GET(request: Request) {
  const auth = await resolveOptionalCliActor(request);
  if (!auth.ok) return auth.response;
  const includeOrphans = Boolean(auth.actor?.isPublisher);
  const { skills } = await listVersions(
    (skill, version) => downloadUrlFor(siteBase(request), skill, version),
    { includeOrphans },
  );
  return Response.json({ skills }, { headers: { "cache-control": "no-store" } });
}

import { getSql } from "./db";
import { RELEASES_PER_SKILL_MAX, compareVersions, isReleaseCountLimited, versionsPayload, type SkillVersions } from "./publish-core.mjs";

export type ReleaseGate =
  | { ok: true }
  | { ok: false; error: "version_exists" | "version_regression" | "version_limit"; message: string };

type ReleaseRow = { skill: string; version: string; sha256: string; notes: string | null; yanked: boolean; published_at: Date };

export async function storeRelease(input: {
  skill: string; version: string; sha256: string; size: number; notes: string | null; bytes: Buffer;
  write: (skill: string, version: string, bytes: Buffer) => Promise<{ path: string }>;
}): Promise<ReleaseGate> {
  const sql = getSql();
  try {
    return await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtext('releases:' || ${input.skill}))`;
      const rows = await tx<{ version: string }[]>`select version from releases where skill = ${input.skill}`;
      if (rows.some((row) => row.version === input.version))
        return { ok: false as const, error: "version_exists", message: "该版本已发布。" };
      const highest = rows.reduce<string | null>(
        (best, row) => (best === null || compareVersions(row.version, best) > 0 ? row.version : best), null);
      if (highest !== null && compareVersions(input.version, highest) < 0)
        return { ok: false as const, error: "version_regression", message: `${input.version} 低于已发布的最高版本 ${highest}，版本号只能递增。` };
      if (isReleaseCountLimited(rows.length))
        return { ok: false as const, error: "version_limit", message: `版本数已达上限 ${RELEASES_PER_SKILL_MAX}（下架不释放额度）。` };
      const blob = await input.write(input.skill, input.version, input.bytes);
      await tx`insert into releases (skill, version, sha256, size, notes, blob_path)
        values (${input.skill}, ${input.version}, ${input.sha256}, ${input.size}, ${input.notes}, ${blob.path})`;
      return { ok: true as const };
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505")
      return { ok: false, error: "version_exists", message: "该版本已发布。" };
    throw error;
  }
}

/** versions 载荷（Fail-Closed 可见性隔离）：
 *  - 默认/匿名（includeOrphans=false）：仅返回已登记商品的 free_skill/paid_skill，
 *    且 paid_skill 省略 download_url 与 sha256；
 *  - 认证发布者（includeOrphans=true）：额外包含孤儿版本以支撑 CLI product / publish --repo。 */
export async function listVersions(
  urlFor: (skill: string, version: string) => string,
  options: { includeOrphans?: boolean } = {},
): Promise<{ skills: Record<string, SkillVersions> }> {
  const sql = getSql();
  const [rows, products] = await Promise.all([
    sql<ReleaseRow[]>`select skill, version, sha256, notes, yanked, published_at from releases`,
    sql<{ free_skill: string | null; paid_skill: string | null; listed: boolean | null }[]>`select free_skill, paid_skill, listed from products`,
  ]);
  const freeSkills = new Set<string>();
  const paidSkills = new Set<string>();
  const catalogNames: string[] = [];
  for (const row of products) {
    if (!options.includeOrphans && row.listed === false) continue;
    if (row.free_skill) {
      freeSkills.add(row.free_skill);
      catalogNames.push(row.free_skill);
    }
    if (row.paid_skill) {
      paidSkills.add(row.paid_skill);
      catalogNames.push(row.paid_skill);
    }
  }
  return {
    skills: versionsPayload(rows, catalogNames, urlFor, {
      freeSkills,
      paidSkills,
      includeOrphans: Boolean(options.includeOrphans),
    }),
  };
}

export async function yankRelease(skill: string, version: string): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`update releases set yanked = true where skill = ${skill} and version = ${version} returning version`;
  return rows.length > 0;
}

export async function updateReleaseNotes(skill: string, version: string, notes: string | null): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`update releases set notes = ${notes} where skill = ${skill} and version = ${version} returning version`;
  return rows.length > 0;
}

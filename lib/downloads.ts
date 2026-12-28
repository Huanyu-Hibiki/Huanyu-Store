import { getSql } from "./db";

export type ReleaseTargetRow = { version: string; sha256: string; size: number; blob_path: string; yanked: boolean };

/** 某 skill 的全部版本行（download 裁决输入；yank 过滤在纯逻辑 resolveDownload）。 */
export async function getSkillReleases(skill: string): Promise<ReleaseTargetRow[]> {
  const sql = getSql();
  return sql<ReleaseTargetRow[]>`select version, sha256, size, blob_path, yanked from releases where skill = ${skill}`;
}

/** 目录角色白名单快照：
 *  - 仅 listed=true 的 free_skill 允许进入匿名下载白名单（未上架草稿保持 Fail-Closed 404）；
 *  - paid_skill 始终进入付费集合（匿名恒 402，已授权/发布者可下载内测）。 */
export async function getSkillRoles(): Promise<{ freeSkills: Set<string>; paidSkills: Set<string> }> {
  const sql = getSql();
  const rows = await sql<{ free_skill: string | null; paid_skill: string | null; listed: boolean | null }[]>`
    select free_skill, paid_skill, listed from products`;
  const freeSkills = new Set<string>();
  const paidSkills = new Set<string>();
  for (const row of rows) {
    if (row.free_skill && row.listed !== false) freeSkills.add(row.free_skill);
    if (row.paid_skill) paidSkills.add(row.paid_skill);
  }
  return { freeSkills, paidSkills };
}

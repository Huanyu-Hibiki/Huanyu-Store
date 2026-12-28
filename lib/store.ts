import { getSql } from "./db";
import { applyProductUpdate, isCanonicalSkillName } from "./store-core.mjs";

/** 目录/商品响应形状（向后兼容 CLI normalizeCatalog，并携带二期双版本陈列与演进字段）。 */
export type CatalogProduct = {
  id: string;
  name: string;
  summary: string;
  repo: string | null;
  page: string | null;
  free: { skill: string } | null;
  paid: { skill: string } | null;
  prices: Record<string, { amount: number; currency: string; interval?: string | null }>;
  category: string;
  listed: boolean;
  license: string | null;
  free_highlights: string[];
  pro_highlights: string[];
  included_skills: string[];
};

type ProductRow = {
  id: string;
  name: string;
  summary: string | null;
  repo: string | null;
  page: string | null;
  free_skill: string | null;
  paid_skill: string | null;
  prices: Record<string, unknown> | null;
  category: string | null;
  listed: boolean | null;
  license: string | null;
  free_highlights: string[] | null;
  pro_highlights: string[] | null;
  included_skills: string[] | null;
};

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function toCatalog(row: ProductRow): CatalogProduct {
  return {
    id: row.id,
    name: row.name,
    summary: row.summary ?? "",
    repo: row.repo,
    page: row.page,
    free: row.free_skill ? { skill: row.free_skill } : null,
    paid: row.paid_skill ? { skill: row.paid_skill } : null,
    prices: (row.prices ?? {}) as CatalogProduct["prices"],
    category: row.category ?? "未分类",
    listed: row.listed ?? true,
    license: row.license ?? null,
    free_highlights: asStringArray(row.free_highlights),
    pro_highlights: asStringArray(row.pro_highlights),
    included_skills: asStringArray(row.included_skills),
  };
}

/** 公开目录（默认仅 listed=true；发布者管理视角可传 includeUnlisted=true）。 */
export async function listCatalog(options: { includeUnlisted?: boolean } = {}): Promise<CatalogProduct[]> {
  const sql = getSql();
  const rows = options.includeUnlisted
    ? await sql<ProductRow[]>`select id, name, summary, repo, page, free_skill, paid_skill, prices,
        category, listed, license, free_highlights, pro_highlights, included_skills
        from products order by created_at, id`
    : await sql<ProductRow[]>`select id, name, summary, repo, page, free_skill, paid_skill, prices,
        category, listed, license, free_highlights, pro_highlights, included_skills
        from products where listed = true order by created_at, id`;
  return rows.map(toCatalog);
}

/** 按 id / free_skill / paid_skill 任一路径查找单个商品（用于 /store/[skill] 独立商品页）。 */
export async function findProductBySlug(
  slug: string,
  options: { includeUnlisted?: boolean } = {},
): Promise<CatalogProduct | null> {
  if (!isCanonicalSkillName(slug)) return null;
  const sql = getSql();
  const rows = options.includeUnlisted
    ? await sql<ProductRow[]>`select id, name, summary, repo, page, free_skill, paid_skill, prices,
        category, listed, license, free_highlights, pro_highlights, included_skills
        from products where id = ${slug} or free_skill = ${slug} or paid_skill = ${slug} limit 1`
    : await sql<ProductRow[]>`select id, name, summary, repo, page, free_skill, paid_skill, prices,
        category, listed, license, free_highlights, pro_highlights, included_skills
        from products where listed = true and (id = ${slug} or free_skill = ${slug} or paid_skill = ${slug}) limit 1`;
  return rows[0] ? toCatalog(rows[0]) : null;
}

export type UpsertResult =
  | { ok: true; product: CatalogProduct }
  | { ok: false; error: "invalid_field"; message: string };

function claimedSkill(constraint: string | undefined, skill: string, fields: unknown): string {
  if (constraint === "products_free_skill_key" && typeof (fields as { free?: unknown })?.free === "string")
    return (fields as { free: string }).free;
  if (constraint === "products_paid_skill_key" && typeof (fields as { paid?: unknown })?.paid === "string")
    return (fields as { paid: string }).paid;
  if (constraint === "products_skill_namespace_uniq") {
    const f = fields as { free?: unknown; paid?: unknown };
    if (typeof f?.paid === "string") return f.paid;
    if (typeof f?.free === "string") return f.free;
  }
  return skill;
}

/** 商品注册/合并更新（深模块入口）：按 id/free_skill/paid_skill 任一命中即合并更新，
 *  否则以 URL 规范名创建；事务首步取 advisory lock 串行化写入，消除并发创建穿窗。 */
export async function upsertProduct(skill: string, fields: unknown): Promise<UpsertResult> {
  if (!isCanonicalSkillName(skill)) return { ok: false, error: "invalid_field", message: "Skill 名无效。" };
  const sql = getSql();
  try {
    return await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtext('products:write'))`;
      const rows = await tx<ProductRow[]>`select id, name, summary, repo, page, free_skill, paid_skill, prices,
        category, listed, license, free_highlights, pro_highlights, included_skills
        from products for update`;
      const domain = rows.map(toCatalog);
      const index = domain.findIndex((item) => item.id === skill || item.free?.skill === skill || item.paid?.skill === skill);
      const existing = index === -1 ? null : domain[index];
      const others = index === -1 ? domain : domain.filter((_, i) => i !== index);
      const applied = applyProductUpdate(skill, fields, existing, others);
      if (!applied.ok) return applied;
      const next = applied.product;
      if (existing) {
        await tx`update products set
          name = ${next.name},
          summary = ${next.summary},
          repo = ${next.repo},
          page = ${next.page},
          free_skill = ${next.free?.skill ?? null},
          paid_skill = ${next.paid?.skill ?? null},
          prices = ${tx.json(next.prices)},
          category = ${next.category},
          listed = ${next.listed},
          license = ${next.license},
          free_highlights = ${tx.json(next.free_highlights)},
          pro_highlights = ${tx.json(next.pro_highlights)},
          included_skills = ${tx.json(next.included_skills)},
          updated_at = now()
          where id = ${existing.id}`;
      } else {
        await tx`insert into products (
          id, name, summary, repo, page, free_skill, paid_skill, prices,
          category, listed, license, free_highlights, pro_highlights, included_skills
        ) values (
          ${next.id}, ${next.name}, ${next.summary}, ${next.repo}, ${next.page},
          ${next.free?.skill ?? null}, ${next.paid?.skill ?? null}, ${tx.json(next.prices)},
          ${next.category}, ${next.listed}, ${next.license},
          ${tx.json(next.free_highlights)}, ${tx.json(next.pro_highlights)}, ${tx.json(next.included_skills)}
        )`;
      }
      return { ok: true as const, product: next };
    });
  } catch (error) {
    const pgError = error as { code?: string; constraint_name?: string };
    if (pgError?.code === "23505") {
      const claimed = claimedSkill(pgError.constraint_name, skill, fields);
      return { ok: false, error: "invalid_field", message: `${claimed} 已属于其他商品。` };
    }
    throw error;
  }
}

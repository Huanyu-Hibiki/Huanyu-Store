import { getSql } from "./db";
import { latestOf } from "./publish-core.mjs";
import { editorialSupplements, FALLBACK_SIGIL_PRODUCT, type SkillPreview } from "./skills";
import { findProductBySlug, listCatalog, type CatalogProduct } from "./store";

export type EditionMode = "oss" | "pro" | "dual";

export type ChangelogEntry = {
  skill: string;
  version: string;
  published_at: string;
  notes: string | null;
  yanked?: boolean;
};

export type StorefrontProduct = {
  id: string;
  title: string;
  name: string;
  displayName: string | null;
  displayNameEn: string | null;
  etymology: string | null;
  etymologyEn: string | null;
  description: string;
  summary: string;
  summaryEn: string | null;
  category: string;
  listed: boolean;
  license: string | null;
  repo: string | null;
  repoSlug: string | null;
  page: string;
  freeSkill: string | null;
  paidSkill: string | null;
  freeHosted: boolean;
  paidHosted: boolean;
  prices: CatalogProduct["prices"];
  freeHighlights: string[];
  freeHighlightsEn: string[];
  proHighlights: string[];
  includedSkills: string[];
  editionMode: EditionMode;
  editions: string[];
  latestVersion: string | null;
  freeVersion: string | null;
  paidVersion: string | null;
  history: ChangelogEntry[];
  keywords: string[];
  preview: SkillPreview | null;
};

type ReleaseSummaryRow = {
  skill: string;
  version: string;
  notes: string | null;
  yanked: boolean;
  published_at: Date;
};

function parseGithubSlug(repo: string | null): string | null {
  if (!repo) return null;
  try {
    const url = new URL(repo);
    if (url.hostname !== "github.com") return null;
    const parts = url.pathname.replace(/^\/+|\/+$/g, "").replace(/\.git$/, "").split("/");
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : null;
  } catch {
    return null;
  }
}

function deriveEditionMode(product: CatalogProduct): EditionMode {
  if (product.free && product.paid) return "dual";
  if (product.paid) return "pro";
  return "oss";
}

function editionsFor(mode: EditionMode, license: string | null): string[] {
  if (mode === "dual") return [license ? `开源 ${license}` : "开源版", "专业授权 Pro"];
  if (mode === "pro") return ["专业授权 Pro"];
  return [license ? `开源 ${license}` : "开源版"];
}

function buildProductView(
  product: CatalogProduct,
  releasesBySkill: Map<string, ReleaseSummaryRow[]>,
  fallbackVersion?: string | null,
): StorefrontProduct {
  const mode = deriveEditionMode(product);
  const supplement = editorialSupplements[product.id] ?? null;
  const freeRows = product.free ? (releasesBySkill.get(product.free.skill) ?? []) : [];
  const paidRows = product.paid ? (releasesBySkill.get(product.paid.skill) ?? []) : [];
  const freeVersion = freeRows.length ? latestOf(freeRows) : null;
  const paidVersion = paidRows.length ? latestOf(paidRows) : null;
  const latestVersion = paidVersion ?? freeVersion ?? fallbackVersion ?? null;

  const history: ChangelogEntry[] = [...paidRows, ...freeRows]
    .map((row) => ({
      skill: row.skill,
      version: row.version,
      published_at: new Date(row.published_at).toISOString(),
      notes: row.notes ?? null,
      ...(row.yanked ? { yanked: true } : {}),
    }))
    .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
    .slice(0, 12);

  return {
    id: product.id,
    title: supplement?.displayName ? `${supplement.displayName} · ${product.name}` : product.name,
    name: product.name,
    displayName: supplement?.displayName ?? null,
    displayNameEn: supplement?.displayNameEn ?? null,
    etymology: supplement?.etymology ?? null,
    etymologyEn: supplement?.etymologyEn ?? null,
    description: product.summary,
    summary: product.summary,
    summaryEn: supplement?.summaryEn ?? null,
    category: product.category,
    listed: product.listed,
    license: product.license,
    repo: product.repo,
    repoSlug: parseGithubSlug(product.repo),
    page: product.page ?? `/store/${encodeURIComponent(product.id)}`,
    freeSkill: product.free?.skill ?? null,
    paidSkill: product.paid?.skill ?? null,
    freeHosted: freeRows.some((row) => !row.yanked),
    paidHosted: paidRows.some((row) => !row.yanked),
    prices: product.prices,
    freeHighlights: product.free_highlights,
    freeHighlightsEn: supplement?.freeHighlightsEn ?? [],
    proHighlights: product.pro_highlights,
    includedSkills: product.included_skills,
    editionMode: mode,
    editions: editionsFor(mode, product.license),
    latestVersion,
    freeVersion,
    paidVersion,
    history,
    keywords: supplement?.keywords ?? [],
    preview: supplement?.preview ?? null,
  };
}

async function fetchReleasesMap(skills: string[]): Promise<Map<string, ReleaseSummaryRow[]>> {
  const map = new Map<string, ReleaseSummaryRow[]>();
  if (!skills.length) return map;
  const sql = getSql();
  const rows = await sql<ReleaseSummaryRow[]>`select skill, version, notes, yanked, published_at
    from releases where skill = any(${skills}) order by published_at desc`;
  for (const row of rows) {
    const list = map.get(row.skill) ?? [];
    list.push(row);
    map.set(row.skill, list);
  }
  return map;
}

/** 首页动态目录加载：配置了 DATABASE_URL 时严格以 DB 为唯一真相源；
 *  仅当无 DATABASE_URL（本地纯静态预览/构建）时回落首个真实商品 huanyu-sigil。 */
export async function getStorefrontCatalog(): Promise<StorefrontProduct[]> {
  if (!process.env.DATABASE_URL) {
    return [buildProductView(FALLBACK_SIGIL_PRODUCT, new Map(), "0.2.0")];
  }
  const products = await listCatalog({ includeUnlisted: false });
  const skills = products.flatMap((p) => [p.free?.skill, p.paid?.skill].filter((s): s is string => Boolean(s)));
  const releasesBySkill = await fetchReleasesMap(skills);
  return products.map((product) => buildProductView(product, releasesBySkill));
}

/** 独立商品页 /store/[skill] 加载：支持 id / free_skill / paid_skill 任一命中。 */
export async function getStorefrontProduct(slug: string): Promise<StorefrontProduct | null> {
  if (!process.env.DATABASE_URL) {
    if (slug === FALLBACK_SIGIL_PRODUCT.id || slug === FALLBACK_SIGIL_PRODUCT.free?.skill) {
      return buildProductView(FALLBACK_SIGIL_PRODUCT, new Map(), "0.2.0");
    }
    return null;
  }
  const product = await findProductBySlug(slug, { includeUnlisted: false });
  if (!product) return null;
  const skills = [product.free?.skill, product.paid?.skill].filter((s): s is string => Boolean(s));
  const releasesBySkill = await fetchReleasesMap(skills);
  return buildProductView(product, releasesBySkill);
}

import postgres from "postgres";
import { migrate } from "./migrate.mjs";

const SIGIL = {
  id: "huanyu-sigil",
  name: "huanyu-sigil",
  summary:
    "面向个人 IP 与个人产品的参数化 Logo 基因设计与触点编译 Skill——零第三方依赖（纯 Python 3.9+ 标准库 + 离线零 CDN HTML），从灵魂切片访谈、黑白裸奔审计、滑块微调到一键编译 Favicon / TSX / OG / CLI Banner。",
  repo: "https://github.com/Huanyu-Hibiki/huanyu-sigil",
  page: "/store/huanyu-sigil",
  free_skill: "huanyu-sigil",
  paid_skill: null,
  prices: {},
  category: "品牌与视觉",
  listed: true,
  license: "MIT",
  free_highlights: [
    "7 种参数化原型生成器（dna_forge.py）与离线零 CDN 滑块微调台（sigil_lab.py）",
    "brand-dna.json 母体/子体血缘继承协议（family / endorsed / standalone）与标准化 LOGO-DESIGN.md",
    "反 AI 科技味几何审计（sigil_audit.py）与黑白裸奔实景战场模拟器（battlefield_sim.py）",
    "全触点编译器（compile_touchpoints.py）：一键输出自适应 Favicon、双安全区头像、CSS Tokens、TSX、OG 卡与 CLI Banner",
  ],
  pro_highlights: [],
  included_skills: [],
};

const target = process.env.DATABASE_URL;
if (!target) {
  console.error("缺少 DATABASE_URL（示例：node --env-file=.env.local scripts/seed-sigil.mjs）");
  process.exit(1);
}

await migrate(target);
const sql = postgres(target, { max: 1 });
try {
  await sql`
    insert into products (
      id, name, summary, repo, page, free_skill, paid_skill, prices,
      category, listed, license, free_highlights, pro_highlights, included_skills
    ) values (
      ${SIGIL.id}, ${SIGIL.name}, ${SIGIL.summary}, ${SIGIL.repo}, ${SIGIL.page},
      ${SIGIL.free_skill}, ${SIGIL.paid_skill}, ${sql.json(SIGIL.prices)},
      ${SIGIL.category}, ${SIGIL.listed}, ${SIGIL.license},
      ${sql.json(SIGIL.free_highlights)}, ${sql.json(SIGIL.pro_highlights)}, ${sql.json(SIGIL.included_skills)}
    )
    on conflict (id) do update set
      name = excluded.name,
      summary = excluded.summary,
      repo = excluded.repo,
      page = excluded.page,
      free_skill = excluded.free_skill,
      category = excluded.category,
      listed = excluded.listed,
      license = excluded.license,
      free_highlights = excluded.free_highlights,
      updated_at = now()
  `;
  console.log("已幂等初始化首发商品：huanyu-sigil");
} finally {
  await sql.end({ timeout: 5 });
}

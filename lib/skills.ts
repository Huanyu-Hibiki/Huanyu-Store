export interface SkillSample {
  id: string;
  label: string;
  labelEn: string;
  inputLabel: string;
  inputLabelEn: string;
  input: string;
  inputEn: string;
  outputLabel: string;
  outputLabelEn: string;
  output: string;
  outputEn: string;
}

export interface SkillPreview {
  specimenTitle: string;
  specimenBadge: string;
  specimenCode: string;
  specimenFooterLeft: string;
  specimenFooterLeftEn: string;
  specimenFooterRight: string;
  specimenFooterRightEn: string;
  samples: SkillSample[];
}

export interface EditorialSupplement {
  id: string;
  displayName?: string;
  displayNameEn?: string;
  etymology?: string;
  etymologyEn?: string;
  keywords: string[];
  summaryEn?: string;
  freeHighlightsEn?: string[];
  preview?: SkillPreview;
}

/** 仓内可选的富文本交付示例与英文译文补充表（按 product.id 查表）。
 *  商品目录、版本、定价、开源/Pro 配对的唯一真相源在数据库 products + releases。 */
export const editorialSupplements: Record<string, EditorialSupplement> = {
  "huanyu-sigil": {
    id: "huanyu-sigil",
    displayName: "朱白",
    displayNameEn: "Zhubai",
    etymology:
      "取意两汉印章「朱文阳刻、白文阴刻」之朱白相间与清代邓石如「常计白以当黑，奇趣乃出」（包世臣《艺舟双楫》），对应拉丁语 sigillum（印章、信物）——先在黑白虚实里立住结构，再落印成全平台可继承的视觉基因。",
    etymologyEn:
      "Named after Han-dynasty dual-relief seals (vermilion positive & carved-white negative) and Qing seal master Deng Shiru's maxim 'count white as black' (recorded in Bao Shichen's Yizhou Shuangji), paired with Latin sigillum (seal, token) — prove structure in pure black-and-white contrast first, then cast inheritable brand DNA across every platform.",
    keywords: ["朱白", "计白当黑", "logo", "品牌", "视觉", "svg", "favicon", "brand-dna", "印章", "触点", "sigil"],
    summaryEn:
      "Parametric logo DNA design and touchpoint compiler skill for personal brands and indie products. Zero external dependencies (Python 3.9+ stdlib + offline zero-CDN HTML), from discovery interviews and greyscale geometry audits to one-command favicon, TSX, OG card, and CLI banner generation.",
    freeHighlightsEn: [
      "7 parametric archetypes (dna_forge.py) with an offline zero-CDN slider workbench (sigil_lab.py)",
      "Inheritable brand-dna.json lineage protocol (family / endorsed / standalone) and structured LOGO-DESIGN.md",
      "Anti-AI-slop geometric audit (sigil_audit.py) and greyscale real-world stress simulator (battlefield_sim.py)",
      "Touchpoint compiler (compile_touchpoints.py): adaptive favicon, dual safe-zone avatars, CSS tokens, TSX, OG, and CLI banners",
    ],
  },
};

/** 仅在无 DATABASE_URL 的本地静态预览/无库构建时使用的首个真实商品兜底定义。 */
export const FALLBACK_SIGIL_PRODUCT = {
  id: "huanyu-sigil",
  name: "huanyu-sigil",
  summary:
    "面向个人 IP 与个人产品的参数化 Logo 基因设计与触点编译 Skill——零第三方依赖（纯 Python 3.9+ 标准库 + 离线零 CDN HTML），把「画一张静态图」重构为「沉淀视觉基因 → 裸奔过审 → 交互微调 → 编译全平台上线资产」。",
  repo: "https://github.com/Huanyu-Hibiki/huanyu-sigil",
  page: "/store/huanyu-sigil",
  free: { skill: "huanyu-sigil" },
  paid: null as { skill: string } | null,
  prices: {} as Record<string, { amount: number; currency: string; interval?: string | null }>,
  category: "品牌与视觉",
  listed: true,
  license: "MIT",
  free_highlights: [
    "7 种参数化原型生成器（dna_forge.py）与离线零 CDN 滑块微调台（sigil_lab.py）",
    "brand-dna.json 母体/子体血缘继承协议（family / endorsed / standalone）与标准化 LOGO-DESIGN.md",
    "反 AI 科技味几何审计（sigil_audit.py）与黑白裸奔实景战场模拟器（battlefield_sim.py）",
    "全触点编译器（compile_touchpoints.py）：一键输出自适应 Favicon、双安全区头像、CSS Tokens、TSX、OG 卡与 CLI Banner",
  ],
  pro_highlights: [] as string[],
  included_skills: [] as string[],
};

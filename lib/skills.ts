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
  keywords: string[];
  summaryEn?: string;
  freeHighlightsEn?: string[];
  preview: SkillPreview;
}

/** 仓内可选的富文本交付示例与英文译文补充表（按 product.id 查表）。
 *  商品目录、版本、定价、开源/Pro 配对的唯一真相源在数据库 products + releases。 */
export const editorialSupplements: Record<string, EditorialSupplement> = {
  "huanyu-sigil": {
    id: "huanyu-sigil",
    keywords: ["logo", "品牌", "视觉", "svg", "favicon", "brand-dna", "印章", "触点", "sigil"],
    summaryEn:
      "Parametric logo DNA design and touchpoint compiler skill for personal brands and indie products. Zero external dependencies (Python 3.9+ stdlib + offline zero-CDN HTML), from discovery interviews and greyscale geometry audits to one-command favicon, TSX, OG card, and CLI banner generation.",
    freeHighlightsEn: [
      "7 parametric archetypes (dna_forge.py) with an offline zero-CDN slider workbench (sigil_lab.py)",
      "Inheritable brand-dna.json lineage protocol (family / endorsed / standalone) and structured LOGO-DESIGN.md",
      "Anti-AI-slop geometric audit (sigil_audit.py) and greyscale real-world stress simulator (battlefield_sim.py)",
      "Touchpoint compiler (compile_touchpoints.py): adaptive favicon, dual safe-zone avatars, CSS tokens, TSX, OG, and CLI banners",
    ],
    preview: {
      specimenTitle: "brand-dna.json",
      specimenBadge: "Origin → Endorsed",
      specimenCode: `{
  "origin": "焕羽 / HUANYU",
  "archetype": "modern-seal",
  "gates": ["greyscale-truth", "16px-lod", "anti-ai-slop"],
  "inheritance": {
    "child": "脉笺 / PulsePad",
    "mode": "endorsed"
  },
  "touchpoints": ["favicon.svg", "BrandLogo.tsx", "OG", "CLI"]
}`,
      specimenFooterLeft: "examples/01 & 02",
      specimenFooterLeftEn: "examples/01 & 02",
      specimenFooterRight: "零 CDN / Python 标准库",
      specimenFooterRightEn: "Zero CDN / Python stdlib",
      samples: [
        {
          id: "01-personal-ip-huanyu",
          label: "案例 01：个人 IP 母体（Origin）",
          labelEn: "Case 01: Personal IP Origin",
          inputLabel: "输入（Origin 模式）",
          inputLabelEn: "Input (Origin mode)",
          input: "为个人 IP「焕羽 / HUANYU」设计现代朱文印主标，沉淀可跨仓库继承的 brand-dna.json，同时输出社交双安全区头像与图文落款水印。",
          inputEn: "Design a modern vermilion seal mark for personal brand HUANYU, freeze an inheritable brand-dna.json, and export dual safe-zone social avatars plus editorial watermarks.",
          outputLabel: "交付产物：examples/01-personal-ip-huanyu/dist/",
          outputLabelEn: "Deliverables: examples/01-personal-ip-huanyu/dist/",
          output: "通过 sigil_audit.py --strict 黑白裸奔审计 → 输出 micro / standard / hero 三级光学 LOD、离线 logo-lab.html、LOGO-DESIGN.md 与 brand-dna.json。",
          outputEn: "Passes sigil_audit.py --strict in monochrome, then compiles micro / standard / hero optical LODs, offline logo-lab.html, LOGO-DESIGN.md, and brand-dna.json.",
        },
        {
          id: "02-personal-product-pulsepad",
          label: "案例 02：继承子体产品（Endorsed）",
          labelEn: "Case 02: Endorsed Product Child",
          inputLabel: "输入（Endorsed 继承模式）",
          inputLabelEn: "Input (Endorsed mode)",
          input: "为独立产品「脉笺 / PulsePad」派生产品标，读取母体 brand-dna.json 并选择 endorsed（隐性联名）继承度，采用 portal-frame 原型。",
          inputEn: "Derive a product mark for PulsePad by inheriting the parent brand-dna.json in endorsed mode using the portal-frame archetype.",
          outputLabel: "交付产物：examples/02-personal-product-pulsepad/dist/",
          outputLabelEn: "Deliverables: examples/02-personal-product-pulsepad/dist/",
          output: "自动继承母体朱砂与墨色 Token → 一键编译亮暗自适应 favicon.svg、brand-tokens.css、BrandLogo.tsx、README 片段与 CLI Banner。",
          outputEn: "Inherits parent vermilion and ink tokens, then compiles adaptive favicon.svg, brand-tokens.css, BrandLogo.tsx, README snippets, and CLI banner.",
        },
      ],
    },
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

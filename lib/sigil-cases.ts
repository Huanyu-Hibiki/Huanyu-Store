export interface SigilCasePalette {
  ink: string;
  accent: string;
  paper: string;
  darkSurface: string;
}

export interface SigilCaseAssets {
  master: string;
  micro: string;
  black: string;
  white: string;
  appLight: string;
  appDark: string;
  avatar: string;
}

export interface SigilCase {
  id: string;
  num: string;
  name: string;
  nameEn: string;
  category: string;
  categoryEn: string;
  summary: string;
  summaryEn: string;
  auditScore: string;
  anchors: number;
  colorsCount: number;
  strokeRatio: string;
  deliverables: string[];
  deliverablesEn: string[];
  palette: SigilCasePalette;
  prompt: string;
  markdownPrompt: string;
  assets: SigilCaseAssets;
}

function assetsFor(id: string): SigilCaseAssets {
  const base = `/showcase/huanyu-sigil/${id}`;
  return {
    master: `${base}/master.svg`,
    micro: `${base}/micro.svg`,
    black: `${base}/black.svg`,
    white: `${base}/white.svg`,
    appLight: `${base}/app-light.svg`,
    appDark: `${base}/app-dark.svg`,
    avatar: `${base}/avatar.svg`,
  };
}

function formatMarkdownPrompt(name: string, nameEn: string, prompt: string): string {
  return `### ${name}（${nameEn}）— Logo Prompt\n\n\`\`\`text\n${prompt}\n\`\`\``;
}

const HUANYU_PHOENIX_PROMPT =
  'Flat front-facing minimalist aerospace-tech phoenix logo mark for a personal creator brand named "焕羽" (HUANYU)—upgrading an ornate phoenix emblem into crisp modern Swiss geometric craft. A single unmistakable phoenix rising straight up inside an implied circular shield silhouette formed by two symmetric upward-sweeping aerodynamic wing blades, with razor-sharp bevels, precision-cut parallel negative-space channels between bold stylized wing segments (no tiny feathers), and a sleek streamlined phoenix head and flame core centered vertically. Color palette: deep aerospace navy-cobalt (#14234B) for the outer swept wings and ember vermilion (#D44522) for the rising central phoenix head, neck flame, and lower tail anchor on cool off-white (#F4F6FA). Flat solid vector fills only, strictly 2 colors, zero gradients, zero glow, zero drop shadows, zero 3D, zero circuit-board lines, zero dot-matrix particles, no text or Chinese characters inside the mark. Engineered to stay razor-sharp from 16px favicons to large dark-mode banners. Isolated on a solid pure white background.';

const HUANYU_EDITOR_PROMPT =
  'Flat front-facing minimalist East Asian chop seal logo mark for a native paper-and-ink Markdown editor named "Huanyu Editor". Inspired by a traditional vermilion white-text stone seal (朱砂白文活字方印) fused with crisp Swiss typographic order: a bold rounded squircle seal block in vermilion red (#A63B20) carved with clean negative-space cutouts—a vertical Markdown blockquote bar on the left paired with three stacked horizontal movable-type text blocks on the right (the bottom block intentionally shorter like a finished paragraph). Color palette: strictly monochrome vermilion seal red (#A63B20) on warm paper off-white (#FAF8F4), engineered to invert cleanly to crisp off-white or lifted coral-vermilion (#E26A50) on dark slate (#18191C). Flat solid vector geometry only, generous spacing, subtle rounded corners, zero gradients, zero shadows, zero 3D, zero quills, pens, pencils, notebooks, open books, gears, or decorative seal borders. Scales cleanly down to a simplified 2-block 16px favicon. Isolated on a solid warm off-white background.';

const ALLEY_PROMPT =
  'Flat front-facing minimalist logo design for an artisan neighborhood bakery named "Alley Bake" (with subtle Chinese text "巷口面包"). Warm Parisian vintage bakery aesthetic with a relaxed, handcrafted feel. Simple continuous monoline illustration of a freshly baked croissant and wheat stalks framed inside a soft arched doorway shape symbolizing a cozy alley. Color palette: warm golden crust (#C88D55), muted terracotta (#A65A38), and soft flour white (#FAF6F0). Clean vector lines, flat solid colors, no shadows, no gradients, charming retro serif typography. Designed to look great stamped on kraft paper bags and storefront awnings. Isolated on a solid soft off-white background.';

const TRAILHEAD_PROMPT =
  'Flat front-facing vintage outdoor emblem logo design for a camping and hiking gear brand named "Trailhead" (optional Chinese text "野径"). Classic American national park badge aesthetic. Bold symmetrical shield composition featuring simplified geometric pine trees, a peaked mountain ridge, an A-frame camping tent, and a winding trail path leading to a rising sun. Color palette: deep forest green (#1E3F2E), burnt ochre (#D17A22), and vintage cream (#F4ECE1). Thick uniform woodcut vector lines, flat solid fills, distressed-free crisp edges, rugged condensed sans-serif typography curved along the top and bottom borders. Suitable for screen printing on canvas totes and embroidered patches. Isolated on a solid off-white background.';

const RIDGELINE_PROMPT =
  'Flat front-facing ultra-minimalist geometric logo mark for a modern technical outdoor apparel brand named "Ridgeline" (with clean Chinese text "山脊线"). Sharp, sleek contemporary athletic aesthetic. An abstract single-stroke geometric icon forming interlocking jagged mountain peaks that cleverly mimic a rising chart or speed chevron using balanced negative space. Color palette: crisp charcoal black (#141414) and alpine glacier blue (#3A7CA5) on pure white. Flat vector precision, consistent stroke weight, sharp angles with subtle corner rounding, ultra-clean sans-serif wide-tracked typography below the mark. Scalable from small jacket zippers to large billboards. No 3D effects, no gradients. Isolated on a solid pure white background.';

const ZHANGS_PROMPT =
  'Flat front-facing modern industrial rebrand logo design for a heritage local hardware and repair shop named "张记五金修配" (with English subtext "ZHANG\'S HARDWARE"). Neo-vintage Japanese-meets-Bauhaus graphic design aesthetic—turning a traditional local shop into a trendy, trustworthy craft studio. Bold geometric icon cleverly merging a classic wrench, a hex nut, and the abstract structural strokes of the Chinese character "张" inside a strong rounded square frame. Color palette: industrial safety orange (#E05A2B), slate steel blue (#2B3A4A), and crisp off-white (#F4F1EA). Heavy flat vector shapes, zero gradients, zero metallic 3D rendering, clean blocky sans-serif typography. Looks striking on metal signboards, toolboxes, and worker aprons. Isolated on a solid off-white background.';

const SISTER_LI_PROMPT =
  'Flat front-facing modern rebrand logo design for a beloved local morning breakfast shop named "李姐早餐铺" (with subtle English text "SISTER LI"). Warm, cheerful, contemporary East Asian café aesthetic—transforming a humble street breakfast stall into a charming, high-aesthetic neighborhood brand. Simple playful flat vector icon of a bamboo steamer basket with rising swirls of steam that subtly form a smiling face, paired with a minimalist rising morning sun. Color palette: warm soy milk cream (#FBF6EE), toasted sesame red (#C84B31), and warm mustard yellow (#E8A838). Clean rounded vector strokes, friendly hand-crafted rounded typography, flat solid colors with zero gradients or shadows. Perfect for eco-friendly takeout boxes, enamel pins, and street-side lightboxes. Isolated on a solid warm cream background.';

export const SIGIL_SHOWCASE_CASES: SigilCase[] = [
  {
    id: "huanyu-phoenix",
    num: "01",
    name: "焕羽",
    nameEn: "HUANYU",
    category: "个人 IP / 品牌升级",
    categoryEn: "Personal IP Rebrand",
    summary:
      "从旧版 Stable Diffusion 发光凤图升级为航天锐翼双色矢量凤徽：剥离霓虹特效与碎羽，用对称双翼负形风道托起朱焰凤身，暗底自动提亮为冰川蓝配亮朱焰，并同步编译小篆字标与全端触点。",
    summaryEn:
      "Upgrades a legacy glowing Stable Diffusion phoenix into an aerospace-grade two-tone vector crest: strips neon clutter into symmetric beveled wing channels framing an ember-vermilion core, with dark-mode ice-blue lift and full touchpoints.",
    auditScore: "91/100",
    anchors: 151,
    colorsCount: 2,
    strokeRatio: "0.085",
    deliverables: [
      "master.svg",
      "micro.svg (16px)",
      "App Icon 亮/暗双色",
      "双安全区头像",
      "小篆锁排与水印",
      "brand-dna.json",
      "LOGO-DESIGN.md",
    ],
    deliverablesEn: [
      "master.svg",
      "micro.svg (16px)",
      "Light/Dark Dual-Tone Icons",
      "Safe-zone Avatars",
      "Seal Lockups & Watermarks",
      "brand-dna.json",
      "LOGO-DESIGN.md",
    ],
    palette: {
      ink: "#14234B",
      accent: "#D44522",
      paper: "#F4F6FA",
      darkSurface: "#0B101C",
    },
    prompt: HUANYU_PHOENIX_PROMPT,
    markdownPrompt: formatMarkdownPrompt("焕羽", "HUANYU", HUANYU_PHOENIX_PROMPT),
    assets: assetsFor("huanyu-phoenix"),
  },
  {
    id: "huanyu-editor",
    num: "02",
    name: "Huanyu Editor",
    nameEn: "HUANYU EDITOR",
    category: "原生应用 / 活字方印",
    categoryEn: "Native Markdown Editor",
    summary:
      "以朱砂白文活字方印承接个人 IP 背书血缘：仅 41 个锚点用真 evenodd 阴刻出 Markdown 引用竖柱与三层刀刻活字块，规避羽毛笔与书本俗套；16px Micro 版智能收敛为两段大块负形，零糊边。",
    summaryEn:
      "An endorsed vermilion stone-seal chop carved in 41 pure evenodd anchors: pairs a vertical Markdown blockquote bar with three movable-type blocks while ditching pen/book clichés, simplifying cleanly to a two-block 16px micro mark.",
    auditScore: "99/100",
    anchors: 41,
    colorsCount: 1,
    strokeRatio: "0.110",
    deliverables: [
      "master.svg",
      "micro.svg (16px)",
      "App Icon 亮/暗",
      "双安全区头像",
      "OG 卡与 CLI 字符标",
      "brand-dna.json",
      "LOGO-DESIGN.md",
    ],
    deliverablesEn: [
      "master.svg",
      "micro.svg (16px)",
      "Light/Dark App Icons",
      "Safe-zone Avatars",
      "OG Card & CLI Banner",
      "brand-dna.json",
      "LOGO-DESIGN.md",
    ],
    palette: {
      ink: "#A63B20",
      accent: "#E26A50",
      paper: "#FAF8F4",
      darkSurface: "#18191C",
    },
    prompt: HUANYU_EDITOR_PROMPT,
    markdownPrompt: formatMarkdownPrompt("Huanyu Editor", "HUANYU EDITOR", HUANYU_EDITOR_PROMPT),
    assets: assetsFor("huanyu-editor"),
  },
  {
    id: "alley-bake",
    num: "03",
    name: "巷口面包",
    nameEn: "Alley Bake",
    category: "手工烘焙 / 社区店铺",
    categoryEn: "Artisan Bakery",
    summary:
      "以拱门门廊定界，内收对称麦穗与几何化可颂；全圆角单线语法在牛皮纸袋油墨盖章与 16px Favicon 间保持同等清晰度。",
    summaryEn:
      "Frames symmetrical wheat stalks and a geometric croissant inside a warm arched doorway; uniform rounded monoline strokes stay crisp from kraft paper stamps down to a 16px favicon.",
    auditScore: "91/100",
    anchors: 45,
    colorsCount: 2,
    strokeRatio: "0.080",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "双安全区头像", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Safe-zone Avatars", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#A65A38",
      accent: "#C88D55",
      paper: "#FAF6F0",
      darkSurface: "#241B16",
    },
    prompt: ALLEY_PROMPT,
    markdownPrompt: formatMarkdownPrompt("巷口面包", "Alley Bake", ALLEY_PROMPT),
    assets: assetsFor("alley-bake"),
  },
  {
    id: "trailhead",
    num: "04",
    name: "野径",
    nameEn: "Trailhead",
    category: "户外露营 / 装备徽章",
    categoryEn: "Camping & Hiking Gear",
    summary:
      "去除做旧喷点与碎细松针，收敛为可丝网印刷与刺绣织章的等厚木刻矢量盾形；负形步道贯通底部，在单色黑白下结构不塌陷。",
    summaryEn:
      "Strips faux distress and fragile needles into a bold, uniform woodcut vector shield built for screen printing and embroidered patches, with a clean negative-space trail that holds in pure monochrome.",
    auditScore: "91/100",
    anchors: 81,
    colorsCount: 2,
    strokeRatio: "0.080",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "双安全区头像", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Safe-zone Avatars", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#1E3F2E",
      accent: "#D17A22",
      paper: "#F4ECE1",
      darkSurface: "#121C16",
    },
    prompt: TRAILHEAD_PROMPT,
    markdownPrompt: formatMarkdownPrompt("野径", "Trailhead", TRAILHEAD_PROMPT),
    assets: assetsFor("trailhead"),
  },
  {
    id: "ridgeline",
    num: "05",
    name: "山脊线",
    nameEn: "Ridgeline",
    category: "机能服饰 / 极简几何",
    categoryEn: "Technical Apparel",
    summary:
      "仅 32 个锚点完成山峰折线与速度尖角双关；严格锁定 60° 几何倾角与微圆切角，从冲锋衣拉链头到巨幅灯箱均可零损耗缩放。",
    summaryEn:
      "Uses just 32 vector anchors to fuse interlocking mountain peaks with a rising speed chevron; locked 60° geometry scales effortlessly from jacket zipper pulls to billboards.",
    auditScore: "99/100",
    anchors: 32,
    colorsCount: 2,
    strokeRatio: "0.088",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "中英锁排变体", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Bilingual Lockups", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#141414",
      accent: "#3A7CA5",
      paper: "#FFFFFF",
      darkSurface: "#141414",
    },
    prompt: RIDGELINE_PROMPT,
    markdownPrompt: formatMarkdownPrompt("山脊线", "Ridgeline", RIDGELINE_PROMPT),
    assets: assetsFor("ridgeline"),
  },
  {
    id: "zhangs-hardware",
    num: "06",
    name: "张记五金修配",
    nameEn: "Zhang's Hardware",
    category: "五金修配 / 工业重塑",
    categoryEn: "Industrial Hardware Rebrand",
    summary:
      "用真实 evenodd 负形把开口扳手、工业橙六角螺母与「张」字骨架锁进圆角方印；零 3D 金属渐变，在工具箱铭牌与工装围裙上极具辨识度。",
    summaryEn:
      "Carves an open-end wrench, safety-orange hex nut, and the structural strokes of「张」into a solid rounded chop using true evenodd negative space—built for metal signboards, toolboxes, and aprons.",
    auditScore: "99/100",
    anchors: 64,
    colorsCount: 2,
    strokeRatio: "0.095",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "招牌与围裙印版", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Signboard & Apron Plates", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#2B3A4A",
      accent: "#E05A2B",
      paper: "#F4F1EA",
      darkSurface: "#1A232D",
    },
    prompt: ZHANGS_PROMPT,
    markdownPrompt: formatMarkdownPrompt("张记五金修配", "Zhang's Hardware", ZHANGS_PROMPT),
    assets: assetsFor("zhangs-hardware"),
  },
  {
    id: "sister-li",
    num: "07",
    name: "李姐早餐铺",
    nameEn: "Sister Li's Breakfast",
    category: "东亚轻食 / 街角品牌",
    categoryEn: "East Asian Morning Café",
    summary:
      "两层圆角竹蒸笼托起半轮暖芥末黄朝阳，三缕热气负形自然勾勒出笑眼与微笑弧线；规避琐碎竹编细线，适配环保打包盒与珐琅胸针。",
    summaryEn:
      "A two-tier rounded bamboo steamer cradles a warm mustard morning sun while negative-space steam curves naturally into a welcoming smile—clean enough for takeout boxes, enamel pins, and street lightboxes.",
    auditScore: "92/100",
    anchors: 145,
    colorsCount: 2,
    strokeRatio: "0.085",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "双安全区头像", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Safe-zone Avatars", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#C84B31",
      accent: "#E8A838",
      paper: "#FBF6EE",
      darkSurface: "#1E1714",
    },
    prompt: SISTER_LI_PROMPT,
    markdownPrompt: formatMarkdownPrompt("李姐早餐铺", "Sister Li's Breakfast", SISTER_LI_PROMPT),
    assets: assetsFor("sister-li"),
  },
];

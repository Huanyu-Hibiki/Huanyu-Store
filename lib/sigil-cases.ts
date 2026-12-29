export interface SigilCasePalette {
  ink: string;
  accent: string;
  accentDark: string;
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
  tagline: string;
  taglineEn: string;
  summary: string;
  summaryEn: string;
  auditScore: string;
  anchors: number;
  colorsCount: number;
  strokeRatio: string;
  gapRatio: string;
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
    id: "alley-bake",
    num: "01",
    name: "巷口面包",
    nameEn: "Alley Bake",
    category: "手工烘焙 / 社区店铺",
    categoryEn: "Artisan Bakery",
    tagline: "巴黎街角手工烘焙 · 拱门麦穗可颂单线标",
    taglineEn: "Warm Parisian artisan bakery · Arched monoline croissant mark",
    summary:
      "以拱门门廊定界，内收对称麦穗与几何化可颂；全圆角单线语法在牛皮纸袋油墨盖章与 16px Favicon 间保持同等清晰度。",
    summaryEn:
      "Frames symmetrical wheat stalks and a geometric croissant inside a warm arched doorway; uniform rounded monoline strokes stay crisp from kraft paper stamps down to a 16px favicon.",
    auditScore: "91/100",
    anchors: 45,
    colorsCount: 2,
    strokeRatio: "0.080",
    gapRatio: "0.060",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "双安全区头像", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Safe-zone Avatars", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#A65A38",
      accent: "#C88D55",
      accentDark: "#E0A96D",
      paper: "#FAF6F0",
      darkSurface: "#241B16",
    },
    prompt: ALLEY_PROMPT,
    markdownPrompt: formatMarkdownPrompt("巷口面包", "Alley Bake", ALLEY_PROMPT),
    assets: assetsFor("alley-bake"),
  },
  {
    id: "trailhead",
    num: "02",
    name: "野径",
    nameEn: "Trailhead",
    category: "户外露营 / 装备徽章",
    categoryEn: "Camping & Hiking Gear",
    tagline: "国家公园木刻盾徽 · 山脊松林与 A 型帐篷",
    taglineEn: "National park woodcut shield · Pines, ridge & A-frame tent",
    summary:
      "去除做旧喷点与碎细松针，收敛为可丝网印刷与刺绣织章的等厚木刻矢量盾形；负形步道贯通底部，在单色黑白下结构不塌陷。",
    summaryEn:
      "Strips faux distress and fragile needles into a bold, uniform woodcut vector shield built for screen printing and embroidered patches, with a clean negative-space trail that holds in pure monochrome.",
    auditScore: "91/100",
    anchors: 81,
    colorsCount: 2,
    strokeRatio: "0.080",
    gapRatio: "0.055",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "双安全区头像", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Safe-zone Avatars", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#1E3F2E",
      accent: "#D17A22",
      accentDark: "#E8943A",
      paper: "#F4ECE1",
      darkSurface: "#121C16",
    },
    prompt: TRAILHEAD_PROMPT,
    markdownPrompt: formatMarkdownPrompt("野径", "Trailhead", TRAILHEAD_PROMPT),
    assets: assetsFor("trailhead"),
  },
  {
    id: "ridgeline",
    num: "03",
    name: "山脊线",
    nameEn: "Ridgeline",
    category: "机能服饰 / 极简几何",
    categoryEn: "Technical Apparel",
    tagline: "阶跃山脊 · 极简机能单笔速升符号",
    taglineEn: "Ascent pulse · Single-stroke geometric peak & speed chevron",
    summary:
      "仅 32 个锚点完成山峰折线与速度尖角双关；严格锁定 60° 几何倾角与微圆切角，从冲锋衣拉链头到巨幅灯箱均可零损耗缩放。",
    summaryEn:
      "Uses just 32 vector anchors to fuse interlocking mountain peaks with a rising speed chevron; locked 60° geometry scales effortlessly from jacket zipper pulls to billboards.",
    auditScore: "99/100",
    anchors: 32,
    colorsCount: 2,
    strokeRatio: "0.088",
    gapRatio: "0.062",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "中英锁排变体", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Bilingual Lockups", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#141414",
      accent: "#3A7CA5",
      accentDark: "#5CA4CE",
      paper: "#FFFFFF",
      darkSurface: "#141414",
    },
    prompt: RIDGELINE_PROMPT,
    markdownPrompt: formatMarkdownPrompt("山脊线", "Ridgeline", RIDGELINE_PROMPT),
    assets: assetsFor("ridgeline"),
  },
  {
    id: "zhangs-hardware",
    num: "04",
    name: "张记五金修配",
    nameEn: "Zhang's Hardware",
    category: "五金修配 / 工业重塑",
    categoryEn: "Industrial Hardware Rebrand",
    tagline: "日系包豪斯印记 · 扳手六角螺母融于「张」字",
    taglineEn: "Neo-vintage Bauhaus chop · Wrench, hex nut & character 张",
    summary:
      "用真实 evenodd 负形把开口扳手、工业橙六角螺母与「张」字骨架锁进圆角方印；零 3D 金属渐变，在工具箱铭牌与工装围裙上极具辨识度。",
    summaryEn:
      "Carves an open-end wrench, safety-orange hex nut, and the structural strokes of「张」into a solid rounded chop using true evenodd negative space—built for metal signboards, toolboxes, and aprons.",
    auditScore: "99/100",
    anchors: 64,
    colorsCount: 2,
    strokeRatio: "0.095",
    gapRatio: "0.060",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "招牌与围裙印版", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Signboard & Apron Plates", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#2B3A4A",
      accent: "#E05A2B",
      accentDark: "#F07446",
      paper: "#F4F1EA",
      darkSurface: "#1A232D",
    },
    prompt: ZHANGS_PROMPT,
    markdownPrompt: formatMarkdownPrompt("张记五金修配", "Zhang's Hardware", ZHANGS_PROMPT),
    assets: assetsFor("zhangs-hardware"),
  },
  {
    id: "sister-li",
    num: "05",
    name: "李姐早餐铺",
    nameEn: "Sister Li's Breakfast",
    category: "东亚轻食 / 街角品牌",
    categoryEn: "East Asian Morning Café",
    tagline: "晨光微暖 · 一笼笑意蒸笼与朝阳负形",
    taglineEn: "Morning warmth · Bamboo steamer basket & smiling steam sun",
    summary:
      "两层圆角竹蒸笼托起半轮暖芥末黄朝阳，三缕热气负形自然勾勒出笑眼与微笑弧线；规避琐碎竹编细线，适配环保打包盒与珐琅胸针。",
    summaryEn:
      "A two-tier rounded bamboo steamer cradles a warm mustard morning sun while negative-space steam curves naturally into a welcoming smile—clean enough for takeout boxes, enamel pins, and street lightboxes.",
    auditScore: "92/100",
    anchors: 145,
    colorsCount: 2,
    strokeRatio: "0.085",
    gapRatio: "0.055",
    deliverables: ["master.svg", "micro.svg (16px)", "App Icon 亮/暗", "双安全区头像", "brand-dna.json", "LOGO-DESIGN.md"],
    deliverablesEn: ["master.svg", "micro.svg (16px)", "Light/Dark App Icons", "Safe-zone Avatars", "brand-dna.json", "LOGO-DESIGN.md"],
    palette: {
      ink: "#C84B31",
      accent: "#E8A838",
      accentDark: "#F2BE54",
      paper: "#FBF6EE",
      darkSurface: "#1E1714",
    },
    prompt: SISTER_LI_PROMPT,
    markdownPrompt: formatMarkdownPrompt("李姐早餐铺", "Sister Li's Breakfast", SISTER_LI_PROMPT),
    assets: assetsFor("sister-li"),
  },
];

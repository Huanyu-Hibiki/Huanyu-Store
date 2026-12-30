import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

test("所有 7 组 huanyu-sigil 案例的 49 份 SVG 静态资源齐全且无危险脚本", () => {
  const casesSrc = readFileSync(path.join(ROOT, "lib/sigil-cases.ts"), "utf8");
  const ids = [...casesSrc.matchAll(/assetsFor\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.equal(ids.length, 7, "应包含 7 组案例");
  const variants = ["master.svg", "micro.svg", "black.svg", "white.svg", "app-light.svg", "app-dark.svg", "avatar.svg"];
  for (const id of ids) {
    for (const file of variants) {
      const full = path.join(ROOT, "public/showcase/huanyu-sigil", id, file);
      assert.ok(existsSync(full), `缺少静态资源: ${full}`);
      const svg = readFileSync(full, "utf8");
      assert.equal(/<script|foreignObject|\son[a-z]+\s*=/i.test(svg), false, `SVG 含潜在脚本: ${full}`);
    }
  }
});

test("lib/skills.ts 不得残留旧案例 PulsePad / 脉笺 / modern-seal", () => {
  const skillsSrc = readFileSync(path.join(ROOT, "lib/skills.ts"), "utf8");
  assert.equal(skillsSrc.includes("PulsePad"), false, "lib/skills.ts 仍残留 PulsePad");
  assert.equal(skillsSrc.includes("脉笺"), false, "lib/skills.ts 仍残留 脉笺");
  assert.equal(skillsSrc.includes("modern-seal"), false, "lib/skills.ts 仍残留 modern-seal");
});

test("lib/i18n 拆分静态词典且通用 proComingPoints 不硬编码 huanyu-sigil 专属字段", () => {
  const zhSrc = readFileSync(path.join(ROOT, "lib/i18n-zh.ts"), "utf8");
  const enSrc = readFileSync(path.join(ROOT, "lib/i18n-en.ts"), "utf8");
  const entrySrc = readFileSync(path.join(ROOT, "lib/i18n.ts"), "utf8");
  assert.equal(zhSrc.includes("brand-dna.json"), false, "zh 通用 i18n 不应硬编码 brand-dna.json");
  assert.equal(enSrc.includes("brand-dna.json"), false, "en 通用 i18n 不应硬编码 brand-dna.json");
  assert.ok(zhSrc.includes("satisfies SiteCopy"), "ZH_COPY 必须受 SiteCopy 静态类型约束");
  assert.ok(enSrc.includes("satisfies SiteCopy"), "EN_COPY 必须受 SiteCopy 静态类型约束");
  assert.ok(entrySrc.split("\n").length < 100, "lib/i18n.ts 入口应保持精简");
});

test("skill-detail.tsx 规格账本仅对 huanyu-sigil 渲染，不污染其他商品", () => {
  const src = readFileSync(path.join(ROOT, "components/skill-detail.tsx"), "utf8");
  assert.ok(
    src.includes('{product.id === "huanyu-sigil" && (\n            <aside className="detail-spec-ledger') ||
      src.includes('{product.id === "huanyu-sigil" && (\r\n            <aside className="detail-spec-ledger'),
    "detail-spec-ledger 必须限定仅对 huanyu-sigil 渲染",
  );
});

test("huanyu-sigil 具备「朱白」中文名与真实典故溯源，同时保持规范 slug 不变", () => {
  const skillsSrc = readFileSync(path.join(ROOT, "lib/skills.ts"), "utf8");
  assert.ok(skillsSrc.includes('displayName: "朱白"'), "应声明中文名「朱白」");
  assert.ok(skillsSrc.includes("邓石如") && skillsSrc.includes("艺舟双楫"), "典故应准确标明邓石如与《艺舟双楫》");
  assert.ok(skillsSrc.includes("sigillum"), "应说明对应拉丁语 sigillum");
  assert.ok(skillsSrc.includes('name: "huanyu-sigil"'), "FALLBACK_SIGIL_PRODUCT 规范名应保持 huanyu-sigil");

  const pageSrc = readFileSync(path.join(ROOT, "app/store/[skill]/page.tsx"), "utf8");
  assert.ok(pageSrc.includes("generateMetadata"), "独立商品页应导出 generateMetadata 以设置浏览器 title");
});

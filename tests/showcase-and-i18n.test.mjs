import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

test("所有 5 组 huanyu-sigil 案例的 35 份 SVG 静态资源齐全且无危险脚本", () => {
  const casesSrc = readFileSync(path.join(ROOT, "lib/sigil-cases.ts"), "utf8");
  const ids = [...casesSrc.matchAll(/assetsFor\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.equal(ids.length, 5, "应包含 5 组案例");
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

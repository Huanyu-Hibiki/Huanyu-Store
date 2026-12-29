# Handoff: Skillhub（Huanyu-Store）品牌标识升级、全站 UI 精修与 Home Repo 接入

- **生成时间**：2026-12-29 15:25 (UTC+8)
- **主体仓库**：`Huanyu-Store`（branch: `main`, HEAD: `2d4e02a`, working tree: clean, synced with `origin/main`）
- **关联仓库**：`huanyu-home`（branch: `main`, HEAD: `35bebc8`, working tree: clean, synced with `origin/main`）
- **参考母体仓库**：`huanyu-hub`（个人主页，品牌与视觉母体）、`huanyu-sigil`（Logo 基因设计与触点编译 Skill）

---

## 1. 当前目标与可判定完成标准

- **本阶段总目标**：
  1. 将 `huanyu-sigil` 与 `Huanyu-Store` 规范登记到 `huanyu-home`，并建立零副本漂移的外部 Skill 投影机制；
  2. 使用 `huanyu-sigil` 为 `Huanyu-Store`（Skillhub）设计并上线与 `huanyu-hub` 同源的凤凰 × 技能扩展品牌标识与全套图标；
  3. 使用 `oil-ui` 诊断并落地 `Huanyu-Store` 全站（`/`、`/store/[skill]`、`/cli`）设计感升级、双语页面标题与微动效。
- **完成标准（均已达成）**：
  - `huanyu-home`：`uv run python scripts/home.py check` 0 errors，`uv run python tests/verify_repo.py` 7/7 通过，`huanyu-sigil` 已投影至 `.agents/skills/` 与 `.cursor/skills/`。
  - `Huanyu-Store`：主标 `sigil_audit.py --strict` `99/100`（0 FAIL / 0 WARN）；`npm run check`、`npm run lint`、`npm test`、`npm run build` 全通；生产服 Playwright `scripts/verify-ui.mjs` 与 `shoot.mjs`（首页浅/暗/390px、详情页、`/cli` 浅/暗/390px）全部 `issues: []`、`lint: []`；全部改动已推送至 `origin/main`。

---

## 2. 已确认决策与明确不做（Out of Scope）

### 已确认决策
- **外部 Skill 零拷贝指针接入**：在 `huanyu-home/skills-local/sources.json` 使用 `${REPOS_ROOT}/huanyu-sigil/skills` 声明外部源，经 `scripts/home.py sync` 透传 `--extra-skills-dir` 投影，不向 `huanyu-home` 复制源码副本（遵循 `huanyu-home/docs/adr/0002-decouple-home-shell-from-agent-kit.md`）。
- **品牌方向拍板（方案 C · 翎阵构元）**：`family` 血缘继承 `huanyu-hub` 航天锐翼凤徽，保留居中朱焰凤身与圆弧包络，双翼重构为模块化插件羽块矩阵 + 肩部双朱焰激活技能块；浅底 `#14234B` + `#D44522`（on `#F5F0E6`），暗底 `#93B4FF` + `#FF6B47`（on `#111211`）。
- **品牌命名与双语标题**：
  - 顶栏 `.brand-name` 与页脚统一为 `Skillhub`。
  - 网页 `<title>`（`lib/site-meta.ts`）：中文 `SkillHub · 焕羽 AI Agent Skills 商店`；英文 `SkillHub · Huanyu AI Agent Skills Store`（SSR、首帧 `BOOT_SCRIPT` 与 `useLocale()` 三处同步）。
- **视觉语言收口**：全站主卡统一对齐 `DESIGN.md` 的 `.survey-card`（`6px` 圆角、`1px` 细描边、四角 L 形测绘角标 + 悬停单次光学扫描微光）；保留首页正文禁止中点 `·`、`环宇`、`skills.huanyu.dev` 的既有约束；Pro 未开放时不虚构定价/假数据，采用非对称主次栏（`1.55fr / 0.85fr`）。

### 明确不做（Out of Scope）
- 未改动后端 API、数据库 Schema、认证/兑换逻辑或 `lib/blob.mjs` 测试假存储实现。
- 未执行 `huanyu-home` 的全局宿主同步（`scripts/home.py sync --global --apply`）。
- 未在 `Huanyu-Store` 启动本地 Postgres 数据库跑 61 项 DB 集成测试。

---

## 3. 已完成进展与客观证据

### `huanyu-home`（已推送 `35bebc8`）
- `repos/projects.md`：更新 `huanyu-sigil` 远端 URL 为 `https://github.com/Huanyu-Hibiki/huanyu-sigil.git`，新增 `Huanyu-Store` 指针。
- `skills-local/sources.json`、`skills-local/README.md`、`scripts/home.py`、`tests/test_home_repo.py`：支持 `${REPOS_ROOT}` 与 `path_overrides` 外部 Skill 源发现，叠加顺序 `agent-kit` → `sources.json` → `skills-local/<skill>/`。
- **核验**：
  - `uv run python scripts/home.py check` → `OK (pointers=13, errors=0, warnings=4)`（4 warning 为本机未克隆的其他仓库）
  - `uv run python scripts/home.py sync --apply` → `.agents/skills` & `.cursor/skills` 均同步为 `55 skills +1 extra`
  - `uv run python tests/verify_repo.py` → `Ran 7 tests ... OK`

### `Huanyu-Store`（已推送 `741214d` → `2d4e02a`）
- `741214d` **品牌与图标系统**：
  - 组件与图标：`components/brand-mark.tsx`（双 LOD `<28px` 自动切 micro）、`app/icon.svg`（暗黑冰川蓝+亮朱焰自适应）、`app/favicon.ico`、`app/apple-icon.png`、`public/icon-192.png`、`public/icon-512.png`、`public/maskable-512.png`、`public/site.webmanifest`（绝对路径）、`app/layout.tsx`（挂载 `manifest`）、`DESIGN.md`。
  - 冻结品牌真相源：`docs/brand/brand-dna.json`、`docs/brand/LOGO-DESIGN.md`、`docs/brand/USAGE-GUIDE.md`、`docs/brand/cli-banner.txt`、`docs/brand/huanyu-skillhub-master.svg`（`99/100`）、`docs/brand/huanyu-skillhub-micro.svg`。
- `f584481` **双语 `<title>` 与顶栏品牌名**：
  - `lib/site-meta.ts`、`app/layout.tsx`、`lib/i18n.ts`、`components/topbar.tsx`、`scripts/verify-ui.mjs`。
- `bf16470` **全站 5 项设计感升级（含独立视觉盲审复核修复）**：
  - `components/sigil-specimen.tsx`（`SurveyCorners`、`HeroSurveyDial`、`SigilFlagshipSpecimen`、`SigilSampleVisual`）、`components/storefront.tsx`、`components/acquisition.tsx`、`components/skill-detail.tsx`、`components/topbar.tsx`、`components/theme-toggle.tsx`、`app/globals.css`、`lib/i18n.ts`、`scripts/verify-ui.mjs`。
- `f0956ac` **`/cli` 润色、全站微动效与生产验证**：
  - `app/cli/page.tsx`（`.survey-card`、返回导航、RFC 8628 标识、左细线防钓鱼注记、终端登录命令提示条）、`app/globals.css`（`.page-stage-top/1/2/3`、`.survey-scan-sheen`、`input::placeholder` WCAG `>= 4.5:1`）。
- `2d4e02a`：`AGENTS.md`（Next.js `next dev` 自动追加的升级提示块）。
- **核验命令与结果（均针对最终代码实测）**：
  - `npm run check`（`tsc --noEmit`）→ 0 errors
  - `npm run lint`（`eslint .`）→ 0 errors
  - `npm test` → `pass 84, fail 0, skipped 61`（未配 `TEST_DATABASE_URL` 跳过 DB 集成组）
  - `npm run build` → Next.js 16.5.3 Turbopack 编译成功（451ms），`/apple-icon.png`、`/icon.svg`、`/cli`、`/`、`/store/[skill]` 全部生成
  - 生产服 `next start` + `STORE_URL=http://127.0.0.1:3096 node scripts/verify-ui.mjs` → `huanyu-skillhub desktop + mobile + i18n UI verification passed.`
  - `oil-ui/scripts/shoot.mjs` 实机截图（首页浅/暗/390px、`/store/huanyu-sigil`、`/cli` 浅/暗/390px）→ 全部 `issues: []`、`lint: []`

---

## 4. 阻塞点、未决假设与已知风险

1. **Turbopack 既有警告（非本轮引入）**：`next build` 时 `lib/blob.mjs:64`（本地假存储 `path.resolve(fakeRoot())`）触发 1 条动态文件系统追踪警告；生产部署若担心 serverless bundle 体积，可按提示加 `/*turbopackIgnore: true*/`。
2. **DB 集成测试与已登录态 `/cli` 画面未覆盖**：本机未配置 `TEST_DATABASE_URL`，61 项 DB 集成测试与 `/cli` 已登录设备码批准态、多商品上架后的 `Catalog` 两列目录实机截图未跑；后续接入真实数据库或上架第 2 个 Skill 时需补截一次 `Catalog` 与 `/cli` 已登录态。
3. **本机其他 Harness 全局 Skill 投影未刷新**：`huanyu-home` 仅刷新了仓内 `.agents/skills/` 与 `.cursor/skills/`；如要在独立打开其他子仓时也能直接调用 `/huanyu-sigil`，需运行 `uv run python scripts/home.py sync --global --apply`。
4. **未提交的本交接文档本身**：本文件落盘在 `Huanyu-Store/docs/handoff/` 后尚未 commit/push，跨机接手前需按需提交。

---

## 5. 推荐下一棒动作

1. **接手先验新鲜度**：
   - 在 `Huanyu-Store` 运行 `git status -sb` 与 `git log -n 3 --oneline`，确认 `HEAD` 仍为 `2d4e02a`（或检查后续新提交）。
2. **若继续推进生产上线 / Vercel 部署**：
   - 先读 `Huanyu-Store/README.md`（环境变量表）与 `Huanyu-Store/docs/brand/USAGE-GUIDE.md`；
   - 按需处理 `lib/blob.mjs:64` 的 Turbopack 追踪警告并配置 `TEST_DATABASE_URL` 跑通全量 145 项测试；
   - 部署后在真实域名核验 `/icon.svg`、`/apple-icon.png`、`/site.webmanifest` 与暗黑模式标签页图标切换。
3. **若继续上架新 Skill（如 `huanyu-stilus`）**：
   - 先读 `Huanyu-Store/lib/storefront-data.ts` 与 `Huanyu-Store/components/catalog.tsx`；上架第 2 个商品后首页会自动展开两列 `Catalog`，建议用 `oil-ui/scripts/shoot.mjs` 复查目录筛选条与卡片对齐。
4. **接手完成后的清理**：消费完本交接后，将本文件移至 `docs/handoff/archive/`。

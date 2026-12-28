# 2026-12-28 `Huanyu-Store` 二期与开源/Pro 双版本实施计划

本文件为已确认实施蓝图的仓库落盘版本，完整交互审阅记录见会话产物 `implementation_plan.md`。

## 核心决策锁定
- **首发旗舰商品**：`huanyu-sigil`（`https://github.com/Huanyu-Hibiki/huanyu-sigil`，`v0.2.0`，MIT），直接使用规范名 `huanyu-sigil`（不臆造中文别称）。
- **主题与布局**：完全同步个人主页 `huanyu-hub` 的「宣纸 `paper`（浅色默认）/ 玄墨 `ink`（深色）」双主题、`BrandMark` 航天锐翼凤徽、24px 测绘点阵与青玉（开源）/ 朱砂（Pro）语义色；首页采用 **变体 A（展厅目录布局）**，独立商品页 `/store/[skill]` 采用 **变体 B（左右双栏开源 vs Pro 对比）**。
- **数据库结构**：[005_store_v2_oss_pro_entitlements.sql](../../db/migrations/005_store_v2_oss_pro_entitlements.sql)（原地加固 `products` + 多源 `entitlement_grants` + 不可变 `entitlement_events` + `redemption_codes`）。

## 垂直切片与测试 Seam
1. **Slice 1（DB 005 & Catalog 演进）**：迁移 `005`、`store-core.mjs`（新字段 + `null` 清空 + 单方案删除 + 纯 Pro 建档）、`store.ts`、`GET /api/store/catalog`（`listed` 过滤 + 发布者 `?all=1`）、`GLOSSARY.md` + `ADR-001`。Seam：`tests/store-core.test.mjs`、`tests/store.test.mjs`、`tests/migrate.test.mjs`、`tests/cli-contract.test.mjs`。
2. **Slice 2（多源权益与兑换码）**：`lib/entitlements-core.mjs` + `lib/entitlements.ts` + `GET /api/auth/me`（`*` 展开）+ `/api/account/entitlements` + `/api/account/redeem` + `/api/store/entitlements` + `/api/store/codes`。Seam：`tests/entitlements-core.test.mjs`、`tests/entitlements.test.mjs`。
3. **Slice 3（Fail-Closed 下载与 `/versions` 加固）**：`lib/download-core.mjs` + `lib/downloads.ts` + `lib/publish-core.mjs` + `lib/releases.ts` + `/api/store/download/[name]` + `/api/store/versions`。Seam：`tests/download-core.test.mjs`、`tests/publish-core.test.mjs`、`tests/download.test.mjs`、`tests/publish.test.mjs`、`tests/lifecycle.test.mjs`。
4. **Slice 4（同步 `huanyu-hub` 双主题前台 + 真实登录兑换 + `/store/[skill]`）**：`lib/storefront-data.ts`、`scripts/seed-sigil.mjs`、`app/globals.css`、`app/layout.tsx`、`components/brand-mark.tsx`、`components/theme-toggle.tsx`、`components/storefront.tsx`、`components/catalog.tsx`、`components/account.tsx`、`components/acquisition.tsx`、`app/store/[skill]/page.tsx`、`components/skill-detail.tsx`、`app/cli/page.tsx` 主题同步、`scripts/verify-ui.mjs`。Seam：`npm run check`、`npm run lint`、`npm run build`、`tests/catalog.test.mjs`、`scripts/verify-ui.mjs`。
5. **Slice 5（`Huanyu-CLI` 最小契约同步）**：`DEFAULT_API` 更新为 `https://skills.huanyu.dev`、发布者 `versions(catalog, token)` 透传、安装配对免费包后温和 `pro_hint`、`docs/skill-convention.md` 补全 Defer 规范。Seam：`Huanyu-CLI` `npm test` + `npm pack --dry-run`。

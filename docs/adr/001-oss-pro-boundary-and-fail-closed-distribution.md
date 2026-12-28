# ADR-001：开源 `skill` 与闭源 `skill-pro` 分界、Fail-Closed 分发与多源权益账本

**日期**：2026-12-28

## 背景与约束
`Huanyu-Store` 同时服务开源引流（`Huanyu-Skills` 合集索引 + 各独立开源 GitHub 仓库）与闭源 `skill-pro` 商业交付（经由 `Huanyu-CLI` 鉴权安装）。一期将未登记的孤儿 release 按免费包放行且缺少真实权益层，存在先 `publish` 后 `product` 导致闭源泄露的窗口；同时未来需要兼容闲鱼/私域兑换码、管理员人工授权与在线支付退款多源共存，且保持 `Huanyu-CLI v0.2.0` 零破坏兼容。

## 最终决定
1. **双通道 + 超集覆盖**：开源 `skill` 以独立 GitHub 仓为源码源并可选同步托管至商店（双通道）；`skill-pro` 为闭源完整超集，与开源版同属一个 `products` 条目，安装时由 CLI 原子替换开源版；`products.included_skills` 预留为未来附赠配套闭源子 skill 演进槽位。
2. **白名单 Fail-Closed 安全边界**：仅明确登记在 `products.free_skill` 的包允许匿名 302 下载；孤儿版本对匿名请求返回 `404` 并从公开 `/api/store/versions` 隐藏（仅认证发布者可见）；公开 `/versions` 对 `paid_skill` 仅暴露 `latest` 与 `history`，隐藏 `download_url` 与 `sha256`。
3. **原地加固 `products` + 多源不可变权益账本**：保留 `products` 单表并加跨列防撞触发器 `trg_products_disjoint_skills`；权益层拆为多源合约现态 `entitlement_grants`（按规范化邮箱支持预授权，按 `(source_type, source_provider, source_ref)` 隔离）+ 不可变追加账本 `entitlement_events`（带 `idempotency_key`）+ 哈希单次 `redemption_codes`；`GET /api/auth/me` 将 `*` 全站通票按当前目录 `paid_skill` 展开输出，零改动兼容 `Huanyu-CLI v0.2.0`。

## 放弃的备选与理由
- **开源严格只走 GitHub、商店仅管闭源**：虽简化下载，但浪费已建成的一期免费通道与 CLI 统一更新体验，且失去 `hy install <free>` 后的 Pro 转化入口。
- **单行覆盖式 `entitlements(email, skill)`**：表少一张，但用户同时拥有订阅与兑换买断、或退款 Webhook 到达时会静默覆盖历史与误伤其他来源，后期迁移代价极高。
- **将 `products` 拆为 `product_skills` / `product_prices` / `skill_inclusions` 四表**：过早引入多表联查与破坏性迁移，对当前首发单品 `huanyu-sigil` 阶段收益低于复杂度。

## 后果
- 彻底关闭孤儿闭源包泄露面，且发布者先 `publish` 再 `product` 的工作流在 CLI 透传 Bearer token 后依然通畅。
- 未来接入 Stripe / 第三方支付只需新增 `EntitlementSource` Webhook 适配器写入 `entitlement_grants` + `entitlement_events`，无需改表或改动下载与 `/auth/me` 逻辑。

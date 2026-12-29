# Huanyu-Store 视觉与主题规范（同步 `huanyu-hub`）

自二期起，商店视觉语言与个人主页 `huanyu-hub` 完全同源，采用「**宣纸展厅里的造物者目录**」双主题系统：

- **双主题 Token**：默认 `paper`（宣纸浅底 `#f5f0e6` / 卡面 `#fcf9f2`），一键切换 `ink`（玄墨深底 `#111211` / 卡面 `#171917`），与个人主页共享 `localStorage('huanyu-theme')` 键与 `html[data-theme]` 契约。
- **语义色彩分工**：
  - **青玉（`--accent-jade`）**：开源版 `skill`、MIT/开源徽标、开源可用状态。
  - **朱砂（`--accent-vermilion`）**：闭源专业版 `skill-pro`、兑换解锁主动作、专业授权徽标。
  - **琥珀（`--accent-amber`）**：首发标记与状态提示。
- **品牌标识与测绘质感**：基于 `huanyu-hub` 航天锐翼凤徽做 `family` 血缘派生的 `BrandMark`（**翎阵构元 · 模块化锐翼凤徽**，浅底航天蓝 `#14234B` + 朱焰 `#D44522` / 暗底冰川蓝 `#93B4FF` + 亮朱焰 `#FF6B47`，规范与 DNA 见 `docs/brand/LOGO-DESIGN.md` 与 `docs/brand/brand-dna.json`）、24px 测绘点阵底纹、`.tech-rule-bottom` / `.tech-rule-top` 微刻度细线与 `.survey-card` 四角测绘框。
- **页面结构**：
  - `/` 首页采用 **展厅目录布局（变体 A）**：首发旗舰 `huanyu-sigil` 展陈卡 + 同源两列青玉/朱砂左竖线细线目录 + 真实 `hy` 设备码装配区；所有商品直接使用规范名（不臆造中文别称）。
  - `/store/[skill]` 采用 **左右双栏工作台（变体 B）**：左栏开源版（GitHub + `npx skills add` + `hy install`），右栏专业授权版（定价 + Pro 亮点 + 实时权益态 / 兑换码激活），下方附实测交付示例与版本更新日志。
  - `/cli` 与首页共享同一双主题 Token 与 `TopBar`。

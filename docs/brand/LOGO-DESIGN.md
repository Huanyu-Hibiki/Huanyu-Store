# LOGO-DESIGN.md — huanyu-skillhub（HUANYU SKILLHUB）

> 标准化 Logo 设计规范 v1.0（人机共读，同步自 `brand-dna.json`）· 任何衍生变体、前端组件或生图 Prompt 须遵守本文件。

## 1. Identity & Lineage（身份与血缘）
- **品牌名**：huanyu-skillhub / `HUANYU SKILLHUB`
- **Handle / Slug**：`@huanyu-skillhub`（`huanyu-skillhub`）
- **一句话定位**：翎阵构元 · 焕羽 AI Agent Skills 商店
- **实体类型**：`personal-product`
- **血缘归属**：`@huanyu`（继承模式：`family`）
- **唯一主角与风格**：`custom-svg`（自定义纯净矢量结构）

## 2. Form & Line Grammar（造型与线条规范）
- **线条性格**：克制微圆切角（Refined Micro-Rounded） · 均衡稳重（Medium-Bold，16px 最优）
- **端点与转角**：微圆/平直混用，外框柔和、内切利落
- **基准画布**：`viewBox="0 0 256 256"`（整数网格，坐标 `<= 2` 位小数）
- **关键几何度量**：
  - 笔画粗细比 `stroke_ratio`: `0.085`（`≈ 21.8px @256`；Micro 加粗后 `≈ 1.63px @16`）
  - 最小留白间隙 `gap_ratio`: `0.060`（`≈ 15.4px @256`，防缩小时粘连）
  - 圆角张力 `corner_ratio`: `0.14`（主容器 `rx ≈ 27.4px @196`）
  - 光学重心偏移 `optical_offset_y`: `0.000`（负值微上移补偿视觉下沉）
- **角度纪律**：斜线与切口严格锁定 `0° / 15° / 30° / 45° / 60° / 75° / 90°`（允许偏差 `<= 0.3°`）。
- **负形规则**：所有镂空/内洞使用真实 `fill-rule="evenodd"` 或分离路径；**严禁**在深色图形上盖白色补丁做假挖孔。

## 3. Color System（色彩系统与 WCAG）
- **面积比例**：`70%` 主识别形态（`ink`） / `20%` 辅助识别或结构锚点（`accent`） / `10%` 环境留白与描述信息。

| 角色 | Hex | RGB | 对比度与用法 |
| --- | --- | --- | --- |
| **Ink（主墨）** | `#14234B` | `rgb(20, 35, 75)` | 对 Paper `13.5:1` · 浅底主体 |
| **Accent（强调色）** | `#D44522` | `rgb(212, 69, 34)` | 对 Paper `4.0:1` · 记忆重音 / 色底瓷砖 |
| **Accent Dark（暗底强调）** | `#FF6B47` | `rgb(255, 107, 71)` | 对 Dark `6.7:1` · 暗黑模式提亮 |
| **Paper（浅底）** | `#F5F0E6` | `rgb(245, 240, 230)` | 主展示/头像浅底 |
| **Dark Surface（深底）** | `#111211` | `rgb(17, 18, 17)` | 暗黑 UI / Favicon 深底 |

- **反转规则**：深底自动将 `ink` 切至 `#F5F6F8` 并启用 `accent_dark`；纯色 `accent` 底上须同时把 `ink` 与 `accent` 替换为高对比单色（`#FFFFFF` 或 `#141619`）。

## 4. Typography & CJK Lockup（字体与中英双语锁排）
- **中文配对（开源免商用）**：`Songti SC, Noto Serif CJK SC, Source Han Serif SC, Noto Serif SC, serif`
- **英文配对**：`Inter, -apple-system, BlinkMacSystemFont, PingFang SC, sans-serif`
- **等宽代码/Handle**：`JetBrains Mono, SF Mono, Menlo, monospace`
- **中文字标原则**：先字后概念、低可见度改造优先；复杂中文名走「结构选型卡 + 共享基线锁排」，不在主标 SVG 中强塞 LLM 盲写汉字路径。
- **锁排模数**：图形与文字间距取主标高度的 `0.35–0.5×`，中英文共享同一水平视觉轴线；正式印刷或商标注册前需在矢量工具中 *转曲（Create Outlines）*。

## 5. Optical Scale & LOD（多尺度光学分级）
| 档位 | 适用尺寸 | 策略 |
| --- | --- | --- |
| **Hero** | `>= 128px` | 完整结构与精致重音细节 |
| **Standard** | `32–128px` | 均衡母版（默认导航、README、名片） |
| **Micro** | `16–24px` | 笔画 `+20%`、间隙 `+25%`、剔除细碎装饰点 |

- **最小尺寸红线**：`< 32px` 强制使用 `micro.svg` 或自适应 `favicon.svg`。

## 6. Container & Safe Zones（容器与安全区）
- **容器风格**：`squircle`（应用图标圆角 `22.5%`）
- **四周留白（Clear Space）**：至少保留画布宽度的 `15%`
- **圆形头像（X / GitHub / Discord）**：主标居中缩放 `62%`，防止四角裁切
- **圆角方标（微信 / macOS）**：主标居中缩放 `66%`
- **PWA Maskable Icon**：核心视觉落在中心 `80%` 安全圆内
- **Social Banner（`1500×500`）**：左下角 `x: 0–280, y: 260–500` 留给头像覆盖

## 7. Living Motion & Terminal Identity（微态与终端）
- **动效语法**：`slit-breathe`（必须包在 `@media (prefers-reduced-motion: no-preference)` 内）
- **终端字符标**：随 `product/cli-banner.txt` 输出纯 Unicode 方块字符标，零强制 ANSI 依赖。

## 8. Rendering & Image-Gen Contract（工艺路由与生图契约）
- **推荐路径**：**矢量骨架 + 生图精修（hybrid-ref）**
  - 判定依据：当前原型兼顾结构识别与形象亲和力（如角色/印记/动态折带）。建议先以确定性矢量 PNG 作参考图锁死轮廓比例，再按需调用生图模型探索质感、表情或氛围延展。
- **宿主双通道规则**：
  - 具备生图能力的模型（Gemini / ChatGPT / Grok / `image-generator`）：在判定适合生图时，按本规范与 `prompts/image-gen-prompts.md` **附参考图直接调用**并逐字核验；
  - 不具备生图能力的模型：输出 `prompts/image-gen-prompts.md` 与参考图路径，交由用户在专业生图模型中生成。
- **陈词滥调黑名单**：拼图块、机械齿轮、电源插头、四角星、芯片引脚、神经网络点阵、发光圆环、外挂角标加号；避免杂乱纹理与不可复现的微小细节。

## 9. Hard Don'ts & Quality Gate（红线与质量门禁）
- 严禁拉伸/压扁/擅自旋转主标；
- 严禁添加模糊阴影、外发光、玻璃拟态滤镜掩盖弱图形；
- 严禁在终稿主标保留活 `<text>`、内嵌位图或 `>= 10` 个装饰性点阵小圆；
- 严禁将生图模型重绘或篡改过的氛围图当作正式 Logo 源文件；
- 当前主标评分：`99/100`（锚点 `109` · 颜色 `2` 种）。

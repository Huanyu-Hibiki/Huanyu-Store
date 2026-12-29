# huanyu-skillhub（HUANYU SKILLHUB）视觉识别使用手册

> 由 `huanyu-sigil` 触点编译器自动生成 · 模式：`product` · 继承母体：`@huanyu`（模式：`family`）

## 1. 审计与质量基线
- 主标评分：`99/100`（锚点 `109` · 颜色 `2` 种）
- 本次 PNG / ICO 渲染后端：`chrome`。

## 2. 色彩系统与 WCAG 对比度
| 角色 | Hex | 对比度参考 |
| --- | --- | --- |
| Ink（主墨） | `#14234B` | 对 Paper `13.5:1` |
| Accent（强调色） | `#D44522` | 对 Paper `4.0:1` |
| Accent Dark（暗底强调） | `#FF6B47` | 对 Dark `6.7:1` |
| Paper（浅底） | `#F5F0E6` | — |
| Dark Surface（深底） | `#111211` | — |

## 3. 安全区与最小尺寸
- **安全留白（Clear Space）**：四周至少保留画布宽度的 `15%` 无干扰空间。
- **最小尺寸**：`< 32px` 强制使用 `svg/micro.svg` 或自适应 `icons/favicon.svg`。
- **圆形头像**：使用 `icons/avatar-circle.svg`（核心图形处于 `64%` 圆形安全区内）。
- **圆角方头像（微信 / macOS）**：使用 `icons/avatar-rounded.svg` 或 `icons/app-icon-*.svg`。

## 4. 中英字体与授权提示
- 中文默认配对：`Songti SC, Noto Serif CJK SC, Source Han Serif SC, Noto Serif SC, serif`
- 英文默认配对：`Inter, -apple-system, BlinkMacSystemFont, PingFang SC, sans-serif`
- 等宽代码配对：`JetBrains Mono, SF Mono, Menlo, monospace`
- 商标与印刷前请确认字体商用许可，并在矢量软件中对双语锁排文字执行 *转曲（Create Outlines）*；`svg/master.svg` 本身零 `<text>`，可直接投入数字与印刷生产。

## 5. 误用清单（Don'ts）
- 不拉伸、不压扁、不擅自旋转主标；
- 不添加外发光、投影、玻璃拟态滤镜掩盖轮廓；
- 不在低对比度或杂乱照片上裸放主标（改用 `white.svg` / `black.svg` 或容器衬底）；
- 不把生图模型重绘的氛围图当作正式 Logo 源文件。

## 6. 已编译资产清单
- `LOGO-DESIGN.md`
- `brand-dna.json`
- `icons\app-icon-dark.svg`
- `icons\app-icon-light.svg`
- `icons\apple-touch-icon.png`
- `icons\avatar-circle-512.png`
- `icons\avatar-circle.svg`
- `icons\avatar-rounded.svg`
- `icons\favicon-16.png`
- `icons\favicon-32.png`
- `icons\favicon-48.png`
- `icons\favicon.ico`
- `icons\favicon.svg`
- `icons\head-snippet.html`
- `icons\huanyu-skillhub-master-1024.png`
- `icons\huanyu-skillhub-master-512.png`
- `icons\icon-192.png`
- `icons\icon-512.png`
- `icons\maskable-512.png`
- `icons\site.webmanifest`
- `product\BrandLogo.tsx`
- `product\brand-tokens.css`
- `product\cli-banner.txt`
- `product\og-card-1200x630.svg`
- `product\readme-header-snippet.md`
- `prompts\image-gen-prompts.md`
- `svg\huanyu-skillhub-black.svg`
- `svg\huanyu-skillhub-living.svg`
- `svg\huanyu-skillhub-master.svg`
- `svg\huanyu-skillhub-micro.svg`
- `svg\huanyu-skillhub-mono-d44522.svg`
- `svg\huanyu-skillhub-responsive-lod.svg`
- `svg\huanyu-skillhub-white.svg`

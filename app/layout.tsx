import type { Metadata, Viewport } from "next";
import { SITE_TITLE } from "../lib/site-meta";
import "./globals.css";

export const metadata: Metadata = {
  title: SITE_TITLE.zh,
  description: "焕羽开发的 AI Agent Skills 商店。开源仓库清晰可读，专业授权经由邮箱与 hy CLI 统一装配与终身升级。",
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f0e6" },
    { media: "(prefers-color-scheme: dark)", color: "#111211" },
  ],
};

// 首帧无闪烁主题与语言初始化脚本（与 huanyu-hub 共享 huanyu-theme 键；仅在默认站点标题时同步语言标题，避免覆盖子页自定义 title）
const BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem('huanyu-theme');document.documentElement.dataset.theme=t==='ink'?'ink':'paper';var l=localStorage.getItem('huanyu-lang');var loc=l==='en'?'en':'zh';document.documentElement.dataset.locale=loc;document.documentElement.lang=loc==='en'?'en':'zh-CN';var zhT=${JSON.stringify(SITE_TITLE.zh)},enT=${JSON.stringify(SITE_TITLE.en)};if(document.title===zhT||document.title===enT){document.title=loc==='en'?enT:zhT;}}catch(e){document.documentElement.dataset.theme='paper';document.documentElement.dataset.locale='zh';}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" data-theme="paper" data-locale="zh" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Noto+Serif+SC:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

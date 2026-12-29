"use client";
import { useEffect, useSyncExternalStore } from "react";
import { SITE_TITLE } from "./site-meta";

export type Locale = "zh" | "en";

const LOCALE_EVENT = "huanyu-locale-change";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(LOCALE_EVENT, onChange);
  return () => window.removeEventListener(LOCALE_EVENT, onChange);
}

function getDomLocale(): Locale {
  return document.documentElement.dataset.locale === "en" ? "en" : "zh";
}

function getServerLocale(): Locale {
  return "zh";
}

export function useLocale(): { locale: Locale; setLocale: (next: Locale) => void; toggleLocale: () => void } {
  const locale = useSyncExternalStore(subscribe, getDomLocale, getServerLocale);

  useEffect(() => {
    document.title = SITE_TITLE[locale];
  }, [locale]);

  function setLocale(next: Locale) {
    document.documentElement.dataset.locale = next;
    document.documentElement.lang = next === "en" ? "en" : "zh-CN";
    document.title = SITE_TITLE[next];
    try {
      localStorage.setItem("huanyu-lang", next);
    } catch {
      /* 隐私模式忽略 */
    }
    window.dispatchEvent(new Event(LOCALE_EVENT));
  }

  function toggleLocale() {
    setLocale(locale === "zh" ? "en" : "zh");
  }

  return { locale, setLocale, toggleLocale };
}

export function copyFor(locale: Locale) {
  if (locale === "en") {
    return {
      nav: {
        collection: "Collections",
        cliAuth: "CLI Auth",
        signIn: "Sign in / Redeem",
        langSwitch: "中文",
        langAria: "Switch to Chinese",
        themeToInk: "Ink",
        themeToPaper: "Paper",
        themeToInkAria: "Switch to dark Ink theme",
        themeToPaperAria: "Switch to light Paper theme",
        homeAria: "huanyu-skillhub home",
      },
      hero: {
        kicker: "HUANYU STUDIO / AI AGENT SKILLS",
        titleLead: "Open source to read and adapt,",
        titleAccent: "Pro",
        titleTail: " ready to ship.",
        desc: "Every skill lives in its own open-source repository with clear boundaries. Install open editions freely, or unlock closed-source Pro builds via email and the hy CLI.",
        countLabel: (n: number) => `${n} ${n === 1 ? "skill" : "skills"} listed`,
      },
      flagship: {
        featured: "Featured",
        openSource: (lic: string | null) => (lic ? `Open Source ${lic}` : "Open Source"),
        proBadge: "Pro Edition",
        githubBtn: "GitHub Repository",
        detailBtn: "Editions & Details",
        redeemBtn: "Redeem Pro",
        copy: "Copy",
        copyPro: "Copy Pro",
        copied: "Copied ✓",
      },
      catalog: {
        heading: "Skill Directory",
        legendOss: "Jade: Open Source",
        legendPro: "Vermilion: Pro Included",
        all: "All",
        searchPlaceholder: "Search name, purpose, or keyword",
        searchAria: "Search skills",
        emptyStore: "No published skills yet.",
        emptyFilter: "No matching skills found.",
        clearFilter: "Clear filters",
        action: "Editions & Access",
        modeDual: "OSS / Pro",
        modePro: "Pro",
        modeOss: (lic: string | null) => (lic ? `OSS ${lic}` : "OSS"),
      },
      cli: {
        kicker: "Device Code Auth",
        heading: "One CLI, synced across 9 Agents",
        desc: "Open editions install directly via npx skills add or hy install without signing in. Pro editions authorize via /cli device codes, stream verified packages, and atomically replace paired open copies.",
        terminalLabel: "Zero-dependency terminal commands",
        copyLogin: "Copy login command",
        copiedLogin: "Copied login command",
        copyInstall: "Copy install command",
        copiedInstall: "Copied install command",
      },
      footer: {
        brand: "Skillhub",
        meta: "Independent craft & maintenance",
        myAccess: "My Licenses",
        backTop: "Back to top",
      },
      detail: {
        back: "← Back to store",
        githubRepo: "GitHub Repository",
        unlocked: "Pro Unlocked",
        ossLabel: "Open Source",
        ossFree: "Free",
        ossLicense: (lic: string | null) => (lic ? `${lic} License` : "Open Source"),
        noOss: "This skill is currently distributed as a closed-source Pro edition only.",
        methodGithub: "Option 1: GitHub / skills CLI",
        methodCliHosted: "Option 2: Huanyu CLI (no login, unified updates)",
        methodCliPending: "Option 2: Huanyu CLI (unified updates & sync)",
        deferNote: (paid: string) =>
          `Coexistence: OSS SKILL.md declares "Defers to ${paid} when installed." Installing Pro via hy automatically backs up and removes the open copy in the same host.`,
        proLabel: "Pro Edition (Closed Superset)",
        proComingTitle: "Current status: ",
        proComingBody: (name: string, lic: string | null) =>
          `${name} is currently offered in full as an open-source (${lic ?? "OSS"}) release. Use the open edition on the left directly; once a closed-source Pro edition launches, highlights and redemption will appear here automatically.`,
        proComingPoints: [
          "Full capabilities are open today with zero login required",
          "Future Pro superset upgrades atomically via hy CLI without breaking local configs",
        ],
        proDefaultPoints: [
          "Complete superset of the open edition, self-contained and automatically replacing the OSS copy on install",
          "Delivered over private verified storage with automatic syncing across 9 supported Agent hosts",
        ],
        priceLifetime: "One-time purchase, lifetime updates",
        priceInterval: (interval: string) => `Billed per ${interval}`,
        publisherBypass: "Publisher self-test access enabled",
        entitledBadge: (skill: string) => `Licensed for ${skill}`,
        copyInstall: "Copy install",
        cliLoginHintPrefix: "If your terminal is not signed in yet, run ",
        cliLoginHintMid: " and approve the device code at ",
        redeemPlaceholder: "HY-XXXX-XXXX-XXXX-XXXX",
        redeemBtn: "Redeem",
        redeeming: "Redeeming…",
        signInToRedeem: "Sign in via email to redeem or check access →",
        redeemNote: (paid: string) =>
          `Activate via a redemption code or publisher grant to unlock hy install ${paid} immediately.`,
        samplesTitle: "Verified Delivery Examples",
        changelogTitle: "Release History",
        yanked: "Yanked",
      },
      account: {
        kicker: "Passwordless Email Auth",
        titleAuthed: "My Licenses & Redemption",
        titleGuest: "Sign in to huanyu-skillhub",
        closeAria: "Close account dialog",
        logout: "Sign out",
        activeLabel: "Active Pro Licenses",
        noGrants: "No active Pro licenses yet. Redeem a code below to unlock.",
        allAccess: "All-Access Pass (*)",
        lifetime: "Lifetime",
        redeemLabel: "Redeem Code",
        redeemAction: "Redeem",
        redeeming: "Redeeming…",
        toCli: "Go to CLI device approval (/cli) →",
        emailHint: "Enter your email for a 6-digit login code. New emails register automatically without a password.",
        emailLabel: "EMAIL ADDRESS",
        sendCode: "Send 6-digit code →",
        sending: "Sending…",
        otpHint: (em: string) => `A 6-digit code was sent to ${em} (valid for 10 minutes).`,
        otpLabel: "6-DIGIT CODE",
        otpPlaceholder: "6 digits",
        verify: "Verify & Sign in →",
        verifying: "Verifying…",
        changeEmail: "Change email",
        toastCopied: "Copied command",
        toastCopyFailTitle: "Copy failed",
        toastCopyFailMsg: "Please select and copy the command manually.",
        toastSentTitle: "Code sent",
        toastSentMsg: (em: string) => `Check ${em} for your 6-digit verification code.`,
        toastSignedInTitle: "Signed in",
        toastSignedInMsg: "Web and /cli sessions are now synced.",
        toastSignedOutTitle: "Signed out",
        toastSignedOutMsg: "Your session has been cleared.",
        toastRedeemedTitle: "Redeemed",
        toastRedeemedMsg: (skill: string) => `Unlocked ${skill}. You can install it now with hy CLI.`,
      },
      cliPage: {
        kicker: "CLI Device Authorization",
        signedIn: "Signed in.",
        deviceTitle: "Approve Terminal Device",
        deviceDescPrefix: "Confirm the code displayed in your terminal after running ",
        applicant: (name: string | null, plat: string | null) =>
          `Client: ${name ?? "Unknown"} (${plat ?? "Unknown"})`,
        phishingGuard: "Only approve codes shown on your own terminal. Deny anything requested by others.",
        approved: "Approved. Return to your terminal to finish signing in.",
        denied: "Denied. Your terminal sign-in has been cancelled.",
        codeLabel: "Device code (shown in terminal)",
        approveBtn: "Approve device →",
        submitting: "Submitting…",
        denyBtn: "Deny request",
        logoutBtn: "Sign out",
        loggingOut: "Signing out…",
        guestTitle: "Sign in to authorize CLI.",
        guestDesc: "Receive a 6-digit code by email (valid 10 minutes). New emails register automatically without a password.",
        emailLabel: "Email address",
        sendBtn: "Send code →",
        sendingBtn: "Sending…",
        otpLabel: (em: string) => `Verification code (sent to ${em})`,
        loginBtn: "Sign in →",
        loggingInBtn: "Signing in…",
        changeEmail: "Use another email",
      },
      categories: {
        "品牌与视觉": "Brand & Visual",
        "内容与表达": "Content & Writing",
        "增长与获客": "Growth",
        "Agent 工程": "Agent Engineering",
        "学习与知识": "Knowledge",
        "未分类": "General",
      } as Record<string, string>,
    };
  }

  return {
    nav: {
      collection: "开源合集",
      cliAuth: "终端授权",
      signIn: "登录 / 兑换",
      langSwitch: "EN",
      langAria: "切换到英文",
      themeToInk: "玄墨",
      themeToPaper: "宣纸",
      themeToInkAria: "切换到玄墨深色主题",
      themeToPaperAria: "切换到宣纸浅色主题",
      homeAria: "huanyu-skillhub 首页",
    },
    hero: {
      kicker: "焕羽造物 / AI AGENT SKILLS",
      titleLead: "开源可读可改，",
      titleAccent: "专业版",
      titleTail: "即装即用。",
      desc: "每个 Skill 都有独立的开源仓库与清晰边界：基础能力自由获取，专业授权经由邮箱与 hy CLI 统一装配与终身迭代。",
      countLabel: (n: number) => `${n} 项已上架技能`,
    },
    flagship: {
      featured: "首发上架",
      openSource: (lic: string | null) => (lic ? `开源 ${lic}` : "开源版"),
      proBadge: "专业授权 Pro",
      githubBtn: "GitHub 开源仓库",
      detailBtn: "查看版本与详情",
      redeemBtn: "兑换解锁 Pro",
      copy: "复制",
      copyPro: "复制 Pro",
      copied: "已复制 ✓",
    },
    catalog: {
      heading: "技能目录",
      legendOss: "青玉：开源可用",
      legendPro: "朱砂：含专业授权",
      all: "全部",
      searchPlaceholder: "搜索名称、用途或关键词",
      searchAria: "搜索技能",
      emptyStore: "当前尚无已上架的技能。",
      emptyFilter: "没有找到匹配的技能。",
      clearFilter: "清除搜索与筛选",
      action: "版本与授权",
      modeDual: "开源 / Pro",
      modePro: "专业授权 Pro",
      modeOss: (lic: string | null) => (lic ? `开源 ${lic}` : "开源版"),
    },
    cli: {
      kicker: "设备码安全授权",
      heading: "一条命令，跨 9 个 Agent 同步装配",
      desc: "开源版免登录即可通过 npx skills add 或 hy install 获取；专业授权登录后在 /cli 确认设备码，自动完成私有通道校验下载与同宿主开源版原子替换。",
      terminalLabel: "终端命令（零依赖）",
      copyLogin: "复制登录命令",
      copiedLogin: "已复制登录命令",
      copyInstall: "复制安装命令",
      copiedInstall: "已复制安装命令",
    },
    footer: {
      brand: "Skillhub",
      meta: "焕羽独立开发与维护",
      myAccess: "我的授权",
      backTop: "回到顶部",
    },
    detail: {
      back: "← 返回商店",
      githubRepo: "独立 GitHub 仓库",
      unlocked: "账户已解锁 Pro",
      ossLabel: "开源版",
      ossFree: "免费",
      ossLicense: (lic: string | null) => (lic ? `${lic} 许可` : "开源开放"),
      noOss: "本商品目前仅提供闭源专业授权版。",
      methodGithub: "方式 1：GitHub / skills CLI",
      methodCliHosted: "方式 2：焕羽 CLI（免登录，统一版本检查）",
      methodCliPending: "方式 2：焕羽 CLI（统一版本与跨宿主同步）",
      deferNote: (paid: string) =>
        `共存约定：开源版 SKILL.md 声明 Defers to ${paid} when installed；安装专业版时 CLI 自动备份并移除同宿主下的开源版。`,
      proLabel: "专业授权（闭源超集）",
      proComingTitle: "当前状态：",
      proComingBody: (name: string, lic: string | null) =>
        `${name} 当前阶段完整开源提供（${lic ?? "OSS"}），尚未开启闭源 Pro 版本。你可以直接使用左侧开源版全部功能；未来上线 Pro 后将自动在此展示能力差异与兑换入口。`,
      proComingPoints: [
        "当前阶段开源版即为完整可用版本，免登录即可获取",
        "未来推出 Pro 超集时经由 hy CLI 原子替换，无缝保留本地配置",
      ],
      proDefaultPoints: [
        "完整包含开源版全部能力，单包自包含，安装时自动替换开源版",
        "经由私有存储与鉴权通道分发，跨 9 个 Agent 宿主同步装配与版本迭代",
      ],
      priceLifetime: "一次买断，终身升级",
      priceInterval: (interval: string) => `按 ${interval} 计费`,
      publisherBypass: "发布者自测通道已放行",
      entitledBadge: (skill: string) => `已获得 ${skill} 授权`,
      copyInstall: "复制安装",
      cliLoginHintPrefix: "若终端尚未登录，请先执行 ",
      cliLoginHintMid: " 并在 ",
      redeemPlaceholder: "输入兑换码 HY-XXXX-XXXX-XXXX-XXXX",
      redeemBtn: "兑换解锁",
      redeeming: "激活中…",
      signInToRedeem: "登录邮箱以激活兑换码或查看授权 →",
      redeemNote: (paid: string) =>
        `支持通过兑换码自助绑定邮箱，或由发布者直接向你的邮箱发放授权；生效后立即开放 hy install ${paid}。`,
      samplesTitle: "实测交付示例",
      changelogTitle: "版本更新日志",
      yanked: "已下架",
    },
    account: {
      kicker: "无密码邮箱验证",
      titleAuthed: "我的授权与兑换",
      titleGuest: "登录 huanyu-skillhub",
      closeAria: "关闭账户窗口",
      logout: "退出登录",
      activeLabel: "已生效的专业授权",
      noGrants: "暂无已激活的专业授权，可在下方输入兑换码激活。",
      allAccess: "全站通票 (*)",
      lifetime: "终身有效",
      redeemLabel: "激活兑换码",
      redeemAction: "激活",
      redeeming: "激活中…",
      toCli: "前往终端设备授权 (/cli) →",
      emailHint: "输入邮箱获取 6 位验证码（新邮箱自动注册，全程无需密码）。",
      emailLabel: "邮箱地址",
      sendCode: "发送 6 位验证码 →",
      sending: "发送中…",
      otpHint: (em: string) => `已向 ${em} 发送 6 位验证码（10 分钟内有效）。`,
      otpLabel: "6 位验证码",
      otpPlaceholder: "6 位数字",
      verify: "验证并登录 →",
      verifying: "验证中…",
      changeEmail: "换邮箱",
      toastCopied: "已复制命令",
      toastCopyFailTitle: "复制未完成",
      toastCopyFailMsg: "请手动选中命令文本后复制。",
      toastSentTitle: "验证码已发送",
      toastSentMsg: (em: string) => `请前往 ${em} 查收 6 位验证码。`,
      toastSignedInTitle: "登录成功",
      toastSignedInMsg: "已同步商店账户与终端授权会话。",
      toastSignedOutTitle: "已退出登录",
      toastSignedOutMsg: "本地登录会话已清除。",
      toastRedeemedTitle: "兑换成功",
      toastRedeemedMsg: (skill: string) => `已激活 ${skill}，现在可通过 hy CLI 安装。`,
    },
    cliPage: {
      kicker: "CLI 设备授权",
      signedIn: "已登录。",
      deviceTitle: "终端设备授权",
      deviceDescPrefix: "核对终端执行 ",
      applicant: (name: string | null, plat: string | null) =>
        `申请方：${name ?? "未知"}（${plat ?? "未知"}）`,
      phishingGuard: "仅确认你自己终端上显示的设备码；他人请你确认的，拒绝。",
      approved: "已授权，请回到终端继续登录。",
      denied: "已拒绝本次授权，终端将停止登录。",
      codeLabel: "设备码（终端显示）",
      approveBtn: "确认授权 →",
      submitting: "提交中…",
      denyBtn: "拒绝授权",
      logoutBtn: "退出登录",
      loggingOut: "退出中…",
      guestTitle: "登录以管理 CLI 授权。",
      guestDesc: "输入邮箱收取六位验证码，10 分钟内有效；新邮箱将自动注册，全程无需密码。",
      emailLabel: "邮箱地址",
      sendBtn: "发送验证码 →",
      sendingBtn: "发送中…",
      otpLabel: (em: string) => `验证码（已发送至 ${em}）`,
      loginBtn: "登录 →",
      loggingInBtn: "登录中…",
      changeEmail: "换个邮箱",
    },
    categories: {
      "品牌与视觉": "品牌与视觉",
      "内容与表达": "内容与表达",
      "增长与获客": "增长与获客",
      "Agent 工程": "Agent 工程",
      "学习与知识": "学习与知识",
      "未分类": "未分类",
    } as Record<string, string>,
  };
}

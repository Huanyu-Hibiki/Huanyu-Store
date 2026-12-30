"use client";
import { useEffect, useSyncExternalStore } from "react";
import { EN_COPY } from "./i18n-en";
import type { SiteCopy } from "./i18n-types";
import { ZH_COPY } from "./i18n-zh";
import { SITE_TITLE } from "./site-meta";

export type Locale = "zh" | "en";
export type { SiteCopy };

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
    if (document.title === SITE_TITLE.zh || document.title === SITE_TITLE.en) {
      document.title = SITE_TITLE[locale];
    }
  }, [locale]);

  function setLocale(next: Locale) {
    document.documentElement.dataset.locale = next;
    document.documentElement.lang = next === "en" ? "en" : "zh-CN";
    if (document.title === SITE_TITLE.zh || document.title === SITE_TITLE.en) {
      document.title = SITE_TITLE[next];
    }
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

/** 返回模块级静态词典常量，避免每次渲染重建对象与闭包破坏 useCallback 缓存 */
export function copyFor(locale: Locale): SiteCopy {
  return locale === "en" ? EN_COPY : ZH_COPY;
}

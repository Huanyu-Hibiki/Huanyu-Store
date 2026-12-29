"use client";
import { useSyncExternalStore } from "react";
import { copyFor, useLocale } from "../lib/i18n";

type Theme = "paper" | "ink";
const THEME_CHANGE_EVENT = "huanyu-theme-change";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, onChange);
}

function getDomTheme(): Theme {
  return document.documentElement.dataset.theme === "ink" ? "ink" : "paper";
}

function getServerTheme(): Theme {
  return "paper";
}

/** 与 huanyu-hub 共享同一 localStorage('huanyu-theme') 键与 data-theme="paper|ink" 契约。 */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getDomTheme, getServerTheme);
  const { locale } = useLocale();
  const t = copyFor(locale).nav;
  const isPaper = theme === "paper";

  function toggle() {
    const next: Theme = isPaper ? "ink" : "paper";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("huanyu-theme", next);
    } catch {
      /* 隐私模式下忽略存储异常 */
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  return (
    <button
      type="button"
      className="nav-btn theme-toggle"
      onClick={toggle}
      aria-label={isPaper ? t.themeToInkAria : t.themeToPaperAria}
    >
      <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" className="theme-icon">
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d={isPaper ? "M8 2 A6 6 0 0 1 8 14 Z" : "M8 2 A6 6 0 0 0 8 14 Z"} fill="currentColor" />
      </svg>
      <span>{isPaper ? t.themeToInk : t.themeToPaper}</span>
    </button>
  );
}

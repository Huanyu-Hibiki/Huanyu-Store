"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useBodyScrollLock, useCopyFeedback } from "../lib/client-hooks";
import { copyFor, type Locale } from "../lib/i18n";
import { SIGIL_SHOWCASE_CASES, type SigilCase } from "../lib/sigil-cases";
import { SigilInspectorRail } from "./sigil-inspector-rail";
import { SigilInspectorStage, type BgMode, type SlideDir, type ViewMode } from "./sigil-inspector-stage";
import "./sigil-showcase.css";

const CLASSICAL_NUMERALS = ["壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖", "拾"];

interface SigilShowcaseProps {
  locale: Locale;
  installCmd: string;
  onNotify: (title: string, msg: string) => void;
  onOpenChange?: (open: boolean) => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const preloadedCaseIds = new Set<string>();
function preloadCaseVariants(item: SigilCase) {
  if (typeof window === "undefined" || preloadedCaseIds.has(item.id)) return;
  preloadedCaseIds.add(item.id);
  for (const src of [
    item.assets.white,
    item.assets.black,
    item.assets.micro,
    item.assets.appLight,
    item.assets.appDark,
    item.assets.avatar,
  ]) {
    const img = new window.Image();
    img.src = src;
  }
}

export function SigilShowcase({ locale, installCmd, onNotify, onOpenChange }: SigilShowcaseProps) {
  const c = copyFor(locale);
  const t = c.detail;
  const isEn = locale === "en";

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("master");
  const [bgMode, setBgMode] = useState<BgMode>("brand");
  const [zoom, setZoom] = useState(100);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [slideDir, setSlideDir] = useState<SlideDir>("none");
  const [transitionTick, setTransitionTick] = useState(0);

  const closeTimerRef = useRef<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const isOpen = openIndex !== null;
  const activeCase: SigilCase | null = isOpen ? SIGIL_SHOWCASE_CASES[openIndex] ?? null : null;

  const { copiedKey, copy } = useCopyFeedback(
    (text: string, label?: string) => {
      onNotify(label ?? c.account.toastCopied, text.length > 72 ? `${text.slice(0, 72)}…` : text);
    },
    () => {
      onNotify(c.account.toastCopyFailTitle, c.account.toastCopyFailMsg);
    },
  );

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openCase = useCallback(
    (idx: number, triggerEl?: HTMLButtonElement | null) => {
      clearCloseTimer();
      const targetIdx = (idx + SIGIL_SHOWCASE_CASES.length) % SIGIL_SHOWCASE_CASES.length;
      preloadCaseVariants(SIGIL_SHOWCASE_CASES[targetIdx]);
      if (triggerEl) triggerRef.current = triggerEl;
      setClosing(false);
      setOpenIndex(targetIdx);
      setViewMode("master");
      const isInkTheme =
        typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "ink";
      setBgMode(isInkTheme ? "dark" : "brand");
      setZoom(100);
      setRailCollapsed(false);
      setPromptExpanded(false);
      setSlideDir("none");
      setTransitionTick((n) => n + 1);
    },
    [clearCloseTimer],
  );

  const switchCase = useCallback(
    (delta: number) => {
      if (closing) return;
      setOpenIndex((prev) => {
        if (prev === null) return 0;
        const nextIdx = (prev + delta + SIGIL_SHOWCASE_CASES.length) % SIGIL_SHOWCASE_CASES.length;
        preloadCaseVariants(SIGIL_SHOWCASE_CASES[nextIdx]);
        return nextIdx;
      });
      setPromptExpanded(false);
      setSlideDir(delta > 0 ? "next" : "prev");
      setTransitionTick((n) => n + 1);
    },
    [closing],
  );

  const closeInspector = useCallback(() => {
    if (!isOpen || closing) return;
    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setOpenIndex(null);
      setClosing(false);
      triggerRef.current?.focus();
      return;
    }
    setClosing(true);
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenIndex(null);
      setClosing(false);
      closeTimerRef.current = null;
      triggerRef.current?.focus();
    }, 260);
  }, [clearCloseTimer, closing, isOpen]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  // 同步底层页面 inert 状态与全局引用计数滚动锁
  useBodyScrollLock(isOpen);
  useEffect(() => {
    onOpenChange?.(isOpen);
    return () => onOpenChange?.(false);
  }, [isOpen, onOpenChange]);

  // 仅在 isOpen false -> true 时将焦点移入弹窗，避免切换案例时强夺按钮焦点
  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  // 用 ref 持有最新处理器，避免 keydown 监听随翻页/关闭状态反复解绑重绑
  const handlersRef = useRef({ closeInspector, switchCase, closing });
  useEffect(() => {
    handlersRef.current = { closeInspector, switchCase, closing };
  }, [closeInspector, switchCase, closing]);

  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (handlersRef.current.closing) return;

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        handlersRef.current.closeInspector();
        return;
      }

      if (e.key === "Tab") {
        const container = dialogRef.current;
        if (!container) return;
        const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null,
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !container.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !container.contains(active)) {
          e.preventDefault();
          first.focus();
        }
        return;
      }

      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const target = e.target as HTMLElement | null;
        // 焦点位于视图 Tab 栏或可横向滚动的代码/输入控件内时，不劫持左右方向键
        if (target?.closest('[role="tablist"], code, pre, input, textarea')) return;
        e.preventDefault();
        handlersRef.current.switchCase(e.key === "ArrowRight" ? 1 : -1);
      }
    }

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen]);

  const inspectorNode =
    activeCase && openIndex !== null ? (
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sigil-inspector-title"
        className={`sigil-inspector ${closing ? "is-closing" : "is-open"} ${railCollapsed ? "rail-collapsed" : ""}`}
      >
        <SigilInspectorStage
          activeCase={activeCase}
          openIndex={openIndex}
          total={SIGIL_SHOWCASE_CASES.length}
          locale={locale}
          viewMode={viewMode}
          bgMode={bgMode}
          zoom={zoom}
          railCollapsed={railCollapsed}
          slideDir={slideDir}
          transitionTick={transitionTick}
          onClose={closeInspector}
          onSwitchCase={switchCase}
          onSelectMode={(mode) => {
            setViewMode(mode);
            setSlideDir("none");
            setTransitionTick((n) => n + 1);
          }}
          onToggleRail={() => setRailCollapsed((v) => !v)}
          onSelectBg={(bg) => {
            setBgMode(bg);
            setViewMode("master");
          }}
          onZoomChange={(delta) => setZoom((z) => Math.max(70, Math.min(130, z + delta)))}
        />

        <SigilInspectorRail
          activeCase={activeCase}
          locale={locale}
          installCmd={installCmd}
          promptExpanded={promptExpanded}
          copiedKey={copiedKey}
          onTogglePrompt={() => setPromptExpanded((v) => !v)}
          onCopy={(key, text, label) => {
            void copy(key, text, label);
          }}
        />
      </div>
    ) : null;

  return (
    <>
      <section className="detail-section tech-rule-top page-stage-3 exhibition-section" aria-labelledby="sigil-showcase-title">
        <header className="showcase-head exhibition-head">
          <div className="showcase-head-row">
            <div className="exhibition-title-group">
              <span className="exhibition-seal-chop" aria-hidden="true">
                {isEn ? "SIGIL" : "印谱"}
              </span>
              <h2 id="sigil-showcase-title" className="showcase-title">
                {t.samplesTitle}
              </h2>
            </div>
            <div className="exhibition-catalog-meta">
              <span className="exhibition-catalog-tag">{isEn ? "CURATED ARCHIVE" : "特展陈列"}</span>
              <span className="showcase-hint">{t.showcaseHint}</span>
            </div>
          </div>
          <p className="showcase-subtitle">{t.showcaseSubtitle}</p>
          <div className="exhibition-rule" aria-hidden="true" />
        </header>

        {/* 古典印谱特展墙：上 2+2 宽展位 + 下 3 展位（2+2+3 无孤行），宣纸凹槽装裱 / 玄墨暗底原貌融底 */}
        <div className="showcase-grid">
          {SIGIL_SHOWCASE_CASES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`showcase-card exhibit-plaque ${idx < 4 ? "is-wide" : ""} ${idx < 2 ? "is-flagship-exhibit" : ""}`}
              style={{ animationDelay: `${idx * 45}ms` }}
              onMouseEnter={() => preloadCaseVariants(item)}
              onFocus={() => preloadCaseVariants(item)}
              onClick={(e) => openCase(idx, e.currentTarget)}
              aria-label={`${item.name} (${item.nameEn}) — ${t.showcaseOpenCue}`}
            >
              <div className="showcase-card-head">
                <span className="showcase-num">
                  <span className="exhibit-cnum">
                    {isEn ? `NO.${item.num}` : `展品 ${CLASSICAL_NUMERALS[idx] ?? item.num}`}
                  </span>
                  <span className="exhibit-sep" aria-hidden="true">/</span>
                  <span className="exhibit-cat">{isEn ? item.categoryEn : item.category}</span>
                </span>
                <span className="showcase-score">{t.showcaseAudit(item.auditScore)}</span>
              </div>

              <div className="showcase-stage exhibit-mat">
                <div
                  className="exhibit-window"
                  style={
                    {
                      "--exhibit-paper": item.palette.paper,
                      "--exhibit-dark": item.palette.darkSurface,
                    } as CSSProperties
                  }
                >
                  <div className="exhibit-mark-frame">
                    <img
                      src={item.assets.master}
                      alt={`${item.name} ${item.nameEn}`}
                      className="showcase-mark-img is-light-mark"
                      loading="eager"
                    />
                    <img
                      src={item.assets.appDark}
                      alt=""
                      aria-hidden="true"
                      className="showcase-mark-img is-dark-mark"
                      loading="eager"
                    />
                  </div>
                </div>
              </div>

              <div className="showcase-foot">
                <div className="showcase-foot-left">
                  <span className="showcase-name">{item.name}</span>
                  <span className="showcase-en">{item.nameEn}</span>
                </div>
                <div className="showcase-foot-right">
                  <span className="showcase-swatches" aria-hidden="true">
                    <span className="showcase-swatch-sq" style={{ background: item.palette.ink }} />
                    <span className="showcase-swatch-sq" style={{ background: item.palette.accent }} />
                  </span>
                  <span className="showcase-cue">{t.showcaseOpenCue}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {inspectorNode && typeof document !== "undefined" ? createPortal(inspectorNode, document.body) : null}
    </>
  );
}

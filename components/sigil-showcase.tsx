"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { copyFor, type Locale } from "../lib/i18n";
import { SIGIL_SHOWCASE_CASES, type SigilCase } from "../lib/sigil-cases";
import { SurveyCorners } from "./sigil-specimen";

type ViewMode = "master" | "touchpoints" | "lod";
type BgMode = "brand" | "paper" | "dark";
type SlideDir = "none" | "next" | "prev";

interface SigilShowcaseProps {
  locale: Locale;
  installCmd: string;
  onNotify: (title: string, msg: string) => void;
}

export function SigilShowcase({ locale, installCmd, onNotify }: SigilShowcaseProps) {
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
  const [copiedKey, setCopiedKey] = useState<string>("");
  const [slideDir, setSlideDir] = useState<SlideDir>("none");
  const [transitionTick, setTransitionTick] = useState(0);

  const closeTimerRef = useRef<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const activeCase: SigilCase | null = openIndex !== null ? SIGIL_SHOWCASE_CASES[openIndex] ?? null : null;

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openCase = useCallback(
    (idx: number, triggerEl?: HTMLButtonElement | null) => {
      clearCloseTimer();
      if (triggerEl) triggerRef.current = triggerEl;
      setClosing(false);
      setOpenIndex((idx + SIGIL_SHOWCASE_CASES.length) % SIGIL_SHOWCASE_CASES.length);
      setViewMode("master");
      setBgMode("brand");
      setZoom(100);
      setRailCollapsed(false);
      setPromptExpanded(false);
      setSlideDir("none");
      setTransitionTick((n) => n + 1);
    },
    [clearCloseTimer],
  );

  const switchCase = useCallback((delta: number) => {
    setOpenIndex((prev) => {
      if (prev === null) return 0;
      return (prev + delta + SIGIL_SHOWCASE_CASES.length) % SIGIL_SHOWCASE_CASES.length;
    });
    setPromptExpanded(false);
    setSlideDir(delta > 0 ? "next" : "prev");
    setTransitionTick((n) => n + 1);
  }, []);

  const closeInspector = useCallback(() => {
    if (openIndex === null || closing) return;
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
  }, [clearCloseTimer, closing, openIndex]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  // 锁定背景滚动 + 键盘导航（Esc / ← / →）
  useEffect(() => {
    if (openIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeInspector();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        switchCase(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        switchCase(1);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openIndex, closeInspector, switchCase]);

  // 预热案例主标图像，避免展卷切换时闪烁
  useEffect(() => {
    for (const item of SIGIL_SHOWCASE_CASES) {
      const img = new window.Image();
      img.src = item.assets.master;
    }
  }, []);

  async function handleCopy(key: string, text: string, toastLabel: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? "" : curr)), 2200);
      onNotify(toastLabel, text.length > 72 ? `${text.slice(0, 72)}…` : text);
    } catch {
      onNotify(c.account.toastCopyFailTitle, c.account.toastCopyFailMsg);
    }
  }

  function resolveArtboardStyle(item: SigilCase) {
    if (viewMode !== "master") {
      return { background: "var(--surface-card)", color: "var(--ink-primary)" };
    }
    if (bgMode === "paper") {
      return { background: "var(--surface-card)", color: "var(--ink-soft)" };
    }
    if (bgMode === "dark") {
      return { background: item.palette.darkSurface, color: "#eee8db" };
    }
    return { background: item.palette.paper, color: "#4e4940" };
  }

  return (
    <>
      <section className="detail-section tech-rule-top page-stage-3" aria-labelledby="sigil-showcase-title">
        <div className="showcase-head">
          <div className="showcase-head-row">
            <h2 id="sigil-showcase-title" className="showcase-title">
              {t.samplesTitle}
            </h2>
            <span className="showcase-hint">{t.showcaseHint}</span>
          </div>
          <p className="showcase-subtitle">{t.showcaseSubtitle}</p>
        </div>

        {/* 方案 01：3+2 不对称印谱展柜（竹简序进式微展入场） */}
        <div className="showcase-grid">
          {SIGIL_SHOWCASE_CASES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`survey-card showcase-card ${idx < 2 ? "is-wide" : ""}`}
              style={{ animationDelay: `${idx * 45}ms` }}
              onClick={(e) => openCase(idx, e.currentTarget)}
              aria-label={`${item.name} (${item.nameEn}) — ${t.showcaseOpenCue}`}
            >
              <SurveyCorners />
              <div className="showcase-card-head">
                <span className="showcase-num">
                  {item.num} / {isEn ? item.categoryEn : item.category}
                </span>
                <span className="showcase-score">{t.showcaseAudit(item.auditScore)}</span>
              </div>
              <div className="showcase-stage">
                <div className="showcase-plate" style={{ backgroundColor: item.palette.paper }}>
                  <img
                    src={item.assets.master}
                    alt={`${item.name} ${item.nameEn}`}
                    className="showcase-mark-img"
                    loading="eager"
                  />
                </div>
                {idx < 2 && (
                  <span className="showcase-stage-spec">
                    {isEn
                      ? `${item.anchors} anchors / ${item.colorsCount} colors`
                      : `${item.anchors} 锚点 / ${item.colorsCount} 色纯净矢量`}
                  </span>
                )}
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

      {/* 方案 01 全屏宣纸画卷检视台（古典画卷横向展卷 + 竹简序进档案栏） */}
      {activeCase && openIndex !== null && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sigil-inspector-title"
          className={`sigil-inspector ${closing ? "is-closing" : "is-open"} ${railCollapsed ? "rail-collapsed" : ""}`}
        >
          <div className="inspector-canvas-pane">
            {/* 顶部控制条 */}
            <div className="inspector-topbar">
              <div className="inspector-nav-group">
                <button type="button" className="inspector-back-pill" onClick={closeInspector}>
                  {t.inspectorBack}
                </button>
                <div className="inspector-pager">
                  <button
                    type="button"
                    className="inspector-pager-btn"
                    onClick={() => switchCase(-1)}
                    aria-label={t.inspectorPrev}
                  >
                    ‹
                  </button>
                  <span className="inspector-counter">
                    {openIndex + 1} / {SIGIL_SHOWCASE_CASES.length}
                  </span>
                  <button
                    type="button"
                    className="inspector-pager-btn"
                    onClick={() => switchCase(1)}
                    aria-label={t.inspectorNext}
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="inspector-mode-tabs" role="tablist" aria-label={t.samplesTitle}>
                {(
                  [
                    ["master", t.inspectorModeMaster],
                    ["touchpoints", t.inspectorModeTouchpoints],
                    ["lod", t.inspectorModeLod],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={viewMode === mode}
                    className={`inspector-mode-tab ${viewMode === mode ? "active" : ""}`}
                    onClick={() => {
                      setViewMode(mode);
                      setSlideDir("none");
                      setTransitionTick((n) => n + 1);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn-subtle inspector-rail-toggle"
                onClick={() => setRailCollapsed((v) => !v)}
              >
                {railCollapsed ? t.inspectorExpand : t.inspectorCollapse}
              </button>
            </div>

            {/* 中央画卷展台：左右卷轴杆随画心同步横向展开 */}
            <div className="inspector-stage-wrap">
              <div className="handscroll-frame">
                <span aria-hidden="true" className="scroll-roller left">
                  <span className="roller-cap top" />
                  <span className="roller-shaft" />
                  <span className="roller-cap bottom" />
                </span>

                <div
                  className="inspector-artboard handscroll-canvas"
                  style={resolveArtboardStyle(activeCase)}
                >
                  <span aria-hidden="true" className="survey-corner tl" />
                  <span aria-hidden="true" className="survey-corner tr" />
                  <span aria-hidden="true" className="survey-corner bl" />
                  <span aria-hidden="true" className="survey-corner br" />
                  <div
                    key={`${activeCase.id}-${viewMode}-${transitionTick}`}
                    className={`artboard-inner ${
                      slideDir === "next"
                        ? "sweep-next"
                        : slideDir === "prev"
                          ? "sweep-prev"
                          : "sweep-unfurl"
                    }`}
                  >
                    {viewMode === "master" && (
                      <>
                        <div
                          className="artboard-master-wrap"
                          style={{ transform: `scale(${zoom / 100})` }}
                        >
                          <img
                            src={bgMode === "dark" ? activeCase.assets.white : activeCase.assets.master}
                            alt={`${activeCase.name} ${activeCase.nameEn}`}
                            className="artboard-master-img"
                          />
                        </div>
                        <div className="artboard-master-caption">
                          <span>
                            {activeCase.name} / {activeCase.nameEn}
                          </span>
                          <span aria-hidden="true" className="artboard-caption-sep">|</span>
                          <span>{t.inspectorMasterMeta(activeCase.anchors, activeCase.colorsCount)}</span>
                        </div>
                      </>
                    )}

                    {viewMode === "touchpoints" && (
                      <>
                        <div className="artboard-subhead">{t.inspectorTouchHeading}</div>
                        <div className="artboard-touch-grid">
                          <div className="artboard-touch-cell">
                            <img src={activeCase.assets.appLight} alt={t.inspectorTouchLight} width={92} height={92} />
                            <span>{t.inspectorTouchLight}</span>
                          </div>
                          <div className="artboard-touch-cell">
                            <img src={activeCase.assets.appDark} alt={t.inspectorTouchDark} width={92} height={92} />
                            <span>{t.inspectorTouchDark}</span>
                          </div>
                          <div className="artboard-touch-cell">
                            <img src={activeCase.assets.avatar} alt={t.inspectorTouchAvatar} width={92} height={92} />
                            <span>{t.inspectorTouchAvatar}</span>
                          </div>
                        </div>
                        <div className="artboard-deliverable-line">
                          {(isEn ? activeCase.deliverablesEn : activeCase.deliverables).map((item, idx) => (
                            <span key={item} className="deliverable-token">
                              {idx > 0 && <span aria-hidden="true" className="deliverable-sep">/</span>}
                              <span>{item}</span>
                            </span>
                          ))}
                        </div>
                      </>
                    )}

                    {viewMode === "lod" && (
                      <>
                        <div className="artboard-subhead">{t.inspectorLodHeading}</div>
                        <div className="artboard-lod-row">
                          <div className="artboard-lod-item">
                            <div className="lod-frame light">
                              <img src={activeCase.assets.black} alt={t.inspectorLodBlack} width={104} height={104} />
                            </div>
                            <span>{t.inspectorLodBlack}</span>
                          </div>
                          <div className="artboard-lod-item">
                            <div className="lod-frame dark">
                              <img src={activeCase.assets.white} alt={t.inspectorLodWhite} width={104} height={104} />
                            </div>
                            <span>{t.inspectorLodWhite}</span>
                          </div>
                          <div className="artboard-lod-item">
                            <div className="lod-micro-strip">
                              <img src={activeCase.assets.micro} alt="32px micro" width={32} height={32} />
                              <img src={activeCase.assets.micro} alt="24px micro" width={24} height={24} />
                              <img src={activeCase.assets.micro} alt="16px micro" width={16} height={16} />
                            </div>
                            <span>{t.inspectorLodMicro}</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <span aria-hidden="true" className="scroll-roller right">
                  <span className="roller-cap top" />
                  <span className="roller-shaft" />
                  <span className="roller-cap bottom" />
                </span>
              </div>
            </div>

            {/* 底部画布控制栏（底色 + 比例尺） */}
            <div className="inspector-footbar">
              <div className="inspector-bg-pills">
                <span className="inspector-bg-label">{t.inspectorCanvasBg}</span>
                {(
                  [
                    ["brand", t.inspectorBgBrand],
                    ["paper", t.inspectorBgPaper],
                    ["dark", t.inspectorBgDark],
                  ] as const
                ).map(([bg, label]) => (
                  <button
                    key={bg}
                    type="button"
                    className={`inspector-bg-pill ${bgMode === bg ? "active" : ""}`}
                    onClick={() => {
                      setBgMode(bg);
                      setViewMode("master");
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="inspector-pager">
                <button
                  type="button"
                  className="inspector-pager-btn"
                  onClick={() => setZoom((z) => Math.max(70, z - 15))}
                  aria-label="Zoom out"
                >
                  −
                </button>
                <span className="inspector-counter">{zoom}%</span>
                <button
                  type="button"
                  className="inspector-pager-btn"
                  onClick={() => setZoom((z) => Math.min(145, z + 15))}
                  aria-label="Zoom in"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* 右侧档案栏（竹简分段序进） */}
          <aside className="inspector-rail" key={`rail-${activeCase.id}`}>
            <div className="rail-slip" style={{ animationDelay: "40ms" }}>
              <div className="rail-kicker-row">
                <span className="meta-jade">CASE {activeCase.num} / huanyu-sigil</span>
                <span className="rail-audit">{t.showcaseAudit(activeCase.auditScore)}</span>
              </div>
              <h2 id="sigil-inspector-title" className="rail-title">
                {activeCase.name}
              </h2>
              <div className="rail-sub">
                {activeCase.nameEn} / {isEn ? activeCase.categoryEn : activeCase.category}
              </div>
            </div>

            <div className="rail-slip" style={{ animationDelay: "90ms" }}>
              <div className="rail-block-label">
                <span>{t.inspectorSummaryLabel}</span>
              </div>
              <p className="rail-summary">{isEn ? activeCase.summaryEn : activeCase.summary}</p>
            </div>

            <div className="rail-slip" style={{ animationDelay: "140ms" }}>
              <div className="rail-block-label">
                <span>{t.inspectorPaletteLabel}</span>
                <span>stroke {activeCase.strokeRatio}</span>
              </div>
              <div className="rail-swatches">
                {/* copy-id 带案例 id：切换案例后上一案例的 ✓ 与其 2200ms 定时器都不得泄漏到新案例的同名色块 */}
                {[
                  { role: "ink", hex: activeCase.palette.ink },
                  { role: "accent", hex: activeCase.palette.accent },
                  { role: "paper", hex: activeCase.palette.paper },
                  { role: "darkSurface", hex: activeCase.palette.darkSurface },
                ].map(({ role, hex }) => (
                  <button
                    key={role}
                    type="button"
                    className="rail-swatch-btn"
                    onClick={() => handleCopy(`hex-${activeCase.id}-${role}`, hex, isEn ? "Copied color hex" : "已复制色值")}
                    title={`${role}: ${hex}`}
                  >
                    <i style={{ background: hex }} />
                    <span>{copiedKey === `hex-${activeCase.id}-${role}` ? "✓" : hex}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Markdown 提示词面板（一键复制 + 展开收起） */}
            <div className="rail-slip" style={{ animationDelay: "190ms" }}>
              <div className={`md-prompt-box ${promptExpanded ? "is-expanded" : "is-clamped"}`}>
                <div className="md-prompt-head">
                  <span>{t.inspectorPromptLabel}</span>
                  <button
                    type="button"
                    className={`md-copy-btn ${copiedKey === `md-${activeCase.id}` ? "copied" : ""}`}
                    onClick={() =>
                      handleCopy(
                        `md-${activeCase.id}`,
                        activeCase.markdownPrompt,
                        isEn ? "Copied Markdown prompt" : "已复制 Markdown 提示词",
                      )
                    }
                  >
                    {copiedKey === `md-${activeCase.id}` ? t.inspectorCopiedMd : t.inspectorCopyMd}
                  </button>
                </div>
                <div className="md-prompt-body">
                  <div className="md-prompt-title">
                    {activeCase.name}（{activeCase.nameEn}）— Logo Prompt
                  </div>
                  <pre className="md-prompt-pre">{activeCase.prompt}</pre>
                </div>
                <button
                  type="button"
                  className="md-expand-btn"
                  onClick={() => setPromptExpanded((v) => !v)}
                >
                  {promptExpanded ? t.inspectorCollapsePrompt : t.inspectorExpandPrompt}
                </button>
              </div>
            </div>

            {/* 底部免费版安装命令（头部置顶复制按钮，命令全宽完整不截断） */}
            <div className="rail-slip rail-foot" style={{ animationDelay: "240ms" }}>
              <div className="cmd-block-card">
                <div className="cmd-block-head">
                  <span>{t.inspectorInstallLabel}</span>
                  <button
                    type="button"
                    className={`md-copy-btn ${copiedKey === "rail-install" ? "copied" : ""}`}
                    onClick={() => handleCopy("rail-install", installCmd, c.account.toastCopied)}
                  >
                    {copiedKey === "rail-install" ? c.flagship.copied : c.flagship.copy}
                  </button>
                </div>
                <code className="cmd-block-code">{installCmd}</code>
              </div>
              <p className="rail-pro-hint">{t.inspectorProNote}</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

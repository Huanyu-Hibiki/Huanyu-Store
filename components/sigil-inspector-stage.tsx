"use client";
import { copyFor, type Locale } from "../lib/i18n";
import type { SigilCase } from "../lib/sigil-cases";

export type ViewMode = "master" | "touchpoints" | "lod";
export type BgMode = "brand" | "paper" | "dark";
export type SlideDir = "none" | "next" | "prev";

interface SigilInspectorStageProps {
  activeCase: SigilCase;
  openIndex: number;
  total: number;
  locale: Locale;
  viewMode: ViewMode;
  bgMode: BgMode;
  zoom: number;
  railCollapsed: boolean;
  slideDir: SlideDir;
  transitionTick: number;
  onClose: () => void;
  onSwitchCase: (delta: number) => void;
  onSelectMode: (mode: ViewMode) => void;
  onToggleRail: () => void;
  onSelectBg: (bg: BgMode) => void;
  onZoomChange: (delta: number) => void;
}

const ZOOM_MIN = 70;
const ZOOM_MAX = 130;
const SCROLL_NUMERALS = ["壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖", "拾"];

export function SigilInspectorStage({
  activeCase,
  openIndex,
  total,
  locale,
  viewMode,
  bgMode,
  zoom,
  railCollapsed,
  slideDir,
  transitionTick,
  onClose,
  onSwitchCase,
  onSelectMode,
  onToggleRail,
  onSelectBg,
  onZoomChange,
}: SigilInspectorStageProps) {
  const t = copyFor(locale).detail;
  const isEn = locale === "en";
  const isMaster = viewMode === "master";

  /** 显式独立纸色：避免在玄墨（ink）主题下把「宣纸浅底」渲染成深炭黑吞掉深色主标 */
  function resolveArtboardStyle() {
    if (!isMaster) {
      return { background: "var(--surface-card)", color: "var(--ink-primary)" };
    }
    if (bgMode === "paper") {
      return { background: "#fcf9f2", color: "#4e4940" };
    }
    if (bgMode === "dark") {
      return { background: activeCase.palette.darkSurface, color: "#eee8db" };
    }
    return { background: activeCase.palette.paper, color: "#4e4940" };
  }

  return (
    <div className="inspector-canvas-pane">
      {/* 顶部控制条 */}
      <div className="inspector-topbar">
        <div className="inspector-nav-group">
          <button type="button" className="inspector-back-pill" onClick={onClose}>
            {t.inspectorBack}
          </button>
          <div className="inspector-pager">
            <button
              type="button"
              className="inspector-pager-btn"
              onClick={() => onSwitchCase(-1)}
              aria-label={t.inspectorPrev}
            >
              ‹
            </button>
            <span className="inspector-counter">
              {openIndex + 1} / {total}
            </span>
            <button
              type="button"
              className="inspector-pager-btn"
              onClick={() => onSwitchCase(1)}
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
              id={`sigil-tab-${mode}`}
              type="button"
              role="tab"
              aria-selected={viewMode === mode}
              aria-controls="sigil-artboard-panel"
              className={`inspector-mode-tab ${viewMode === mode ? "active" : ""}`}
              onClick={() => onSelectMode(mode)}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn-subtle inspector-rail-toggle"
          aria-expanded={!railCollapsed}
          aria-controls="sigil-inspector-rail"
          onClick={onToggleRail}
        >
          {railCollapsed ? t.inspectorExpand : t.inspectorCollapse}
        </button>
      </div>

      {/* 中央古典手卷展台：紫檀白玉轴头 × 宋锦绫边隔水 × 宣纸画心同步横向展开 */}
      <div className="inspector-stage-wrap">
        <div className="handscroll-frame">
          <span aria-hidden="true" className="scroll-roller left">
            <span className="roller-cap top" />
            <span className="roller-ferrule top" />
            <span className="roller-shaft" />
            <span className="roller-ferrule bottom" />
            <span className="roller-cap bottom" />
          </span>

          <div className="scroll-mounting handscroll-canvas">
            <span aria-hidden="true" className="scroll-geshui left">
              <span className="scroll-slip">
                {isEn ? `NO.${activeCase.num}` : `卷${SCROLL_NUMERALS[openIndex] ?? activeCase.num}`}
              </span>
            </span>

            <div
              id="sigil-artboard-panel"
              role="tabpanel"
              aria-labelledby={`sigil-tab-${viewMode}`}
              className={`inspector-artboard ${isMaster && bgMode === "dark" ? "is-dark-ground" : "is-light-ground"}`}
              style={resolveArtboardStyle()}
            >
              <div
                key={`${activeCase.id}-${viewMode}-${transitionTick}`}
                className={`artboard-inner ${
                  slideDir === "next" ? "sweep-next" : slideDir === "prev" ? "sweep-prev" : "sweep-unfurl"
                }`}
              >
                {viewMode === "master" && (
                  <>
                    <div className="artboard-exhibit-tag">
                      <span>
                        {isEn
                          ? `EXHIBIT ${activeCase.num} / ${activeCase.categoryEn}`
                          : `展品 ${SCROLL_NUMERALS[openIndex] ?? activeCase.num} / ${activeCase.category}`}
                      </span>
                    </div>

                    <div className="artboard-master-stage">
                      <div className="artboard-master-wrap" style={{ transform: `scale(${zoom / 100})` }}>
                        <img
                          src={bgMode === "dark" ? activeCase.assets.appDark : activeCase.assets.master}
                          alt={`${activeCase.name} ${activeCase.nameEn}`}
                          className={`artboard-master-img ${bgMode === "dark" ? "is-dark-artboard-mark" : ""}`}
                        />
                      </div>
                    </div>

                    <div className="artboard-master-footer">
                      <div className="artboard-master-caption">
                        <span className="artboard-caption-name">
                          {activeCase.name} / {activeCase.nameEn}
                        </span>
                        <span aria-hidden="true" className="artboard-caption-sep">
                          |
                        </span>
                        <span>{t.inspectorMasterMeta(activeCase.anchors, activeCase.colorsCount)}</span>
                      </div>
                    </div>

                    <span className="scroll-seal-stamp" aria-hidden="true">
                      {isEn ? "SEAL" : "印谱"}
                    </span>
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
                          {idx > 0 && (
                            <span aria-hidden="true" className="deliverable-sep">
                              /
                            </span>
                          )}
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

            <span aria-hidden="true" className="scroll-geshui right" />
          </div>

          <span aria-hidden="true" className="scroll-roller right">
            <span className="roller-cap top" />
            <span className="roller-ferrule top" />
            <span className="roller-shaft" />
            <span className="roller-ferrule bottom" />
            <span className="roller-cap bottom" />
          </span>
        </div>
      </div>

      {/* 底部画布控制栏（与顶栏统一的分段微件语法） */}
      <div className="inspector-footbar">
        <div className="inspector-bg-group">
          <span className="inspector-bg-label">{t.inspectorCanvasBg}</span>
          <div className="inspector-bg-pills">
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
                aria-pressed={isMaster && bgMode === bg}
                className={`inspector-bg-pill ${isMaster && bgMode === bg ? "active" : ""}`}
                onClick={() => onSelectBg(bg)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="inspector-pager" aria-disabled={!isMaster}>
          <button
            type="button"
            className="inspector-pager-btn"
            onClick={() => onZoomChange(-15)}
            disabled={!isMaster || zoom <= ZOOM_MIN}
            aria-label={t.inspectorZoomOut}
          >
            −
          </button>
          <span className="inspector-counter">{zoom}%</span>
          <button
            type="button"
            className="inspector-pager-btn"
            onClick={() => onZoomChange(15)}
            disabled={!isMaster || zoom >= ZOOM_MAX}
            aria-label={t.inspectorZoomIn}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}

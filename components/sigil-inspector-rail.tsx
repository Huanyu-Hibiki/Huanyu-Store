"use client";
import { copyFor, type Locale } from "../lib/i18n";
import type { SigilCase } from "../lib/sigil-cases";

interface SigilInspectorRailProps {
  activeCase: SigilCase;
  locale: Locale;
  installCmd: string;
  promptExpanded: boolean;
  copiedKey: string;
  onTogglePrompt: () => void;
  onCopy: (key: string, text: string, toastLabel: string) => void;
}

export function SigilInspectorRail({
  activeCase,
  locale,
  installCmd,
  promptExpanded,
  copiedKey,
  onTogglePrompt,
  onCopy,
}: SigilInspectorRailProps) {
  const c = copyFor(locale);
  const t = c.detail;
  const isEn = locale === "en";

  return (
    <aside id="sigil-inspector-rail" className="inspector-rail" key={`rail-${activeCase.id}`}>
      <div className="rail-slip rail-header-slip" style={{ animationDelay: "40ms" }}>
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
          {[
            { role: "ink", hex: activeCase.palette.ink },
            { role: "accent", hex: activeCase.palette.accent },
            { role: "paper", hex: activeCase.palette.paper },
            { role: "darkSurface", hex: activeCase.palette.darkSurface },
          ].map(({ role, hex }) => {
            const swatchCopyKey = `hex-${activeCase.id}-${role}`;
            return (
              <button
                key={role}
                type="button"
                className="rail-swatch-btn"
                onClick={() => onCopy(swatchCopyKey, hex, isEn ? "Copied color hex" : "已复制色值")}
                title={`${role}: ${hex}`}
              >
                <i style={{ background: hex }} />
                <span>{copiedKey === swatchCopyKey ? "✓" : hex}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Markdown 提示词面板（展示层隐藏原始围栏，复制按钮输出完整 Markdown） */}
      <div className="rail-slip" style={{ animationDelay: "190ms" }}>
        <div className={`md-prompt-box ${promptExpanded ? "is-expanded" : "is-clamped"}`}>
          <div className="md-prompt-head">
            <span>{t.inspectorPromptLabel}</span>
            <button
              type="button"
              className={`md-copy-btn ${copiedKey === `md-${activeCase.id}` ? "copied" : ""}`}
              onClick={() =>
                onCopy(
                  `md-${activeCase.id}`,
                  activeCase.markdownPrompt,
                  isEn ? "Copied Markdown prompt" : "已复制 Markdown 提示词",
                )
              }
            >
              {copiedKey === `md-${activeCase.id}` ? t.inspectorCopiedMd : t.inspectorCopyMd}
            </button>
          </div>
          <div id="sigil-prompt-body" className="md-prompt-body">
            <div className="md-prompt-title">
              {activeCase.name}（{activeCase.nameEn}）— Logo Prompt
            </div>
            <pre className="md-prompt-pre">{activeCase.prompt}</pre>
          </div>
          <button
            type="button"
            className="md-expand-btn"
            aria-expanded={promptExpanded}
            aria-controls="sigil-prompt-body"
            onClick={onTogglePrompt}
          >
            {promptExpanded ? t.inspectorCollapsePrompt : t.inspectorExpandPrompt}
          </button>
        </div>
      </div>

      {/* 底部免费版安装命令（头部置顶复制按钮，单行防断词） */}
      <div className="rail-slip rail-foot" style={{ animationDelay: "240ms" }}>
        <div className="cmd-block-card">
          <div className="cmd-block-head">
            <span>{t.inspectorInstallLabel}</span>
            <button
              type="button"
              className={`md-copy-btn ${copiedKey === "rail-install" ? "copied" : ""}`}
              onClick={() => onCopy("rail-install", installCmd, c.account.toastCopied)}
            >
              {copiedKey === "rail-install" ? c.flagship.copied : c.flagship.copy}
            </button>
          </div>
          <code className="cmd-block-code">{installCmd}</code>
        </div>
        <p className="rail-pro-hint">{t.inspectorProNote}</p>
      </div>
    </aside>
  );
}

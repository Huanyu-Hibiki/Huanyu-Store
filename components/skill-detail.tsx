"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useCopyFeedback } from "../lib/client-hooks";
import { copyFor, useLocale } from "../lib/i18n";
import { SIGIL_SHOWCASE_CASES } from "../lib/sigil-cases";
import { SITE_TITLE } from "../lib/site-meta";
import type { StorefrontProduct } from "../lib/storefront-data";
import { AccountProvider, useAccount } from "./account";
import { SigilShowcase } from "./sigil-showcase";
import { SurveyCorners } from "./sigil-specimen";
import { TopBar } from "./topbar";

function formatPrice(
  prices: StorefrontProduct["prices"],
  lifetimeText: string,
  intervalText: (iv: string) => string,
): { amountText: string; caption: string } | null {
  const entries = Object.entries(prices);
  if (!entries.length) return null;
  const preferred = prices.lifetime ? ["lifetime", prices.lifetime] : entries[0];
  const [plan, spec] = preferred as [string, { amount: number; currency: string; interval?: string | null }];
  const symbol =
    spec.currency.toLowerCase() === "cny"
      ? "¥"
      : spec.currency.toLowerCase() === "usd"
        ? "$"
        : `${spec.currency.toUpperCase()} `;
  const value = (spec.amount / 100).toFixed(spec.amount % 100 === 0 ? 0 : 2);
  const caption = plan === "lifetime" || !spec.interval ? lifetimeText : intervalText(spec.interval);
  return { amountText: `${symbol}${value}`, caption };
}

/** 将亮点条中的括号脚本名（如（dna_forge.py））弱化为轻量等宽尾注，降低阅读压迫感 */
function renderHighlightText(text: string) {
  const parts = text.split(/([（(][A-Za-z0-9_.-]+\.[a-z]+[）)])/g);
  return parts.map((part, idx) =>
    /^[（(][A-Za-z0-9_.-]+\.[a-z]+[）)]$/.test(part) ? (
      <code key={idx} className="highlight-code-hint">
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

function SkillDetailContent({ product }: { product: StorefrontProduct }) {
  const { locale } = useLocale();
  const c = copyFor(locale);
  const t = c.detail;
  const { email, publisher, hasAllAccess, activeSkills, openAuth, redeemCode, notify, modalOpen } = useAccount();
  const [sampleIndex, setSampleIndex] = useState(0);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [redeemInput, setRedeemInput] = useState("");
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  const { copiedKey: copiedCmd, copy: copyWithFeedback } = useCopyFeedback(
    (text: string) => notify(c.account.toastCopied, text),
    () => notify(c.account.toastCopyFailTitle, c.account.toastCopyFailMsg),
    2400,
  );

  const isEntitled = Boolean(
    product.paidSkill && (publisher || hasAllAccess || activeSkills.includes(product.paidSkill)),
  );
  const priceDisplay = formatPrice(product.prices, t.priceLifetime, t.priceInterval);

  const githubCmd =
    product.repoSlug && product.freeSkill
      ? `npx skills add ${product.repoSlug} --skill ${product.freeSkill}`
      : null;
  const cliFreeCmd = product.freeSkill
    ? `npx github:Huanyu-Hibiki/Huanyu-CLI install ${product.freeSkill}`
    : null;
  const cliProCmd = product.paidSkill
    ? `npx github:Huanyu-Hibiki/Huanyu-CLI install ${product.paidSkill}`
    : null;

  function copy(cmd: string) {
    void copyWithFeedback(cmd, cmd);
  }

  async function handleInlineRedeem(e: FormEvent) {
    e.preventDefault();
    setRedeemError(null);
    if (!email) {
      openAuth();
      return;
    }
    setRedeemBusy(true);
    const res = await redeemCode(redeemInput);
    setRedeemBusy(false);
    if (res.ok) setRedeemInput("");
    else setRedeemError(res.message);
  }

  const localDisplayName =
    locale === "en" ? (product.displayNameEn ?? product.displayName) : product.displayName;
  const pageTitleText = localDisplayName ? `${localDisplayName} · ${product.name}` : product.name;
  const summaryText = locale === "en" && product.summaryEn ? product.summaryEn : product.summary;
  const etymologyText =
    locale === "en" ? (product.etymologyEn ?? product.etymology) : product.etymology;
  const freePoints =
    locale === "en" && product.freeHighlightsEn.length > 0 ? product.freeHighlightsEn : product.freeHighlights;
  const samples = product.preview?.samples ?? [];
  const activeSample = samples[sampleIndex] ?? null;

  useEffect(() => {
    document.title = pageTitleText;
    return () => {
      document.title = SITE_TITLE[locale];
    };
  }, [pageTitleText, locale]);

  return (
    <div className="page-frame" id="top" inert={modalOpen || inspectorOpen}>
      <TopBar accountEmail={email} onOpenAccount={openAuth} />

      <main>
        <div className="detail-breadcrumb">
          <div className="meta-line">
            <Link href="/" className="btn-ghost" style={{ paddingLeft: 0 }}>
              {t.back}
            </Link>
            <span>{c.categories[product.category] ?? product.category}</span>
            {product.license && <span className="meta-jade">{product.license}</span>}
            {product.latestVersion && <span>v{product.latestVersion}</span>}
            {isEntitled && <span className="status-chip vermilion">{t.unlocked}</span>}
          </div>
          {product.repo && (
            <a className="btn-ghost detail-repo-link" href={product.repo} target="_blank" rel="noopener noreferrer">
              {t.githubRepo} ↗
            </a>
          )}
        </div>

        <section
          className={
            product.id === "huanyu-sigil"
              ? "detail-header detail-header-grid page-stage-1"
              : "detail-header page-stage-1"
          }
        >
          <div className="detail-header-copy">
            <h1>
              {localDisplayName ? (
                <>
                  <span className="title-zh">{localDisplayName}</span>
                  <span className="title-dot" aria-hidden="true">
                    {" "}
                    ·{" "}
                  </span>
                  <span className="title-slug">{product.name}</span>
                </>
              ) : (
                product.name
              )}
            </h1>
            <p>{summaryText}</p>
            {etymologyText && (
              <p className="detail-etymology">
                <span className="detail-etymology-tag">{locale === "en" ? "NAME" : "名义"}</span>
                <span>{etymologyText}</span>
              </p>
            )}
          </div>

          {product.id === "huanyu-sigil" && (
            <aside className="detail-spec-ledger tech-rule-top tech-rule-bottom" aria-label={t.archiveKicker}>
              <div className="detail-spec-top">
                <span className="detail-spec-kicker">{t.archiveKicker}</span>
              </div>
              <div className="detail-spec-row">
                <div>
                  <span>{t.archiveAudit}</span>
                  <strong className="meta-jade">99/100</strong>
                </div>
                <div>
                  <span>{t.archiveCases}</span>
                  <strong>{String(SIGIL_SHOWCASE_CASES.length).padStart(2, "0")}</strong>
                </div>
                <div>
                  <span>{t.archiveTouchpoints}</span>
                  <strong>34</strong>
                </div>
              </div>
            </aside>
          )}
        </section>

        {/* 左右双栏开源 vs 专业授权（.survey-card 四角测绘框 + 平直语义色点） */}
        <section
          className={product.paidSkill ? "dual-columns page-stage-2" : "dual-columns asymmetric page-stage-2"}
          aria-label={c.catalog.action}
        >
          <article className="edition-card survey-card oss">
            <SurveyCorners />
            <div className="edition-head">
              <div>
                <div className="edition-kicker meta-jade">
                  <span>01 / {t.ossLabel}</span>
                </div>
                <h2>{product.freeSkill ?? "—"}</h2>
              </div>
              {product.freeSkill && (
                <div className="price-tag">
                  <strong style={{ color: "var(--accent-jade)" }}>{t.ossFree}</strong>
                  <small>{t.ossLicense(product.license)}</small>
                </div>
              )}
            </div>

            {product.freeSkill ? (
              <>
                {freePoints.length > 0 && (
                  <ul className="check-list oss">
                    {freePoints.map((item, idx) => (
                      <li key={`${idx}-${item}`}>
                        <span>{renderHighlightText(item)}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div style={{ display: "grid", gap: "8px", marginTop: "auto" }}>
                  {githubCmd && (
                    <>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: "11.5px", color: "var(--ink-muted)" }}>
                        {t.methodGithub}
                      </div>
                      <div className="cmd-box">
                        <code>{githubCmd}</code>
                        <button type="button" className="cmd-copy" onClick={() => copy(githubCmd)}>
                          {copiedCmd === githubCmd ? c.flagship.copied : c.flagship.copy}
                        </button>
                      </div>
                    </>
                  )}
                  {cliFreeCmd && (
                    <>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: "11.5px", color: "var(--ink-muted)" }}>
                        {product.freeHosted ? t.methodCliHosted : t.methodCliPending}
                      </div>
                      <div className="cmd-box">
                        <code>{cliFreeCmd}</code>
                        <button type="button" className="cmd-copy" onClick={() => copy(cliFreeCmd)}>
                          {copiedCmd === cliFreeCmd ? c.flagship.copied : c.flagship.copy}
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {product.paidSkill && <div className="edition-note">{t.deferNote(product.paidSkill)}</div>}
              </>
            ) : (
              <div className="edition-note">{t.noOss}</div>
            )}
          </article>

          <article className="edition-card survey-card pro">
            <SurveyCorners />
            <div className="edition-head">
              <div>
                <div className="edition-kicker meta-vermilion">
                  <span>02 / {t.proLabel}</span>
                </div>
                <h2>{product.paidSkill ?? `${product.id}-pro`}</h2>
              </div>
              {product.paidSkill && priceDisplay && (
                <div className="price-tag">
                  <strong style={{ color: "var(--accent-vermilion)" }}>{priceDisplay.amountText}</strong>
                  <small>{priceDisplay.caption}</small>
                </div>
              )}
            </div>

            {!product.paidSkill ? (
              <div className="pro-contract-stack">
                <div className="edition-note">
                  <strong>{t.proComingTitle}</strong>
                  {t.proComingBody(product.name, product.license)}
                </div>
                <ul className="check-list pro pro-contract-list">
                  {t.proComingPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <ul className="check-list pro">
                  {(product.proHighlights.length > 0 ? product.proHighlights : t.proDefaultPoints).map((item, idx) => (
                    <li key={`${idx}-${item}`}>{item}</li>
                  ))}
                </ul>

                {isEntitled && cliProCmd ? (
                  <div style={{ marginTop: "auto", display: "grid", gap: "10px" }}>
                    <span className="status-chip jade" style={{ width: "fit-content" }}>
                      ✓ {publisher ? t.publisherBypass : t.entitledBadge(product.paidSkill)}
                    </span>
                    <div className="cmd-box">
                      <code>{cliProCmd}</code>
                      <button type="button" className="cmd-copy" onClick={() => copy(cliProCmd)}>
                        {copiedCmd === cliProCmd ? c.flagship.copied : t.copyInstall}
                      </button>
                    </div>
                    <div className="edition-note">
                      {t.cliLoginHintPrefix}
                      <code>npx github:Huanyu-Hibiki/Huanyu-CLI login</code>
                      {t.cliLoginHintMid}
                      <Link href="/cli" style={{ textDecoration: "underline" }}>
                        /cli
                      </Link>
                      .
                    </div>
                  </div>
                ) : (
                  <div style={{ marginTop: "auto", display: "grid", gap: "10px" }}>
                    {email ? (
                      <form onSubmit={handleInlineRedeem} className="inline-form">
                        <input
                          value={redeemInput}
                          onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
                          placeholder={t.redeemPlaceholder}
                          aria-label={c.account.redeemLabel}
                          autoComplete="off"
                          spellCheck={false}
                          disabled={redeemBusy}
                        />
                        <button type="submit" className="btn btn-vermilion" disabled={redeemBusy}>
                          {redeemBusy ? t.redeeming : t.redeemBtn}
                        </button>
                      </form>
                    ) : (
                      <button type="button" className="btn btn-vermilion" onClick={openAuth}>
                        {t.signInToRedeem}
                      </button>
                    )}
                    {redeemError && (
                      <p className="form-error" role="alert" style={{ margin: 0 }}>
                        {redeemError}
                      </p>
                    )}
                    <div className="edition-note">{t.redeemNote(product.paidSkill)}</div>
                  </div>
                )}
              </>
            )}
          </article>
        </section>

        {/* 实测案例展柜：huanyu-sigil 采用方案 01（2+2+3 印谱展柜 × 全屏画卷检视台） */}
        {product.id === "huanyu-sigil" ? (
          <SigilShowcase
            locale={locale}
            installCmd={githubCmd ?? cliFreeCmd ?? "npx skills add Huanyu-Hibiki/huanyu-sigil --skill huanyu-sigil"}
            onNotify={notify}
            onOpenChange={setInspectorOpen}
          />
        ) : (
          activeSample && (
            <section className="detail-section tech-rule-top page-stage-3">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "12px" }}>
                <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "21px", fontWeight: 500, margin: 0 }}>
                  {t.samplesTitle}
                </h2>
                {samples.length > 1 && (
                  <div className="underline-tabs" role="tablist" aria-label={t.samplesTitle}>
                    {samples.map((sample, idx) => (
                      <button
                        key={sample.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === sampleIndex}
                        className={`underline-tab ${idx === sampleIndex ? "active" : ""}`}
                        onClick={() => setSampleIndex(idx)}
                      >
                        {locale === "en" ? sample.labelEn : sample.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="sample-grid">
                <div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "11.5px", color: "var(--ink-muted)", marginBottom: "8px" }}>
                    {locale === "en" ? activeSample.inputLabelEn : activeSample.inputLabel}
                  </div>
                  <p style={{ margin: 0, fontSize: "14px", color: "var(--ink-soft)", lineHeight: 1.7 }}>
                    {locale === "en" ? activeSample.inputEn : activeSample.input}
                  </p>
                </div>
                <div className="specimen-box" style={{ padding: "18px 20px" }}>
                  <SurveyCorners />
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "11.5px", color: "var(--accent-jade)" }}>
                    {locale === "en" ? activeSample.outputLabelEn : activeSample.outputLabel}
                  </div>
                  <div style={{ fontSize: "13.5px", color: "var(--ink-primary)", lineHeight: 1.65 }}>
                    {locale === "en" ? activeSample.outputEn : activeSample.output}
                  </div>
                </div>
              </div>
            </section>
          )
        )}

        {product.history.length > 0 && (
          <section className="detail-section tech-rule-top">
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "21px", fontWeight: 500, margin: 0 }}>
              {t.changelogTitle}
            </h2>
            <ul className="changelog-list">
              {product.history.map((entry) => (
                <li key={`${entry.skill}-${entry.version}`}>
                  <div>
                    <strong style={{ fontFamily: "var(--font-mono)", fontSize: "13px" }}>
                      {entry.skill} v{entry.version}
                    </strong>
                    {entry.yanked && (
                      <span style={{ marginLeft: "10px", fontFamily: "var(--font-mono)", fontSize: "11.5px", color: "var(--ink-muted)" }}>
                        {t.yanked}
                      </span>
                    )}
                    {entry.notes && (
                      <p style={{ margin: "6px 0 0", fontSize: "13.5px", color: "var(--ink-soft)" }}>{entry.notes}</p>
                    )}
                  </div>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "11.5px", color: "var(--ink-muted)" }}>
                    {entry.published_at.slice(0, 10)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="site-footer tech-rule-top">
        <span style={{ fontFamily: "var(--font-mono)" }}>
          {c.footer.brand} — {c.footer.meta}
        </span>
        <div style={{ display: "flex", gap: "16px", alignItems: "center", fontFamily: "var(--font-mono)" }}>
          <button type="button" className="btn-ghost" onClick={openAuth}>
            {c.footer.myAccess}
          </button>
          <a href="#top" aria-label={c.footer.backTop}>
            ↑
          </a>
        </div>
      </footer>
    </div>
  );
}

export function SkillDetail({ product }: { product: StorefrontProduct }) {
  return (
    <AccountProvider>
      <SkillDetailContent product={product} />
    </AccountProvider>
  );
}

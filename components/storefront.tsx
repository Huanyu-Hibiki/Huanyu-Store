"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useCopyFeedback } from "../lib/client-hooks";
import { copyFor, useLocale } from "../lib/i18n";
import { SITE_TITLE } from "../lib/site-meta";
import type { StorefrontProduct } from "../lib/storefront-data";
import { AccountProvider, useAccount } from "./account";
import { Acquisition } from "./acquisition";
import { Catalog } from "./catalog";
import { HeroSurveyDial, SigilFlagshipSpecimen, SurveyCorners } from "./sigil-specimen";
import { TopBar } from "./topbar";

function StoreContent({ products }: { products: StorefrontProduct[] }) {
  const { locale } = useLocale();
  const c = copyFor(locale);
  const { email, openAuth, modalOpen, notify } = useAccount();
  const flagship = products[0] ?? null;

  const { copiedKey: copiedCmd, copy: copyWithFeedback } = useCopyFeedback(
    (text: string) => notify(c.account.toastCopied, text),
    () => notify(c.account.toastCopyFailTitle, c.account.toastCopyFailMsg),
    2400,
  );

  function copy(cmd: string) {
    void copyWithFeedback(cmd, cmd);
  }

  const ossInstallCmd = flagship
    ? flagship.repoSlug && flagship.freeSkill
      ? `npx skills add ${flagship.repoSlug} --skill ${flagship.freeSkill}`
      : flagship.freeSkill
        ? `npx github:Huanyu-Hibiki/Huanyu-CLI install ${flagship.freeSkill}`
        : null
    : null;

  const proInstallCmd = flagship?.paidSkill
    ? `npx github:Huanyu-Hibiki/Huanyu-CLI install ${flagship.paidSkill}`
    : null;

  const flagshipDisplayName = flagship
    ? locale === "en"
      ? (flagship.displayNameEn ?? flagship.displayName)
      : flagship.displayName
    : null;
  const flagshipSummary = flagship
    ? locale === "en" && flagship.summaryEn
      ? flagship.summaryEn
      : flagship.summary
    : "";

  const flagshipCategory = flagship ? (c.categories[flagship.category] ?? flagship.category) : "";

  useEffect(() => {
    document.title = SITE_TITLE[locale];
  }, [locale]);

  return (
    <div className="page-frame" id="top" inert={modalOpen}>
      <TopBar accountEmail={email} onOpenAccount={openAuth} />

      <main>
        <section className="hero hero-grid page-stage-1" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="hero-kicker">{c.hero.kicker}</div>
            <h1 id="hero-title">
              <span className="hero-line">{c.hero.titleLead}</span>
              <span className="hero-line">
                <em>{c.hero.titleAccent}</em>
                {c.hero.titleTail}
              </span>
            </h1>
            <p>{c.hero.desc}</p>
          </div>

          <HeroSurveyDial count={products.length} locale={locale} />
        </section>

        {/* 展厅主视觉：首发旗舰 .survey-card 四角测绘展陈台 */}
        {flagship && (
          <section className="surface-panel survey-card page-stage-2" aria-labelledby="flagship-title">
            <SurveyCorners />
            <div className={flagship.id === "huanyu-sigil" || flagship.preview ? "flagship-grid" : undefined}>
              <div className="flagship-left">
                <div className="meta-line flagship-meta">
                  <span className="status-chip amber">{c.flagship.featured}</span>
                  <span>NO.01</span>
                  {flagship.freeSkill && (
                    <span className="meta-jade">{c.flagship.openSource(flagship.license)}</span>
                  )}
                  {flagship.latestVersion && <span>v{flagship.latestVersion}</span>}
                  {flagship.paidSkill && <span className="meta-vermilion">{c.flagship.proBadge}</span>}
                  <span>{flagshipCategory}</span>
                </div>

                <h2 className="flagship-title" id="flagship-title">
                  {flagshipDisplayName ? (
                    <>
                      <span className="title-zh">{flagshipDisplayName}</span>
                      <span className="title-dot" aria-hidden="true">
                        {" "}
                        ·{" "}
                      </span>
                      <span className="title-slug">{flagship.name}</span>
                    </>
                  ) : (
                    flagship.name
                  )}
                </h2>
                <p className="flagship-desc">{flagshipSummary}</p>

                <div className="flagship-cmds">
                  {ossInstallCmd && (
                    <div className="cmd-box">
                      <code>{ossInstallCmd}</code>
                      <button type="button" className="cmd-copy" onClick={() => copy(ossInstallCmd)}>
                        {copiedCmd === ossInstallCmd ? c.flagship.copied : c.flagship.copy}
                      </button>
                    </div>
                  )}
                  {proInstallCmd && (
                    <div className="cmd-box">
                      <code>{proInstallCmd}</code>
                      <button type="button" className="cmd-copy" onClick={() => copy(proInstallCmd)}>
                        {copiedCmd === proInstallCmd ? c.flagship.copied : c.flagship.copyPro}
                      </button>
                    </div>
                  )}
                </div>

                <div className="flagship-actions">
                  <Link className="btn btn-jade" href={flagship.page}>
                    {c.flagship.detailBtn} →
                  </Link>
                  {flagship.repo && (
                    <a className="btn btn-subtle" href={flagship.repo} target="_blank" rel="noopener noreferrer">
                      {c.flagship.githubBtn} ↗
                    </a>
                  )}
                  {flagship.paidSkill && (
                    <button type="button" className="btn btn-vermilion" onClick={openAuth}>
                      {c.flagship.redeemBtn}
                    </button>
                  )}
                </div>
              </div>

              {flagship.id === "huanyu-sigil" ? (
                <SigilFlagshipSpecimen locale={locale} />
              ) : (
                flagship.preview && (
                  <aside className="specimen-box" aria-label={flagship.preview.specimenTitle}>
                    <div className="specimen-head">
                      <span>{flagship.preview.specimenTitle}</span>
                      <span>{flagship.preview.specimenBadge}</span>
                    </div>
                    <pre className="specimen-code">{flagship.preview.specimenCode}</pre>
                    <div className="specimen-foot">
                      <span>
                        {locale === "en" ? flagship.preview.specimenFooterLeftEn : flagship.preview.specimenFooterLeft}
                      </span>
                      <span className="meta-jade">
                        {locale === "en" ? flagship.preview.specimenFooterRightEn : flagship.preview.specimenFooterRight}
                      </span>
                    </div>
                  </aside>
                )
              )}
            </div>
          </section>
        )}

        {/* 多技能时展开可搜索的两列细线目录；单品首发阶段避免与上方旗舰卡重复复读 */}
        {products.length > 1 && <Catalog products={products} />}

        <Acquisition sampleSkill={flagship?.freeSkill ?? flagship?.id ?? "huanyu-sigil"} />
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

export function Storefront({ initialProducts }: { initialProducts: StorefrontProduct[] }) {
  return (
    <AccountProvider>
      <StoreContent products={initialProducts} />
    </AccountProvider>
  );
}

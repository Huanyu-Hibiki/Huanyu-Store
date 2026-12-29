"use client";
import { useState } from "react";
import { copyFor, useLocale } from "../lib/i18n";
import { useAccount } from "./account";
import { SurveyCorners } from "./sigil-specimen";

const LOGIN_CMD = "npx github:Huanyu-Hibiki/Huanyu-CLI login";

export function Acquisition({ sampleSkill = "huanyu-sigil" }: { sampleSkill?: string }) {
  const { locale } = useLocale();
  const c = copyFor(locale);
  const t = c.cli;
  const [copiedKey, setCopiedKey] = useState<string>("");
  const { notify } = useAccount();
  const installCmd = `npx github:Huanyu-Hibiki/Huanyu-CLI install ${sampleSkill}`;

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? "" : curr)), 2400);
      notify(c.account.toastCopied, text);
    } catch {
      notify(c.account.toastCopyFailTitle, c.account.toastCopyFailMsg);
    }
  }

  return (
    <section className="cli-strip tech-rule-top page-stage-3" id="installation" aria-labelledby="cli-title">
      <div>
        <div className="meta-line">
          <span>{t.kicker}</span>
        </div>
        <h2 id="cli-title">{t.heading}</h2>
        <p>{t.desc}</p>
      </div>

      <div className="surface-panel survey-card cli-panel-card">
        <SurveyCorners />
        <div className="meta-line cli-panel-head">
          <span>{t.terminalLabel}</span>
          <span>{t.hostsSummary}</span>
        </div>
        <div className="cli-cmd-group">
          <span className="cli-step-label">{t.stepLogin}</span>
          <div className="cmd-box">
            <code>{LOGIN_CMD}</code>
            <button
              type="button"
              className="cmd-copy"
              onClick={() => copy("login", LOGIN_CMD)}
              aria-label={copiedKey === "login" ? t.copiedLogin : t.copyLogin}
            >
              {copiedKey === "login" ? c.flagship.copied : c.flagship.copy}
            </button>
          </div>
        </div>
        <div className="cli-cmd-group">
          <span className="cli-step-label">{t.stepInstall}</span>
          <div className="cmd-box">
            <code>{installCmd}</code>
            <button
              type="button"
              className="cmd-copy"
              onClick={() => copy("install", installCmd)}
              aria-label={copiedKey === "install" ? t.copiedInstall : t.copyInstall}
            >
              {copiedKey === "install" ? c.flagship.copied : c.flagship.copy}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

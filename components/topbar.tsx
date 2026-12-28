"use client";
import Link from "next/link";
import { copyFor, useLocale } from "../lib/i18n";
import { BrandMark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";

export function TopBar({
  accountEmail,
  onOpenAccount,
}: {
  accountEmail?: string | null;
  onOpenAccount?: () => void;
}) {
  const { locale, toggleLocale } = useLocale();
  const t = copyFor(locale).nav;

  return (
    <header className="topbar tech-rule-bottom">
      <Link href="/" className="brand-lockup" aria-label={t.homeAria}>
        <BrandMark size={30} />
        <b className="brand-name">huanyu-skillhub</b>
      </Link>

      <nav className="topnav" aria-label="Main navigation">
        <a
          className="nav-btn"
          href="https://github.com/Huanyu-Hibiki/Huanyu-Skills"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.collection} ↗
        </a>
        <Link className="nav-btn" href="/cli">
          {t.cliAuth}
        </Link>
        <button
          type="button"
          className="nav-btn lang-toggle"
          onClick={toggleLocale}
          aria-label={t.langAria}
        >
          {t.langSwitch}
        </button>
        <ThemeToggle />
        {onOpenAccount && (
          <button type="button" className="nav-btn nav-btn-account" onClick={onOpenAccount}>
            <span>{accountEmail ? accountEmail.split("@")[0] : t.signIn}</span>
          </button>
        )}
      </nav>
    </header>
  );
}

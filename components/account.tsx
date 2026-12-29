"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { copyFor, useLocale } from "../lib/i18n";
import { BrandMark } from "./brand-mark";
import { SurveyCorners } from "./sigil-specimen";

export type UserEntitlementItem = {
  id: string;
  skill: string;
  status: string;
  plan: string | null;
  source_type: string;
  expires_at: string | null;
  created_at: string;
};

type AccountContextValue = {
  email: string | null;
  publisher: boolean;
  hasAllAccess: boolean;
  activeSkills: string[];
  entitlements: UserEntitlementItem[];
  loading: boolean;
  modalOpen: boolean;
  openAuth: () => void;
  closeAuth: () => void;
  refreshAccount: () => Promise<void>;
  redeemCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  notify: (title: string, message: string) => void;
};

const AccountContext = createContext<AccountContextValue | null>(null);

export function useAccount(): AccountContextValue {
  const value = useContext(AccountContext);
  if (!value) throw new Error("AccountProvider required");
  return value;
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const { locale } = useLocale();
  const t = copyFor(locale).account;

  const [email, setEmail] = useState<string | null>(null);
  const [publisher, setPublisher] = useState(false);
  const [hasAllAccess, setHasAllAccess] = useState(false);
  const [activeSkills, setActiveSkills] = useState<string[]>([]);
  const [entitlements, setEntitlements] = useState<UserEntitlementItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [stage, setStage] = useState<"email" | "code">("email");
  const [emailInput, setEmailInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const notify = useCallback((title: string, message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ title, message });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  const applyAccountPayload = useCallback((data: {
    authenticated?: boolean;
    email?: string | null;
    publisher?: boolean;
    has_all_access?: boolean;
    active_skills?: string[];
    entitlements?: UserEntitlementItem[];
  } | null) => {
    if (!data || data.authenticated === false || !data.email) {
      setEmail(null);
      setPublisher(false);
      setHasAllAccess(false);
      setActiveSkills([]);
      setEntitlements([]);
      return;
    }
    setEmail(data.email);
    setPublisher(Boolean(data.publisher));
    setHasAllAccess(Boolean(data.has_all_access));
    setActiveSkills(Array.isArray(data.active_skills) ? data.active_skills : []);
    setEntitlements(Array.isArray(data.entitlements) ? data.entitlements : []);
  }, []);

  const refreshAccount = useCallback(async () => {
    try {
      const res = await fetch("/api/account/entitlements?optional=1", { cache: "no-store" });
      if (!res.ok) {
        applyAccountPayload(null);
        return;
      }
      applyAccountPayload(await res.json());
    } catch {
      /* 静默保持未登录态 */
    } finally {
      setLoading(false);
    }
  }, [applyAccountPayload]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/account/entitlements?optional=1", { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          applyAccountPayload(null);
          return;
        }
        const data = await res.json();
        if (!cancelled) applyAccountPayload(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [applyAccountPayload]);

  const openAuth = useCallback(() => {
    if (!modalOpen) returnFocus.current = document.activeElement as HTMLElement | null;
    setError(null);
    setModalOpen(true);
  }, [modalOpen]);

  const closeAuth = useCallback(() => {
    setModalOpen(false);
    setError(null);
  }, []);

  useEffect(() => {
    if (!modalOpen) {
      returnFocus.current?.focus();
      returnFocus.current = null;
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeAuth();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen, closeAuth]);

  async function sendOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: emailInput }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setStage("code");
        notify(t.toastSentTitle, t.toastSentMsg(emailInput.trim().toLowerCase()));
      } else {
        setError(data?.message || (locale === "en" ? "Failed to send code." : "验证码发送失败，请稍后重试。"));
      }
    } catch {
      setError(locale === "en" ? "Network error. Please retry." : "网络异常，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: emailInput, code: otpInput }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setOtpInput("");
        setStage("email");
        await refreshAccount();
        notify(t.toastSignedInTitle, t.toastSignedInMsg);
      } else {
        setError(data?.message || (locale === "en" ? "Invalid or expired code." : "验证码无效或已过期。"));
      }
    } catch {
      setError(locale === "en" ? "Network error. Please retry." : "网络异常，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message || (locale === "en" ? "Failed to sign out." : "退出失败，请稍后重试。"));
        return;
      }
      await refreshAccount();
      setStage("email");
      setOtpInput("");
      notify(t.toastSignedOutTitle, t.toastSignedOutMsg);
    } catch {
      setError(locale === "en" ? "Failed to sign out." : "退出失败，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  const redeemCode = useCallback(
    async (raw: string): Promise<{ ok: boolean; message: string }> => {
      const trimmed = raw.trim();
      if (!trimmed) return { ok: false, message: locale === "en" ? "Please enter a code." : "请输入兑换码。" };
      try {
        const res = await fetch("/api/account/redeem", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ code: trimmed }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok) {
          await refreshAccount();
          const skillName = data?.grant?.skill === "*" ? t.allAccess : data?.grant?.skill;
          const message = t.toastRedeemedMsg(skillName);
          notify(t.toastRedeemedTitle, message);
          return { ok: true, message };
        }
        return { ok: false, message: data?.message || (locale === "en" ? "Redemption failed." : "兑换失败，请核对兑换码。") };
      } catch {
        return { ok: false, message: locale === "en" ? "Network error." : "网络异常，请稍后重试。" };
      }
    },
    [locale, notify, refreshAccount, t],
  );

  async function submitRedeem(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await redeemCode(codeInput);
    setBusy(false);
    if (res.ok) setCodeInput("");
    else setError(res.message);
  }

  return (
    <AccountContext.Provider
      value={{
        email,
        publisher,
        hasAllAccess,
        activeSkills,
        entitlements,
        loading,
        modalOpen,
        openAuth,
        closeAuth,
        refreshAccount,
        redeemCode,
        notify,
      }}
    >
      {children}

      {modalOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeAuth();
          }}
        >
          <div
            ref={dialogRef}
            className="auth-dialog survey-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-dialog-title"
            tabIndex={-1}
          >
            <SurveyCorners />
            <div className="auth-dialog-head tech-rule-bottom">
              <div className="auth-brand-row">
                <BrandMark size={18} detail="micro" />
                <span className="meta-vermilion auth-kicker">01 / {t.kicker}</span>
              </div>
              <button type="button" className="modal-close" onClick={closeAuth} aria-label={t.closeAria}>
                ×
              </button>
            </div>
            <h2 id="auth-dialog-title">{email ? t.titleAuthed : t.titleGuest}</h2>

            {email ? (
              <div>
                <div className="account-bar">
                  <span>{email}</span>
                  <button type="button" style={{ color: "var(--accent-vermilion)" }} onClick={logout} disabled={busy}>
                    {t.logout}
                  </button>
                </div>

                <div className="entitlement-box">
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--ink-muted)" }}>
                    {t.activeLabel}
                  </div>
                  {entitlements.length === 0 ? (
                    <span style={{ color: "var(--ink-soft)" }}>{t.noGrants}</span>
                  ) : (
                    entitlements.map((item) => (
                      <div key={item.id} className="entitlement-row">
                        <strong style={{ fontFamily: "var(--font-mono)", fontSize: "13px" }}>
                          {item.skill === "*" ? t.allAccess : item.skill}
                        </strong>
                        <span className="meta-jade" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>
                          {item.status === "lifetime" ? t.lifetime : item.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={submitRedeem} className="form-field">
                  <label htmlFor="modal-redeem-code">{t.redeemLabel}</label>
                  <div className="inline-form">
                    <input
                      id="modal-redeem-code"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                      placeholder="HY-XXXX-XXXX-XXXX-XXXX"
                      autoComplete="off"
                      spellCheck={false}
                      disabled={busy}
                    />
                    <button type="submit" className="btn btn-jade" disabled={busy}>
                      {busy ? t.redeeming : t.redeemAction}
                    </button>
                  </div>
                </form>

                <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <Link href="/cli" className="btn-ghost" onClick={closeAuth}>
                    {t.toCli}
                  </Link>
                </div>
              </div>
            ) : stage === "email" ? (
              <form onSubmit={sendOtp}>
                <p className="auth-desc">{t.emailHint}</p>
                <div className="form-field">
                  <label htmlFor="auth-email">{t.emailLabel}</label>
                  <input
                    id="auth-email"
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    disabled={busy}
                  />
                </div>
                <div style={{ marginTop: "16px" }}>
                  <button type="submit" className="submit-button" style={{ width: "100%" }} disabled={busy}>
                    {busy ? t.sending : t.sendCode}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={verifyOtp}>
                <p className="auth-desc">{t.otpHint(emailInput.trim().toLowerCase())}</p>
                <div className="form-field">
                  <label htmlFor="auth-otp">{t.otpLabel}</label>
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    minLength={6}
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder={t.otpPlaceholder}
                    autoComplete="one-time-code"
                    required
                    disabled={busy}
                  />
                </div>
                <div style={{ marginTop: "16px", display: "flex", gap: "10px" }}>
                  <button type="submit" className="submit-button" style={{ flex: 1 }} disabled={busy}>
                    {busy ? t.verifying : t.verify}
                  </button>
                  <button
                    type="button"
                    className="btn btn-subtle"
                    onClick={() => {
                      setStage("email");
                      setOtpInput("");
                      setError(null);
                    }}
                    disabled={busy}
                  >
                    {t.changeEmail}
                  </button>
                </div>
              </form>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <div>
            <b>{toast.title}</b>
            <p>{toast.message}</p>
          </div>
          <button type="button" onClick={() => setToast(null)} aria-label="Close">
            ×
          </button>
        </div>
      )}
    </AccountContext.Provider>
  );
}

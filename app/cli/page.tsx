"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { SurveyCorners } from "../../components/sigil-specimen";
import { TopBar } from "../../components/topbar";
import { useCopyFeedback } from "../../lib/client-hooks";
import { copyFor, useLocale } from "../../lib/i18n";

/** /cli：无密码邮箱验证码登录页 + 已登录态下的设备码确认卡（hy login）。 */
export default function CliPage() {
  const { locale } = useLocale();
  const t = copyFor(locale).cliPage;

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"email" | "code">("email");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [deviceCode, setDeviceCode] = useState(() => {
    const fromUrl = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("code");
    return fromUrl ? fromUrl.toUpperCase() : "";
  });
  const [deviceResult, setDeviceResult] = useState<"approved" | "denied" | null>(null);
  const [clientInfo, setClientInfo] = useState<{ code: string; client_name: string | null; platform: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { copiedKey, copy } = useCopyFeedback(
    undefined,
    () => setError(copyFor(locale).account.toastCopyFailMsg),
    2200,
  );
  const copiedLogin = copiedKey === "cli-login";

  function copyLoginCmd() {
    setError(null);
    void copy("cli-login", "npx github:Huanyu-Hibiki/Huanyu-CLI login");
  }

  useEffect(() => {
    fetch("/api/account/entitlements?optional=1", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (data?.authenticated && data?.email) setSessionEmail(data.email);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (deviceCode.replace(/[^A-Za-z0-9]/g, "").length !== 8) return;
    let cancelled = false;
    fetch(`/api/cli/approve?code=${encodeURIComponent(deviceCode)}`)
      .then(async (res) => {
        if (!cancelled && res.ok) setClientInfo({ code: deviceCode, ...(await res.json()) });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [deviceCode]);

  async function call(path: string, body: unknown): Promise<{ ok: boolean; message?: string; email?: string; status?: string }> {
    setBusy(true);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      return { ok: res.ok, ...(data ?? {}) };
    } catch {
      return { ok: false, message: locale === "en" ? "Network error. Please retry." : "网络异常，请稍后重试" };
    } finally {
      setBusy(false);
    }
  }

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const result = await call("/api/auth/code", { email });
    if (result.ok) setStage("code");
    else setError(result.message || (locale === "en" ? "Failed to send." : "发送失败，请稍后重试"));
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const result = await call("/api/auth/verify", { email, code });
    if (result.ok) {
      setSessionEmail(result.email || email.trim().toLowerCase());
      setCode("");
      setStage("email");
    } else setError(result.message || (locale === "en" ? "Verification failed." : "验证失败，请稍后重试"));
  }

  async function logout() {
    setError(null);
    const result = await call("/api/auth/logout", {});
    if (result.ok) {
      setSessionEmail(null);
      setDeviceResult(null);
      setStage("email");
      setCode("");
    } else setError(result.message || (locale === "en" ? "Sign out failed." : "退出失败，请稍后重试"));
  }

  async function decideDevice(approve: boolean) {
    setError(null);
    const result = await call("/api/cli/approve", { user_code: deviceCode, approve });
    if (result.ok) setDeviceResult(approve ? "approved" : "denied");
    else setError(result.message || (locale === "en" ? "Action failed." : "操作失败，请稍后重试"));
  }

  return (
    <div className="page-frame">
      <TopBar accountEmail={sessionEmail} />
      <main className="cli-shell page-stage-1">
        <div className="cli-breadcrumb">
          <Link href="/" className="btn-ghost" style={{ paddingLeft: 0 }}>
            {copyFor(locale).detail.back}
          </Link>
          <span>DEVICE FLOW / RFC 8628</span>
        </div>

        {/* RFC 8628 三段握手标尺 */}
        <ol className="cli-steps-ruler tech-rule-bottom" aria-label={t.stepsAria}>
          <li className="is-done">{t.step1}</li>
          <li className={sessionEmail ? "is-done" : "is-current"}>{t.step2}</li>
          <li className={deviceResult === "approved" ? "is-done" : sessionEmail ? "is-current" : ""}>{t.step3}</li>
        </ol>

        <div className="cli-workbench">
          <div className="cli-card survey-card">
            <SurveyCorners />
            <div className="edition-kicker meta-vermilion">
              <span>01 / {t.kicker}</span>
            </div>
          {sessionEmail ? (
            <>
              <h1>{t.signedIn}</h1>
              <p className="cli-email">{sessionEmail}</p>
              <div className="cli-device-slot">
                <h3>{t.deviceTitle}</h3>
                <p>
                  {t.deviceDescPrefix}
                  <code>hy login</code>
                </p>
                {clientInfo && clientInfo.code === deviceCode ? (
                  <p>{t.applicant(clientInfo.client_name, clientInfo.platform)}</p>
                ) : null}
                {deviceResult ? (
                  deviceResult === "approved" ? (
                    <p style={{ color: "var(--accent-jade)" }}>{t.approved}</p>
                  ) : (
                    <p style={{ color: "var(--accent-vermilion)" }}>{t.denied}</p>
                  )
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      decideDevice(true);
                    }}
                  >
                    <div className="cli-field">
                      <label htmlFor="device-code">{t.codeLabel}</label>
                      <input
                        id="device-code"
                        name="device-code"
                        value={deviceCode}
                        onChange={(e) => setDeviceCode(e.target.value.toUpperCase())}
                        autoCapitalize="characters"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="XXXX-XXXX"
                        disabled={busy}
                      />
                    </div>
                    <div className="cli-actions-stack">
                      <button className="submit-button" type="submit" disabled={busy}>
                        <span>{busy ? t.submitting : t.approveBtn}</span>
                      </button>
                      <button className="cli-link" type="button" onClick={() => decideDevice(false)} disabled={busy}>
                        {t.denyBtn}
                      </button>
                    </div>
                  </form>
                )}
              </div>
              <button className="btn btn-subtle" style={{ width: "100%" }} type="button" onClick={logout} disabled={busy}>
                {busy ? t.loggingOut : t.logoutBtn}
              </button>
            </>
          ) : (
            <>
              <h1>{t.guestTitle}</h1>
              <p className="cli-description">{t.guestDesc}</p>
              {stage === "email" ? (
                <form onSubmit={sendCode}>
                  <div className="cli-field">
                    <label htmlFor="email">{t.emailLabel}</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      disabled={busy}
                    />
                  </div>
                  <button className="submit-button" style={{ width: "100%" }} type="submit" disabled={busy}>
                    {busy ? t.sendingBtn : t.sendBtn}
                  </button>
                </form>
              ) : (
                <form onSubmit={verify}>
                  <div className="cli-field">
                    <label htmlFor="code">{t.otpLabel(email.trim().toLowerCase())}</label>
                    <input
                      id="code"
                      name="code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      minLength={6}
                      maxLength={6}
                      required
                      autoComplete="one-time-code"
                      placeholder="6"
                      disabled={busy}
                    />
                  </div>
                  <div className="cli-actions-stack">
                    <button className="submit-button" type="submit" disabled={busy}>
                      {busy ? t.loggingInBtn : t.loginBtn}
                    </button>
                    <button
                      className="cli-link"
                      type="button"
                      onClick={() => {
                        setStage("email");
                        setCode("");
                        setError(null);
                      }}
                      disabled={busy}
                    >
                      {t.changeEmail}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
          {error && (
            <p className="cli-error" role="alert">
              {error}
            </p>
          )}
          </div>

          <aside className="cli-side-card survey-card">
            <SurveyCorners />
            <div className="edition-kicker meta-jade">
              <span>02 / {t.sideTitle}</span>
            </div>
            <p className="cli-side-desc">{t.sideNote}</p>
            <div className="cmd-block-card">
              <div className="cmd-block-head">
                <span>{locale === "en" ? "Terminal login command" : "终端登录命令"}</span>
                <button
                  type="button"
                  className={`md-copy-btn ${copiedLogin ? "copied" : ""}`}
                  onClick={copyLoginCmd}
                >
                  {copiedLogin ? copyFor(locale).flagship.copied : copyFor(locale).flagship.copy}
                </button>
              </div>
              <code className="cmd-block-code">npx github:Huanyu-Hibiki/Huanyu-CLI login</code>
            </div>
            <div className="edition-note">{t.phishingGuard}</div>
          </aside>
        </div>
      </main>

      <footer className="site-footer tech-rule-top cli-footer">
        <span style={{ fontFamily: "var(--font-mono)" }}>
          {copyFor(locale).footer.brand} — {copyFor(locale).footer.meta}
        </span>
        <Link href="/" className="btn-ghost" style={{ paddingRight: 0 }}>
          {copyFor(locale).detail.back}
        </Link>
      </footer>
    </div>
  );
}

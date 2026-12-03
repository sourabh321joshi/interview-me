"use client";

import { createAuthClient } from "better-auth/react";
import BrandLink from "../components/brand-link";
import { useState, type FormEvent } from "react";

const client = createAuthClient();

const headings = {
  signIn: "Sign in",
  register: "Create an account",
  verify: "Verify your email",
  forgot: "Reset your password",
};
type Mode = keyof typeof headings;

const pendingLabels: Record<Mode, string> = {
  signIn: "Signing in…",
  register: "Creating account…",
  verify: "Verifying code…",
  forgot: "Requesting reset link…",
};

async function postEmailCode(action: "send-verification-otp" | "verify-email", body: object) {
  const response = await fetch(`/api/auth/email-otp/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message || "Could not complete email verification. Try again.");
  }
}

export default function SignInForm({ google, emailEnabled, destination, authUnavailable, forgot }: {
  google: boolean; emailEnabled: boolean; destination: string; authUnavailable: boolean; forgot: boolean;
}) {
  const [mode, setMode] = useState<Mode>(forgot && emailEnabled ? "forgot" : "signIn");
  const [email, setEmail] = useState("");
  const [pendingPassword, setPendingPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | "resend" | null>(null);
  const [error, setError] = useState(authUnavailable ? "Sign-in is temporarily unavailable. Try again in a moment." : "");
  const showGoogle = google && (mode === "signIn" || mode === "register");

  function changeMode(next: Mode) {
    setMode(next);
    setPendingPassword("");
    setError("");
    setNotice("");
  }

  function beginVerification(password: string) {
    setPendingPassword(password);
    setMode("verify");
    setNotice("Check your inbox for a six-digit code. It expires in five minutes.");
  }

  async function resendCode() {
    if (busy) return;
    setBusy("resend");
    setError("");
    try {
      await postEmailCode("send-verification-otp", { email: email.trim(), password: pendingPassword, type: "email-verification" });
      setNotice("Check your inbox for the verification code.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not send a code. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const address = email.trim();
    const password = mode === "verify" ? pendingPassword : String(fields.get("password") ?? "");
    setError("");
    setBusy("email");
    try {
      if (mode === "forgot") {
        const result = await client.requestPasswordReset({ email: address, redirectTo: "/reset-password" });
        if (result.error) throw new Error(result.error.message || "Could not request a reset link. Try again.");
        setNotice("If an account uses this address, a password reset link will arrive by email.");
        return;
      }
      if (mode === "register") {
        const result = await client.signUp.email({ name: String(fields.get("name")).trim(), email: address, password });
        if (result.error?.code === "EMAIL_ALREADY_REGISTERED") {
          changeMode("signIn");
          setError("This email already has an account. Sign in or reset your password.");
          return;
        }
        if (result.error) throw new Error(result.error.message || "Could not create your account. Try again.");
        beginVerification(password);
        return;
      }
      if (mode === "verify") {
        await postEmailCode("verify-email", { email: address, password, otp: String(fields.get("otp")) });
        changeMode("signIn");
      }
      const result = await client.signIn.email({ email: address, password });
      if (result.error?.code === "EMAIL_NOT_VERIFIED") {
        beginVerification(password);
        await postEmailCode("send-verification-otp", { email: address, password, type: "email-verification" });
      } else if (result.error) {
        throw new Error(result.error.message || "Could not sign in. Try again.");
      } else {
        window.location.assign(destination);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not reach the server. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function signInWithGoogle() {
    if (busy) return;
    setError("");
    setBusy("google");
    try {
      const result = await client.signIn.social({ provider: "google", callbackURL: destination });
      if (result.error) setError("Google sign-in failed. Try again.");
    } catch {
      setError("Could not reach Google sign-in.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(360px,0.95fr)_minmax(0,1.05fr)]">
      <div className="flex min-w-0 flex-col">
        <header className="flex min-h-20 items-center px-6 sm:px-10 lg:px-12">
          <BrandLink />
        </header>

        <div className="mx-auto flex w-full max-w-[480px] flex-1 items-center px-6 pb-14 pt-6 sm:px-10">
          <section aria-labelledby="auth-title" className="w-full">
            <div key={mode} className="auth-heading">
              <h1 id="auth-title" className="text-4xl font-semibold tracking-tight sm:text-[2.65rem]">{headings[mode]}</h1>
            </div>

            {showGoogle && (
              <>
                <button type="button" className="mt-7 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-input-line bg-white px-4 text-sm font-semibold hover:border-indigo-400 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-60"
                  disabled={busy !== null} onClick={signInWithGoogle}>
                  {busy === "google" ? "Opening Google…" : "Continue with Google"}
                </button>
                {emailEnabled && (
                  <div className="my-5 flex items-center gap-3 text-xs text-muted before:flex-1 before:border-t before:border-line after:flex-1 after:border-t after:border-line">
                    or use email
                  </div>
                )}
              </>
            )}

            {emailEnabled && (
              <>
                <form key={mode} method="post" onSubmit={submit} className={showGoogle ? "grid gap-4" : "mt-7 grid gap-4"}>
                  {mode === "register" && <label className="auth-name-field grid gap-1.5 text-sm font-medium">
                    Your name
                    <input className="field" name="name" required autoComplete="name" />
                  </label>}
                  <label className="grid gap-1.5 text-sm font-medium">
                    Email address
                    <input className="field" name="email" type="email" required autoComplete="email" value={email}
                      readOnly={mode === "verify" || busy !== null} onChange={event => setEmail(event.target.value)} />
                  </label>
                  {(mode === "signIn" || mode === "register") && <label className="grid gap-1.5 text-sm font-medium">
                    Password
                    <input className="field" name="password" type="password" minLength={8} maxLength={128} required
                      autoComplete={mode === "register" ? "new-password" : "current-password"} />
                  </label>}
                  {mode === "verify" && <label className="grid gap-1.5 text-sm font-medium">
                    Verification code
                    <input className="field" name="otp" type="text" inputMode="numeric" autoComplete="one-time-code"
                      pattern="[0-9]{6}" maxLength={6} required />
                  </label>}
                  {notice && <p role="status" className="text-sm text-muted">{notice}</p>}
                  <button type="submit" className="action mt-1 min-h-11 w-full cursor-pointer text-sm disabled:cursor-not-allowed" disabled={busy !== null}>
                    {busy === "email" ? pendingLabels[mode] : mode === "verify" ? "Verify and sign in" : mode === "forgot" ? "Send reset link" : headings[mode]}
                  </button>
                </form>
                <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm font-semibold text-indigo-700">
                  {mode !== "signIn" && <button type="button" className="cursor-pointer hover:underline" disabled={busy !== null}
                    onClick={() => changeMode("signIn")}>Back to sign in</button>}
                  {mode === "signIn" && <>
                    <button type="button" className="cursor-pointer hover:underline" disabled={busy !== null}
                      onClick={() => changeMode("register")}>Create an account</button>
                    <button type="button" className="cursor-pointer hover:underline" disabled={busy !== null}
                      onClick={() => changeMode("forgot")}>Forgot password?</button>
                  </>}
                  {mode === "verify" && <button type="button" className="cursor-pointer hover:underline" disabled={busy !== null}
                    onClick={() => void resendCode()}>{busy === "resend" ? "Sending code…" : "Resend code"}</button>}
                </div>
              </>
            )}
            {!emailEnabled && <p className="mt-4 text-sm text-muted">
              {google ? "Email sign-in is currently unavailable." : "Sign-in is currently unavailable. Please try again later."}
            </p>}
            {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          </section>
        </div>
      </div>

      <aside className="auth-story m-3 hidden items-center overflow-hidden rounded-[28px] border border-indigo-100 px-12 py-14 lg:flex xl:px-20">
        <div className="mx-auto w-full max-w-md">
          <h2 className="max-w-sm text-5xl leading-[1.08] font-semibold tracking-[-0.06em] text-indigo-950">
            Practice talking through what you built.
          </h2>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-indigo-900">
            Answer questions about your projects and get feedback grounded in what you said.
          </p>
          <figure className="mt-9 rounded-2xl border border-indigo-100 bg-white p-6 shadow-[0_16px_45px_#312e8112]">
            <figcaption className="text-xs font-semibold text-indigo-700">Example interview question</figcaption>
            <blockquote className="mt-3 text-lg leading-snug font-semibold tracking-tight">
              “How did you keep your Kanban board in sync across tabs?”
            </blockquote>
            <p className="mt-4 border-t border-line pt-4 text-sm leading-relaxed text-muted">
              <span className="font-semibold text-foreground">Feedback</span><br />
              Explain how the board catches up after the connection drops.
            </p>
          </figure>
        </div>
      </aside>
    </main>
  );
}

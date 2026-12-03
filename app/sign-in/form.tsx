"use client";

import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";
import BrandLink from "../components/brand-link";
import { Spinner } from "../components/spinner";
import { useState, type FormEvent } from "react";

const client = createAuthClient({ plugins: [emailOTPClient()] });

export default function SignInForm({ google, emailEnabled, destination, authUnavailable }: {
  google: boolean; emailEnabled: boolean; destination: string; authUnavailable: boolean;
}) {
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState(authUnavailable ? "Sign-in is temporarily unavailable. Try again in a moment." : "");

  async function sendCode() {
    if (busy) return;
    setError("");
    setNotice("");
    setBusy("email");
    try {
      const result = await client.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" });
      if (result.error) setError(result.error.message || "Could not request a code. Try again.");
      else {
        setCodeSent(true);
        setNotice("Check your inbox for a six-digit code. It expires in five minutes.");
      }
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!codeSent) {
      await sendCode();
      return;
    }

    const otp = String(new FormData(event.currentTarget).get("otp"));
    setError("");
    setBusy("email");
    try {
      const result = await client.signIn.emailOtp({ email: email.trim(), otp });
      if (result.error) setError(result.error.message || "Could not verify the code. Try again.");
      else window.location.assign(destination);
    } catch {
      setError("Could not reach the server. Try again.");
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
            <div className="auth-heading">
              <h1 id="auth-title" className="text-4xl font-semibold tracking-tight sm:text-[2.65rem]">
                Sign in or create an account
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Save your interviews and get back to your feedback anytime.
              </p>
            </div>

            {google && (
              <>
                <button type="button" className="mt-7 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-input-line bg-white px-4 text-sm font-semibold hover:border-indigo-400 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-60"
                  disabled={busy !== null} onClick={signInWithGoogle}>
                  {busy === "google" && <Spinner />}
                  {busy === "google" ? "Opening Google…" : "Continue with Google"}
                </button>
                {emailEnabled && (
                  <div className="my-5 flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                    or use email
                  </div>
                )}
              </>
            )}

            {emailEnabled && (
              <form method="post" onSubmit={submit} className={google ? "grid gap-4" : "mt-7 grid gap-4"}>
                <label className="grid gap-1.5 text-sm font-medium">
                  Email address
                  <input className="field" name="email" type="email" required autoComplete="email"
                    value={email} readOnly={codeSent || busy !== null} onChange={event => setEmail(event.target.value)} />
                </label>
                {notice && <p role="status" className="text-sm text-muted">{notice}</p>}
                {codeSent && (
                  <label className="grid gap-1.5 text-sm font-medium">
                    Verification code
                    <input className="field" name="otp" type="text" inputMode="numeric" autoComplete="one-time-code"
                      pattern="[0-9]{6}" maxLength={6} required />
                  </label>
                )}
                <button type="submit" className="action mt-1 min-h-11 w-full cursor-pointer text-sm disabled:cursor-not-allowed" disabled={busy !== null}>
                  {busy === "email" && <Spinner />}
                  {codeSent ? "Verify and continue" : "Send sign-in code"}
                </button>
                {codeSent && (
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <button type="button" className="cursor-pointer font-semibold text-indigo-700 hover:underline disabled:opacity-60"
                      disabled={busy !== null} onClick={() => { setCodeSent(false); setNotice(""); setError(""); }}>
                      Change email
                    </button>
                    <button type="button" className="cursor-pointer font-semibold text-indigo-700 hover:underline disabled:opacity-60"
                      disabled={busy !== null} onClick={() => void sendCode()}>
                      Resend code
                    </button>
                  </div>
                )}
              </form>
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

"use client";

import { createAuthClient } from "better-auth/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

const client = createAuthClient();

export default function SignInForm({ google, destination }: { google: boolean; destination: string }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setError("");
    setBusy("email");
    try {
      const result = register
        ? await client.signUp.email({ name: String(form.get("name")), email, password })
        : await client.signIn.email({ email, password });
      if (result.error) setError(result.error.message || "Could not sign in.");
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
          <Link href="/" className="inline-flex items-center gap-2.5 font-semibold tracking-tight">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-indigo-700">
              <span className="relative flex h-3.5 w-4 flex-col justify-center gap-0.5 rounded-sm border border-white px-0.5 after:absolute after:-bottom-0.5 after:left-0.5 after:size-1 after:rotate-45 after:border-r after:border-b after:border-white after:bg-indigo-700">
                <span className="h-px w-2 bg-white" />
                <span className="h-px w-1.5 bg-white" />
              </span>
            </span>
            Interview Me
          </Link>
        </header>

        <div className="mx-auto flex w-full max-w-[480px] flex-1 items-center px-6 pb-14 pt-6 sm:px-10">
          <section aria-labelledby="auth-title" className="w-full">
            <div key={register ? "register" : "sign-in"} className="auth-heading">
              <h1 id="auth-title" className="text-4xl font-semibold tracking-tight sm:text-[2.65rem]">
                {register ? "Create your account" : "Welcome back"}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {register ? "Create an account to save your interviews and feedback." : "Sign in to continue your interview practice."}
              </p>
            </div>

            {google && (
              <>
                <button type="button" className="mt-7 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-input-line bg-white px-4 text-sm font-semibold hover:border-indigo-400 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-60"
                  disabled={busy !== null} onClick={signInWithGoogle}>
                  {busy === "google" ? "Opening Google…" : "Continue with Google"}
                </button>
                <div className="my-5 flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                  or use email
                </div>
              </>
            )}

            <form onSubmit={submit} className={google ? "grid gap-4" : "mt-7 grid gap-4"}>
              {register && <label className="auth-name-field grid gap-1.5 text-sm font-medium">
                Your name
                <input className="field" name="name" required autoComplete="name" />
              </label>}
              <label className="grid gap-1.5 text-sm font-medium">
                Email address
                <input className="field" name="email" type="email" required autoComplete="email" />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Password
                <input className="field" name="password" type="password" minLength={8} required autoComplete={register ? "new-password" : "current-password"} />
              </label>
              {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
              <button type="submit" className="action mt-1 min-h-11 w-full cursor-pointer text-sm disabled:cursor-not-allowed" disabled={busy !== null}>
                {busy === "email" ? (register ? "Creating account…" : "Signing in…") : (register ? "Create account" : "Sign in")}
              </button>
            </form>
            <div className="mt-6 flex flex-wrap items-baseline justify-center gap-x-1.5 gap-y-1 text-sm text-muted">
              <span>{register ? "Already have an account?" : "New to Interview Me?"}</span>
              <button type="button" className="cursor-pointer rounded-sm font-semibold text-indigo-700 underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60" disabled={busy !== null}
                onClick={() => { setRegister(!register); setError(""); }}>
                {register ? "Sign in" : "Create an account"}
              </button>
            </div>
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

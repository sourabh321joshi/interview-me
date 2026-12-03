"use client";

import { createAuthClient } from "better-auth/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Spinner } from "../components/spinner";

const client = createAuthClient();

export default function ResetPasswordForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const newPassword = String(fields.get("password"));
    if (newPassword !== fields.get("confirm")) {
      setError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await client.resetPassword({ token, newPassword });
      if (result.error) setError(result.error.code === "INVALID_TOKEN"
        ? "This reset link is invalid, expired, or already used. Request a new link."
        : result.error.message || "Could not reset your password. Try again.");
      else setComplete(true);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (complete) return (
    <div className="mt-5 space-y-4">
      <p role="status">Your password is updated.</p>
      <Link className="action inline-flex" href="/sign-in">Sign in</Link>
    </div>
  );

  return (
    <form method="post" onSubmit={submit} className="mt-6 grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium">
        New password
        <input className="field" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Confirm new password
        <input className="field" name="confirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
      </label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button className="action inline-flex min-h-11 items-center justify-center gap-2" type="submit" disabled={busy}>
        {busy && <Spinner />} Set new password
      </button>
      <Link className="text-sm underline" href="/sign-in?forgot=1">Request a new reset link</Link>
    </form>
  );
}

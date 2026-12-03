import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import BrandLink from "../components/brand-link";
import { LoadingStatus } from "../components/spinner";
import ResetPasswordForm from "./reset-form";

export const metadata: Metadata = { title: "Reset your Interview Me password", referrer: "no-referrer" };

type Props = { searchParams: Promise<{ token?: string; error?: string }> };

async function ResetPassword({ searchParams }: Props) {
  const { token, error } = await searchParams;
  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <BrandLink />
      <h1 className="mt-10 text-3xl font-semibold tracking-tight">Set a new password</h1>
      {token && !error ? <ResetPasswordForm token={token} /> : <>
        <p className="mt-4 text-muted">This reset link is invalid or has expired.</p>
        <Link className="mt-5 inline-block underline" href="/sign-in?forgot=1">Request a new reset link</Link>
      </>}
    </main>
  );
}

export default function Page(props: Props) {
  return <Suspense fallback={<LoadingStatus className="mx-auto max-w-xl px-6 py-10">Loading password reset…</LoadingStatus>}>
    <ResetPassword {...props} />
  </Suspense>;
}

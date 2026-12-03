import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { getPublicPageSession } from "@/lib/auth";

export async function AccountLink() {
  const session = await getPublicPageSession(await headers());
  const className = "max-w-28 truncate rounded-lg px-2 py-2 text-sm font-semibold text-muted hover:bg-panel hover:text-indigo-800 sm:max-w-40";

  if (!session) return <Link href="/sign-in" className={className}>Sign in</Link>;
  const name = session.user.name?.trim() || "Account";
  return <Link href="/account" aria-label={name === "Account" ? name : `${name}’s account`} className={className}>{name}</Link>;
}

export default function LandingNavigation() {
  return <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-4">
    <Suspense fallback={null}><AccountLink /></Suspense>
    <Link href="/interview" className="whitespace-nowrap rounded-lg bg-indigo-100 px-3 py-2 text-sm font-semibold text-indigo-900 hover:bg-indigo-200">Start practice</Link>
  </nav>;
}

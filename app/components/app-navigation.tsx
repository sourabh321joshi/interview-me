"use client";

import { createAuthClient } from "better-auth/react";
import Link, { useLinkStatus } from "next/link";
import { useState } from "react";
import BrandLink from "./brand-link";
import { Spinner } from "./spinner";

const client = createAuthClient();
const links = [
  { href: "/interview", label: "Practice" },
  { href: "/history", label: "History" },
  { href: "/voice-test", label: "Voice test" },
  { href: "/account", label: "Account" },
] as const;

function NavigationPending() {
  const { pending } = useLinkStatus();
  return pending && <Spinner className="absolute right-0.5 top-1/2 size-2.5 -translate-y-1/2 text-indigo-600" />;
}

export default function AppNavigation({ current }: { current?: (typeof links)[number]["href"] }) {
  const [state, setState] = useState<"ready" | "pending" | "error">("ready");

  async function signOut() {
    if (state === "pending") return;
    setState("pending");
    try {
      const result = await client.signOut();
      if (result.error) setState("error");
      else window.location.replace("/");
    } catch {
      setState("error");
    }
  }

  return <header className="border-b border-line bg-white">
    <div className="app-navigation mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-3 px-4 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
      <div className="col-start-1 row-start-1"><BrandLink /></div>
      <nav aria-label="Primary" className="col-span-2 row-start-2 flex w-fit max-w-full items-center gap-0.5 rounded-xl border border-line bg-panel p-1 md:col-span-1 md:col-start-2 md:row-start-1">
        {links.map(({ href, label }) => href === current ? (
          <span key={href} aria-current="page" className="whitespace-nowrap rounded-lg bg-indigo-100 px-2 py-2 text-xs font-semibold text-indigo-900 sm:px-3 sm:text-sm">{label}</span>
        ) : (
          <Link key={href} href={href} className="relative whitespace-nowrap rounded-lg py-2 pl-1.5 pr-3 text-xs font-medium text-muted hover:bg-white hover:text-indigo-800 sm:pl-3 sm:pr-4 sm:text-sm">
            {label}<NavigationPending />
          </Link>
        ))}
      </nav>
      <button type="button" onClick={signOut} disabled={state === "pending"}
        className="col-start-2 row-start-1 inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap justify-self-end rounded-lg border border-line px-3 text-sm font-semibold hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-70 md:col-start-3">
        {state === "pending" && <Spinner />}
        {state === "pending" ? "Signing out…" : "Sign out"}
      </button>
    </div>
    {state === "error" && <p role="alert" className="mx-auto max-w-6xl px-4 pb-2 text-right text-sm text-red-700 sm:px-8">Could not sign out. Try again.</p>}
  </header>;
}

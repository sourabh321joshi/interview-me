import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUserId } from "@/lib/auth";
import AppNavigation from "../components/app-navigation";
import { LoadingStatus } from "../components/spinner";
import { createMongoUsersStore } from "@/lib/interviews-store";
import { FREE_DURATION } from "@/lib/interview-plans";
import { testCheckoutConfig } from "@/lib/test-checkout";
import TestCredits from "./test-credits";
import DeleteAccount from "./delete-account";

async function Account() {
  const userId = await getCurrentUserId(await headers());
  if (!userId) redirect("/sign-in");
  const config = testCheckoutConfig();
  const balance = await createMongoUsersStore().allowance(userId, 1);
  return <>
    <AppNavigation current="/account" />
    <main className="mx-auto max-w-xl px-5 py-12">
      <Link className="underline" href="/interview">Back to interview</Link>
      <h1 className="mt-6 text-3xl font-semibold">Your account</h1>
      <p className="mt-3 text-sm text-muted">
        Free {FREE_DURATION / 60}-minute interview {balance.free_interviews_remaining > 0 ? "available" : "used"}
      </p>
      {config && <TestCredits keyId={config.key} balances={balance.credits_by_duration ?? {}} />}
      <DeleteAccount />
    </main>
  </>;
}

export default function Page() {
  return <Suspense fallback={<LoadingStatus className="mx-auto max-w-5xl px-5 py-8">Loading account…</LoadingStatus>}><Account /></Suspense>;
}

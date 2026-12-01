import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import AppNavigation from "../components/app-navigation";
import { LoadingStatus } from "../components/spinner";
import { consentPolicy, hasCurrentConsent } from "@/lib/consent";
import ConsentScreen from "./consent-screen";
import Screen from "./screen";

async function SignedIn() {
  const userId = await getCurrentUserId(await headers());
  if (!userId) redirect("/sign-in");
  if (!await hasCurrentConsent(userId)) return <><AppNavigation current="/interview" /><ConsentScreen {...consentPolicy()} /></>;
  return <><AppNavigation current="/interview" /><Screen /></>;
}
export default function Page() {
  return <Suspense fallback={<LoadingStatus className="mx-auto max-w-5xl px-5 py-8">Loading interview…</LoadingStatus>}><SignedIn /></Suspense>;
}

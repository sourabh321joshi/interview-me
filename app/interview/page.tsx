import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import AppNavigation from "../components/app-navigation";
import { PracticePageLoading } from "../components/page-loading";
import { consentPolicy, hasCurrentConsent } from "@/lib/consent";
import ConsentScreen from "./consent-screen";
import { findLatestReadyProfile } from "@/lib/profiles-store";
import Screen from "./screen";

type Props = { searchParams: Promise<{ interview?: string | string[] }> };

async function SignedIn({ searchParams }: Props) {
  const userId = await getCurrentUserId(await headers());
  if (!userId) redirect("/sign-in");
  if (!await hasCurrentConsent(userId)) return <><AppNavigation current="/interview" /><ConsentScreen {...consentPolicy()} /></>;
  const { interview } = await searchParams;
  const savedProfile = interview ? null : await findLatestReadyProfile(userId);
  return <><AppNavigation current="/interview" /><Screen savedProfile={savedProfile} /></>;
}
export default function Page({ searchParams }: Props) {
  return <Suspense fallback={<PracticePageLoading />}><SignedIn searchParams={searchParams} /></Suspense>;
}

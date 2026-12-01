import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth";
import { consentPolicy, hasCurrentConsent } from "@/lib/consent";
import ConsentScreen from "../interview/consent-screen";
import AppNavigation from "../components/app-navigation";
import { LoadingStatus } from "../components/spinner";
import Screen from "./screen";

type Props = { searchParams: Promise<{ interview?: string }> };
async function SignedIn({ searchParams }: Props) {
  const userId = await getCurrentUserId(await headers());
  if (!userId) {
    const id = (await searchParams).interview;
    redirect(id && /^[a-f0-9]{24}$/i.test(id) ? "/sign-in?report=" + id : "/sign-in");
  }
  if (!await hasCurrentConsent(userId)) return <><AppNavigation /><ConsentScreen {...consentPolicy()} /></>;
  return <><AppNavigation /><Screen /></>;
}
export default function Page(props: Props) {
  return <Suspense fallback={<LoadingStatus className="mx-auto max-w-5xl px-5 py-8">Loading feedback…</LoadingStatus>}><SignedIn {...props} /></Suspense>;
}

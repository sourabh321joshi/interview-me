import SignInForm from "./form";
import { emailSignInConfig } from "@/lib/auth-email";
import { LoadingStatus } from "../components/spinner";
import { Suspense } from "react";

async function Form({ searchParams }: { searchParams: Promise<{ report?: string; error?: string; forgot?: string }> }) {
  const { report, error, forgot } = await searchParams;
  const destination = report && /^[a-f0-9]{24}$/i.test(report) ? "/report?interview=" + report : "/interview";
  return <SignInForm google={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)} emailEnabled={Boolean(emailSignInConfig())} destination={destination} authUnavailable={error === "auth_unavailable"} forgot={forgot === "1"} />;
}
export default function Page(props: { searchParams: Promise<{ report?: string; error?: string; forgot?: string }> }) {
  return <Suspense fallback={<LoadingStatus className="mx-auto max-w-5xl px-5 py-8">Loading sign-in…</LoadingStatus>}><Form {...props} /></Suspense>;
}

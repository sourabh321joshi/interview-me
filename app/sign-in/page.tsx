import SignInForm from "./form";
import { emailSignInConfig } from "@/lib/auth-email";
import { SignInPageLoading } from "../components/page-loading";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPublicPageSession } from "@/lib/auth";

async function Form({ searchParams }: { searchParams: Promise<{ report?: string; error?: string; forgot?: string }> }) {
  const { report, error, forgot } = await searchParams;
  const destination = report && /^[a-f0-9]{24}$/i.test(report) ? "/report?interview=" + report : "/interview";
  if (forgot !== "1" && error !== "auth_unavailable" && await getPublicPageSession(await headers())) {
    redirect(destination);
  }
  return <SignInForm google={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)} emailEnabled={Boolean(emailSignInConfig())} destination={destination} authUnavailable={error === "auth_unavailable"} forgot={forgot === "1"} />;
}
export default function Page(props: { searchParams: Promise<{ report?: string; error?: string; forgot?: string }> }) {
  return <Suspense fallback={<SignInPageLoading />}><Form {...props} /></Suspense>;
}

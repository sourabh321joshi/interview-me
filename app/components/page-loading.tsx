import type { ReactNode } from "react";
import BrandLink from "./brand-link";

function Placeholder({ className, accent = false }: { className: string; accent?: boolean }) {
  return <div className={`rounded-md ${accent ? "bg-indigo-100" : "bg-[#e9eaf2]"} ${className}`} />;
}

function FormField() {
  return <div className="space-y-2">
    <Placeholder className="h-3 w-28" />
    <Placeholder className="h-11 w-full" />
  </div>;
}

function AppPageLoading({ label, children }: { label: string; children: ReactNode }) {
  return <>
    <header className="border-b border-line bg-white">
      <div className="app-navigation mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-3 px-4 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
        <BrandLink href="/interview" />
        <div aria-hidden="true" className="col-span-2 row-start-2 flex w-full max-w-[19rem] items-center gap-2 rounded-xl border border-line bg-panel p-1.5 md:col-span-1 md:col-start-2 md:row-start-1 md:w-72">
          <Placeholder className="h-7 flex-1" />
          <Placeholder className="h-7 flex-1" />
          <Placeholder className="h-7 flex-1" />
          <Placeholder className="h-7 flex-1" />
        </div>
        <div aria-hidden="true" className="col-start-2 row-start-1 justify-self-end md:col-start-3">
          <Placeholder className="h-10 w-[4.75rem]" />
        </div>
      </div>
    </header>
    <p role="status" className="sr-only">{label}</p>
    {children}
  </>;
}

export function PracticePageLoading() {
  return <AppPageLoading label="Loading practice…">
    <main aria-hidden="true" className="mx-auto max-w-5xl px-5 pb-12 sm:px-8">
      <div className="mx-auto mt-9 max-w-2xl sm:mt-14">
        <Placeholder className="h-9 w-56 max-w-full sm:h-10" />
        <Placeholder className="mt-4 h-4 w-11/12" />
        <div className="surface mt-7 space-y-6 p-5 sm:p-8">
          <div className="space-y-2">
            <Placeholder className="h-3 w-20" />
            <div className="flex h-24 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-white">
              <Placeholder accent className="h-4 w-24" />
              <Placeholder className="h-3 w-40 max-w-full" />
            </div>
          </div>
          <FormField />
          <div className="space-y-2">
            <Placeholder className="h-3 w-32" />
            <Placeholder className="h-24 w-full" />
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Placeholder accent className="h-10 w-36" />
            <Placeholder className="h-3 w-32" />
          </div>
        </div>
      </div>
    </main>
  </AppPageLoading>;
}

export function HistoryPageLoading() {
  return <AppPageLoading label="Loading interview history…">
    <main aria-hidden="true" className="mx-auto max-w-5xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Placeholder className="h-9 w-56 max-w-full" />
        <Placeholder accent className="h-10 w-32" />
      </div>
      <div className="mt-6 space-y-3">
        {[0, 1, 2].map(row => <div key={row} className="surface space-y-3 p-5">
          <Placeholder className="h-4 w-28" />
          <Placeholder className="h-3 w-48 max-w-full" />
        </div>)}
      </div>
    </main>
  </AppPageLoading>;
}

export function AccountPageLoading() {
  return <AppPageLoading label="Loading account…">
    <main aria-hidden="true" className="mx-auto max-w-xl px-5 py-12">
      <Placeholder className="h-4 w-28" />
      <Placeholder className="mt-6 h-9 w-44" />
      <Placeholder className="mt-3 h-4 w-56 max-w-full" />
      <div className="surface mt-6 space-y-4 p-5">
        <Placeholder className="h-5 w-36" />
        <Placeholder className="h-12 w-full" />
        <Placeholder className="h-12 w-full" />
      </div>
    </main>
  </AppPageLoading>;
}

export function ReportPlaceholder() {
  return <div aria-hidden="true" className="mt-6 grid gap-4">
    <div className="surface grid grid-cols-2 gap-4 p-5 sm:grid-cols-4 sm:p-7">
      {[0, 1, 2, 3].map(score => <div key={score} className="space-y-2">
        <Placeholder className="h-3 w-20 max-w-full" />
        <Placeholder accent className="h-7 w-12" />
      </div>)}
    </div>
    <div className="surface space-y-3 p-5 sm:p-7">
      <Placeholder className="h-5 w-36" />
      <Placeholder className="h-3 w-full" />
      <Placeholder className="h-3 w-3/4" />
    </div>
  </div>;
}

export function ReportPageLoading() {
  return <AppPageLoading label="Loading feedback…">
    <main aria-hidden="true" className="mx-auto max-w-5xl px-5 pb-12 sm:px-8">
      <Placeholder className="mt-9 h-9 w-72 max-w-full sm:mt-12 sm:h-10" />
      <ReportPlaceholder />
    </main>
  </AppPageLoading>;
}

export function SignInPageLoading() {
  return <main className="grid min-h-svh lg:grid-cols-[minmax(360px,0.95fr)_minmax(0,1.05fr)]">
    <div className="flex min-w-0 flex-col">
      <header className="flex min-h-20 items-center px-6 sm:px-10 lg:px-12"><BrandLink /></header>
      <p role="status" className="sr-only">Loading sign-in…</p>
      <div aria-hidden="true" className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center gap-5 px-6 pb-14 pt-6 sm:px-10">
        <Placeholder className="h-10 w-40" />
        <Placeholder className="mt-2 h-11 w-full" />
        <FormField />
        <FormField />
        <Placeholder accent className="h-11 w-full" />
      </div>
    </div>
    <div aria-hidden="true" className="auth-story m-3 hidden rounded-[28px] lg:block" />
  </main>;
}

export function ResetPasswordPageLoading() {
  return <main className="mx-auto max-w-xl px-6 py-10">
    <BrandLink />
    <p role="status" className="sr-only">Loading password reset…</p>
    <div aria-hidden="true" className="mt-10 space-y-5">
      <Placeholder className="h-9 w-60 max-w-full" />
      <FormField />
      <FormField />
      <Placeholder accent className="h-11 w-full" />
    </div>
  </main>;
}

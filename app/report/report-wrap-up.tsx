"use client";

import { LoadingBar } from "../components/loading";

export default function ReportWrapUp({ ready, onViewReport }: { ready: boolean; onViewReport: () => void }) {
  return (
    <main className="mx-auto max-w-5xl px-5 pb-12 sm:px-8">
      <section className="surface mx-auto mt-10 max-w-xl px-5 py-10 text-center sm:mt-16 sm:px-9 sm:py-14"
        aria-labelledby="wrap-up-title">
        <span aria-hidden="true" className="mx-auto mb-5 flex size-12 items-center justify-center rounded-full bg-indigo-500/15 text-2xl text-indigo-800">✓</span>
        <h1 id="wrap-up-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">Great work, interview complete.</h1>
        {ready ? (
          <>
            <p role="status" className="mt-3 text-muted">Your feedback is ready.</p>
            <button type="button" onClick={onViewReport} className="action mt-6">View my report</button>
          </>
        ) : (
          <>
            <p role="status" className="mt-3 text-muted">We’re preparing your feedback.</p>
            <LoadingBar className="mx-auto mt-6 w-44 max-w-full" />
          </>
        )}
      </section>
    </main>
  );
}

import Link from "next/link";
import BrandLink from "./components/brand-link";
import { FREE_DURATION } from "@/lib/interview-plans";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-5 sm:px-10">
      <header className="flex min-h-[4.5rem] flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line py-3">
        <BrandLink />
        <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-4">
          <Link href="/sign-in" className="rounded-lg px-2 py-2 text-sm font-semibold text-muted hover:bg-panel hover:text-indigo-800">Sign in</Link>
          <Link href="/interview" className="rounded-lg bg-indigo-100 px-3 py-2 text-sm font-semibold text-indigo-900 hover:bg-indigo-200">Start practice</Link>
        </nav>
      </header>
      <div className="grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <section className="landing-intro">
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-6xl">Practice talking through what you built.</h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
            Start with a free {FREE_DURATION / 60}-minute developer interview with questions about your projects and feedback grounded in your answers.
          </p>
          <Link className="action mt-7" href="/interview">Start a practice interview</Link>
        </section>
        <section className="landing-example surface p-5 sm:p-7" aria-labelledby="example">
          <h2 id="example" className="text-sm font-semibold text-indigo-700">Example interview</h2>
          <p className="mt-4 text-xl font-semibold">How did you keep your Kanban board in sync across tabs?</p>
          <blockquote className="mt-4 border-l-2 border-indigo-400 pl-4 text-muted">
            “I used Socket.IO to broadcast updates after each change.”
          </blockquote>
          <p className="mt-5 border-t border-line pt-4 text-sm leading-relaxed text-muted">
            <span className="font-semibold text-foreground">Feedback</span><br />
            Explain what happens when the connection drops and how the board catches up.
          </p>
        </section>
      </div>
      <p className="border-t border-line py-5 text-sm text-muted">Your resume PDF is discarded after processing.</p>
    </main>
  );
}

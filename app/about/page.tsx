import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <header className="mb-6 flex items-end justify-between">
          <h1 className="text-3xl font-bold">About</h1>
          <Link
            href="/"
            className="rounded-lg bg-slate-900 px-3 py-2 text-sm ring-1 ring-slate-800 hover:bg-slate-800"
          >
            ← Back
          </Link>
        </header>

        <div className="rounded-2xl bg-slate-900/50 p-6 ring-1 ring-slate-800">
          <p className="text-slate-300 leading-relaxed">
            I built this project to combine my Computer Science + Finance background into a practical tool:
            a simple way to calculate cashflow, debt ratios, and an explainable “health score,” then optionally
            get a short AI coaching summary.
          </p>

          <div className="mt-5 space-y-2 text-slate-300">
            <p><span className="text-slate-200 font-medium">Creator:</span> Ali</p>
            <p><span className="text-slate-200 font-medium">Stack:</span> Next.js (App Router), Tailwind, OpenAI API</p>
            <p>
              Want to send feedback or feature ideas?{" "}
              <Link className="text-indigo-300 hover:text-indigo-200 underline" href="/contact">
                Go to Contact →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
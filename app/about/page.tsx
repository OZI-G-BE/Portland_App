import Link from 'next/link';

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-16 text-slate-900 dark:text-slate-100">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">About Portland</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Bathroom solutions made easier to choose.</h1>
      <div className="mt-8 grid gap-8 text-base leading-8 text-slate-600 dark:text-slate-300 md:grid-cols-[1.4fr_1fr]">
        <div>
          <p>Portland helps homeowners, tradespeople, and businesses find dependable bathroom products without the guesswork.</p>
          <p className="mt-5">Our catalog brings practical product information, current availability, and straightforward ordering together in one place. We are part of Satkay Group and serve customers in Nigeria.</p>
        </div>
        <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">Need help choosing?</h2>
          <p className="mt-2 text-sm leading-6">Tell us what you are working on and our team can help you find the right fit.</p>
          <Link href="/contact" className="mt-5 inline-block font-semibold text-cyan-700 underline underline-offset-4 dark:text-cyan-300">Contact Portland</Link>
        </aside>
      </div>
    </main>
  );
}
export default function ContactPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-16 text-slate-900 dark:text-slate-100">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">Contact Portland</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Let&apos;s talk about your project.</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">For product questions, availability, trade enquiries, or order support, reach the Portland team directly.</p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <a href="mailto:dt@satkaygroup.com" className="rounded-2xl border border-slate-200 p-6 transition hover:border-cyan-600 dark:border-zinc-700">
          <h2 className="font-semibold">Email</h2>
          <p className="mt-2 text-cyan-700 dark:text-cyan-300">dt@satkaygroup.com</p>
        </a>
        <a href="tel:+2348106264946" className="rounded-2xl border border-slate-200 p-6 transition hover:border-cyan-600 dark:border-zinc-700">
          <h2 className="font-semibold">Phone</h2>
          <p className="mt-2 text-cyan-700 dark:text-cyan-300">+234 810 626 4946</p>
        </a>
      </div>
    </main>
  );
}
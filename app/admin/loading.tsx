export default function AdminLoading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8" aria-busy="true" aria-label="Loading admin dashboard">
      <div className="h-8 w-56 animate-pulse rounded-md bg-slate-200 dark:bg-zinc-800" />
      <div className="mt-3 h-4 w-80 animate-pulse rounded-md bg-slate-200 dark:bg-zinc-800" />
      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-zinc-800" />)}
      </section>
      <div className="mt-8 h-96 animate-pulse rounded-2xl bg-slate-200 dark:bg-zinc-800" />
    </main>
  );
}

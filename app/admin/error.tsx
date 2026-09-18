"use client";

import { useEffect } from "react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center text-slate-900 dark:text-slate-100">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-600 dark:text-red-400">Dashboard unavailable</p>
      <h1 className="mt-3 text-3xl font-bold">We could not load admin operations.</h1>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">The data may be temporarily unavailable. Try again before taking an operational action.</p>
      <button type="button" onClick={() => reset()} className="mt-6 rounded-md bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700">Try again</button>
    </main>
  );
}

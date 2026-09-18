'use client';

export default function OrdersError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="mx-auto max-w-2xl px-4 py-20 text-center"><h1 className="text-3xl font-bold">Orders are temporarily unavailable</h1><p className="mt-3 text-slate-600 dark:text-slate-300">Please try again in a moment.</p><button type="button" onClick={() => reset()} className="mt-6 rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white">Try again</button></main>;
}
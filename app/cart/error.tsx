'use client';

export default function CartError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="mx-auto max-w-2xl px-4 py-20 text-center"><h1 className="text-3xl font-bold">We could not load your cart</h1><p className="mt-3 text-slate-600 dark:text-slate-300">Your saved cart is still protected. Try again.</p><button type="button" onClick={() => reset()} className="mt-6 rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white">Try again</button></main>;
}
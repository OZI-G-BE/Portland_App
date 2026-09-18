import Link from 'next/link';

export default function ProductNotFound() {
  return <main className="mx-auto max-w-2xl px-4 py-20 text-center"><h1 className="text-3xl font-bold">Product not found</h1><p className="mt-3 text-slate-600 dark:text-slate-300">That product or collection is no longer available.</p><Link href="/" className="mt-6 inline-block rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white">Continue shopping</Link></main>;
}
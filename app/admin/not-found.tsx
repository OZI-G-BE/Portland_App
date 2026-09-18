import Link from 'next/link';

export default function AdminNotFound() {
  return <main className="mx-auto max-w-2xl px-4 py-20 text-center"><h1 className="text-3xl font-bold">Admin page not found</h1><Link href="/admin" className="mt-6 inline-block rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white">Back to dashboard</Link></main>;
}
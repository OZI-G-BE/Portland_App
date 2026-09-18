'use client';

import { useRouter } from 'next/navigation';

interface BackButtonProps {
  fallbackUrl?: string;
}

export default function BackButton({ fallbackUrl = '/products' }: BackButtonProps) {
  const router = useRouter();

  // Handler for back navigation via browser history
  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackUrl);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-300 hover:text-slate-100 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 rounded-lg shadow-sm transition-all duration-200 group mb-6"
    >
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 transition-transform group-hover:-translate-x-1">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
      </svg>
      <span>Back to Catalog</span>
    </button>
  );
}

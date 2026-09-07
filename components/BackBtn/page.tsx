'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface BackButtonProps {
  fallbackUrl?: string;
}

export default function BackButton({ fallbackUrl = '/products' }: BackButtonProps) {
  const router = useRouter();
  const [hasHistory, setHasHistory] = useState(false);

  useEffect(() => {
    // Check if the user has a previous page in this tab session
    if (typeof window !== 'undefined' && window.history.length > 1) {
      setHasHistory(true);
    }
  }, []);

  // Handler for back navigation via browser history
  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    router.back();
  };

  // If there is browser history, use router.back(). Otherwise, use standard <Link>
  if (hasHistory) {
    return (
      <button
        onClick={handleBack}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-300 hover:text-slate-100 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 rounded-lg shadow-sm transition-all duration-200 group mb-6 cursor-pointer"
      >
        <svg xmlns="http://w3.org" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 transition-transform group-hover:-translate-x-1">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        <span>Go Back</span>
      </button>
    );
  }

  // Pure fallback using Next.js Link
  return (
    <Link
      href={fallbackUrl}
      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-300 hover:text-slate-100 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 rounded-lg shadow-sm transition-all duration-200 group mb-6"
    >
      <svg xmlns="http://w3.org" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 transition-transform group-hover:-translate-x-1">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
      </svg>
      <span>Back to Catalog</span>
    </Link>
  );
}

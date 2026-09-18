"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState } from "react";
import type { SubmitEventHandler } from "react";

export default function AddressOnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/onboarding/address", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, address }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save your address.");
      }

      router.push(`/login?verified=pending&email=${encodeURIComponent(data.email)}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save your address.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-gray-100 px-4 py-12 dark:bg-zinc-900">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
        <p className="text-sm font-medium uppercase tracking-[0.25em] text-cyan-700 dark:text-cyan-300">Onboarding</p>
        <h1 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">Where should we deliver?</h1>
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">Add your home address to finish setting up your account.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="address" className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">Home address</label>
            <textarea id="address" value={address} onChange={(event) => setAddress(event.target.value)} className="min-h-32 w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-900 shadow-sm outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-200 dark:border-zinc-600 dark:bg-zinc-900 dark:text-white" placeholder="Your delivery address" required />
          </div>

          {error ? <p role="alert" aria-live="assertive" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">{error}</p> : null}

          <button type="submit" disabled={loading || !token} className="w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-70">
            {loading ? "Saving address..." : "Continue to email verification"}
          </button>
        </form>
      </div>
    </main>
  );
}
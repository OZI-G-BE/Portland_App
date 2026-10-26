'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { submitOrderRequest, type RequestOrderActionState } from '@/app/orders/actions';

const initialState: RequestOrderActionState = { success: false, message: '' };

export function RequestOrderForm({
  defaultName,
  email,
  defaultPhone,
  defaultAddress,
}: {
  defaultName: string;
  email: string;
  defaultPhone: string;
  defaultAddress: string;
}) {
  const [state, formAction, isPending] = useActionState(submitOrderRequest, initialState);

  if (state.success) {
    return (
      <div className="mt-5 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
        <h3 className="font-bold">Request submitted</h3>
        <p className="mt-2 text-sm">{state.message}</p>
        {state.reference ? <p className="mt-2 break-all text-sm font-semibold">Reference: {state.reference}</p> : null}
        <Link href="/orders" className="mt-4 inline-block font-semibold underline underline-offset-4">
          View your requests
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-5 space-y-4">
      <label className="block text-sm font-semibold">
        Name
        <input
          name="name"
          required
          minLength={2}
          maxLength={100}
          defaultValue={defaultName}
          autoComplete="name"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal dark:border-zinc-600 dark:bg-zinc-950"
        />
      </label>
      <div>
        <span className="block text-sm font-semibold">Email</span>
        <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-800">
          {email}
        </p>
      </div>
      <label className="block text-sm font-semibold">
        Phone (optional)
        <input
          name="phone"
          type="tel"
          maxLength={32}
          defaultValue={defaultPhone}
          autoComplete="tel"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal dark:border-zinc-600 dark:bg-zinc-950"
        />
      </label>
      <label className="block text-sm font-semibold">
        Delivery address
        <textarea
          name="address"
          required
          minLength={5}
          maxLength={500}
          rows={3}
          defaultValue={defaultAddress}
          autoComplete="street-address"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal dark:border-zinc-600 dark:bg-zinc-950"
        />
      </label>

      {state.message ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">{state.message}</p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? 'Submitting request...' : 'Submit order request'}
      </button>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Submitting this form does not charge you or reserve stock.
      </p>
    </form>
  );
}

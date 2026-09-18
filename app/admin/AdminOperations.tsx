"use client";

import { useActionState } from "react";
import {
  cancelOrder,
  lookupCustomer,
  refundOrder,
  resendCustomerVerification,
  type AdminOperationState,
} from "./actions";

const initialState: AdminOperationState = { success: false, message: "" };

function ActionMessage({ state }: { state: AdminOperationState }) {
  return state.message ? (
    <p aria-live="polite" className={state.success ? "text-sm text-emerald-600 dark:text-emerald-400" : "text-sm text-red-600 dark:text-red-400"}>
      {state.message}
    </p>
  ) : null;
}

export function AdminOperations() {
  const [cancelState, cancelAction, cancelPending] = useActionState(cancelOrder, initialState);
  const [refundState, refundAction, refundPending] = useActionState(refundOrder, initialState);
  const [lookupState, lookupAction, lookupPending] = useActionState(lookupCustomer, initialState);
  const [resendState, resendAction, resendPending] = useActionState(resendCustomerVerification, initialState);

  return (
    <section className="mt-8 grid gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-xl font-bold">Order actions</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Cancellation restores the reserved stock. Refunds are submitted to Paystack.</p>
        <div className="mt-4 space-y-5">
          <form action={cancelAction} onSubmit={(event) => { if (!window.confirm("Cancel this order and restore its stock?")) event.preventDefault(); }} className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="cancel-order-id">Cancel order</label>
            <div className="flex gap-2">
              <input id="cancel-order-id" name="orderId" type="number" min="1" required placeholder="Order ID" className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800" />
              <button disabled={cancelPending} className="rounded-md bg-amber-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{cancelPending ? "Working..." : "Cancel"}</button>
            </div>
            <ActionMessage state={cancelState} />
          </form>
          <form action={refundAction} onSubmit={(event) => { if (!window.confirm("Request a full refund for this order?")) event.preventDefault(); }} className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="refund-order-id">Request full refund</label>
            <div className="flex gap-2">
              <input id="refund-order-id" name="orderId" type="number" min="1" required placeholder="Order ID" className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800" />
              <button disabled={refundPending} className="rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{refundPending ? "Working..." : "Refund"}</button>
            </div>
            <ActionMessage state={refundState} />
          </form>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-xl font-bold">Customer lookup</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Search by name, email, or phone.</p>
        <form action={lookupAction} className="mt-4 flex gap-2">
          <input name="query" required minLength={2} placeholder="Customer search" className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800" />
          <button disabled={lookupPending} className="rounded-md bg-cyan-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{lookupPending ? "Searching..." : "Search"}</button>
        </form>
        <div className="mt-4"><ActionMessage state={lookupState} /></div>
        {lookupState.customer ? (
          <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm dark:bg-zinc-800">
            <p className="font-semibold">{lookupState.customer.name}</p>
            <p>{lookupState.customer.email}</p>
            <p>{lookupState.customer.phone || "No phone recorded"}</p>
            <p className="mt-2 text-slate-500 dark:text-slate-400">{lookupState.customer.orderCount} order(s) · {lookupState.customer.verified ? "Verified" : "Needs verification"}</p>
            {!lookupState.customer.verified ? (
              <form action={resendAction} className="mt-3">
                <input type="hidden" name="email" value={lookupState.customer.email} />
                <button disabled={resendPending} className="rounded-md border border-cyan-600 px-3 py-2 text-sm font-semibold text-cyan-700 dark:text-cyan-300 disabled:opacity-60">{resendPending ? "Sending..." : "Resend verification"}</button>
              </form>
            ) : null}
            <div className="mt-2"><ActionMessage state={resendState} /></div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

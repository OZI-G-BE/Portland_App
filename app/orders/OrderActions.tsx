"use client";

import { useActionState } from "react";
import { cancelCustomerOrder, requestOrderSupport, type OrderCustomerActionState } from "./actions";

const initialState: OrderCustomerActionState = { success: false, message: "" };

export function OrderActions({ orderId, status }: { orderId: number; status: string }) {
  const [cancelState, cancelAction, cancelPending] = useActionState(cancelCustomerOrder, initialState);
  const [supportState, supportAction, supportPending] = useActionState(requestOrderSupport, initialState);
  const isRequest = status.toUpperCase() === "REQUESTED";
  const canCancel = isRequest || ["PAID", "PROCESSING"].includes(status.toUpperCase());
  const canContactSupport = !["CANCELLED", "REFUNDED", "CHARGEBACK"].includes(status.toUpperCase());

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <h2 className="text-lg font-bold">Order help</h2>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        {isRequest
          ? "You can cancel this request at any time before our team responds."
          : "Cancellation is available before dispatch. For shipped or completed orders, contact support instead."}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {!isRequest ? (
          <a href={`/api/orders/${orderId}/invoice`} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-400 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-zinc-800">
            Print invoice
          </a>
        ) : null}
        {canCancel ? (
          <form action={cancelAction} onSubmit={(event) => { if (!window.confirm(isRequest ? "Cancel this order request?" : "Cancel this order and release its stock?")) event.preventDefault(); }}>
            <input type="hidden" name="orderId" value={orderId} />
            <button disabled={cancelPending} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
              {cancelPending ? "Cancelling..." : "Cancel order"}
            </button>
          </form>
        ) : null}
      </div>
      {cancelState.message ? <p aria-live="polite" className={`mt-3 text-sm ${cancelState.success ? "text-emerald-600" : "text-red-600"}`}>{cancelState.message}</p> : null}
      {canContactSupport ? (
        <form action={supportAction} className="mt-5 space-y-2 border-t border-slate-200 pt-4 dark:border-zinc-700">
          <label htmlFor={`support-reason-${orderId}`} className="block text-sm font-semibold">Request support</label>
          <textarea id={`support-reason-${orderId}`} name="reason" required minLength={10} maxLength={1000} rows={3} placeholder="Tell us how we can help" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800" />
          <input type="hidden" name="orderId" value={orderId} />
          <button disabled={supportPending} className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{supportPending ? "Sending..." : "Contact support"}</button>
          {supportState.message ? <p aria-live="polite" className={`text-sm ${supportState.success ? "text-emerald-600" : "text-red-600"}`}>{supportState.message}</p> : null}
        </form>
      ) : null}
    </section>
  );
}

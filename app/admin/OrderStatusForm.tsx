"use client";

import { useActionState } from "react";
import { updateOrderStatus, type OrderStatusActionState } from "./actions";

type OrderStatusFormProps = {
  orderId: number;
  currentStatus: string;
};

const initialState: OrderStatusActionState = {
  success: false,
  message: "",
};

export function OrderStatusForm({ orderId, currentStatus }: OrderStatusFormProps) {
  const [state, formAction, isPending] = useActionState(
    async (previousState: OrderStatusActionState | null, formData: FormData) => {
      return updateOrderStatus(previousState, formData);
    },
    initialState,
  );

  return (
    <div className="space-y-2">
      <form action={formAction} className="flex items-center gap-2">
        <input type="hidden" name="orderId" value={orderId} />
        <select
          aria-label={`Order ${orderId} status`}
          name="status"
          defaultValue={currentStatus}
          disabled={isPending}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-zinc-600 dark:bg-zinc-800"
        >
          <option value="REQUESTED">Request received</option>
          <option value="PAID">Paid</option>
          <option value="PROCESSING">Processing</option>
          <option value="SHIPPED">Shipped</option>
          <option value="COMPLETED">Completed</option>
          {currentStatus === "CANCELLED" ? <option value="CANCELLED">Cancelled</option> : null}
          {currentStatus === "REFUNDED" ? <option value="REFUNDED">Refunded</option> : null}
          {currentStatus === "CHARGEBACK" ? <option value="CHARGEBACK">Chargeback</option> : null}
        </select>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-cyan-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? "Saving..." : "Save"}
        </button>
      </form>

      {state?.message ? (
        <p
          aria-live="polite"
          className={state.success ? "text-xs text-emerald-600 dark:text-emerald-400" : "text-xs text-red-600 dark:text-red-400"}
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

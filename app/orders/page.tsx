import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const statusLabels: Record<string, string> = {
  PAID: "Payment confirmed",
  PROCESSING: "Being prepared",
  SHIPPED: "Shipped",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  CHARGEBACK: "Payment disputed",
};

export default async function OrdersPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  // Customer ownership is derived from the signed session email; the page
  // never accepts an order/customer identifier from the URL.
  const customer = await prisma.customer.findUnique({
    where: { email: session.email },
    include: {
      orders: {
        include: { items: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const formatAmount = (amount: number, currency: string) =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(date);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 text-slate-900 dark:text-slate-100">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">
          Account
        </p>
        <h1 className="mt-2 text-3xl font-bold">Track your orders</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Follow payment, preparation, shipping, and completion updates.
        </p>
      </div>

      {!customer || customer.orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-lg font-medium">You have no orders yet.</p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Completed purchases will appear here.</p>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {customer.orders.map((order) => {
            const status = order.status.toUpperCase();
            const isCancelled = status === "CANCELLED" || status === "REFUNDED" || status === "CHARGEBACK";
            return (
              <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order {order.reference.slice(-12)}</p>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Placed {formatDate(order.createdAt)}</p>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Deliver to {order.deliveryAddress}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${isCancelled ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300" : "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300"}`}>
                    {statusLabels[status] || order.status}
                  </span>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-zinc-800">
                  <div className="space-y-2 text-sm">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-4">
                        <span>{item.name} <span className="text-slate-500">x{item.quantity}</span></span>
                        <span>{formatAmount(item.unitPrice * item.quantity, order.currency)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex justify-between border-t border-slate-100 pt-3 font-bold dark:border-zinc-800">
                    <span>Total</span>
                    <span>{formatAmount(order.amount, order.currency)}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

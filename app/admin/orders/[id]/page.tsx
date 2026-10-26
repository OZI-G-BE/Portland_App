import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OrderStatusForm } from "../../OrderStatusForm";

const statusLabels: Record<string, string> = {
  REQUESTED: "Request received",
  PAID: "Paid",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  CHARGEBACK: "Chargeback",
};

function formatAmount(amount: number, currency: string) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const orderId = Number(id);

  if (!Number.isInteger(orderId) || orderId < 1) {
    notFound();
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true, items: true },
  });

  if (!order) {
    notFound();
  }

  const auditLogs = await prisma.auditLog.findMany({
    where: { entityType: "Order", entityId: String(order.id) },
    orderBy: { createdAt: "desc" },
  });
  const status = order.status.toUpperCase();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 text-slate-900 dark:text-slate-100">
      <Link href="/admin" className="text-sm font-semibold text-cyan-700 hover:underline dark:text-cyan-300">
        Back to dashboard
      </Link>

      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">Order detail</p>
          <h1 className="mt-2 text-3xl font-bold">{order.reference}</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Placed {formatDate(order.createdAt)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Update status</p>
          <OrderStatusForm orderId={order.id} currentStatus={order.status} />
        </div>
      </div>

      <section className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">Customer</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-slate-500">Name</dt><dd className="font-medium">{order.customer.name}</dd></div>
            <div><dt className="text-slate-500">Email</dt><dd className="font-medium">{order.customer.email}</dd></div>
            <div><dt className="text-slate-500">Phone</dt><dd className="font-medium">{order.customer.phone || "Not provided"}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">Delivery</h2>
          <p className="mt-4 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{order.deliveryAddress || "Address not provided"}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">{status === "REQUESTED" ? "Request summary" : "Payment"}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-slate-500">Reference</dt><dd className="break-all font-medium">{order.reference}</dd></div>
            <div><dt className="text-slate-500">Status</dt><dd className="font-medium">{statusLabels[status] || order.status}</dd></div>
            <div><dt className="text-slate-500">{status === "REQUESTED" ? "Estimated total" : "Total"}</dt><dd className="font-bold">{formatAmount(order.amount, order.currency)}</dd></div>
          </dl>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-lg font-bold">Item lines</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-140 text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-zinc-700">
              <tr><th className="py-3">Item</th><th className="py-3">Product</th><th className="py-3">Quantity</th><th className="py-3 text-right">Unit price</th><th className="py-3 text-right">Line total</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 font-medium">{item.name}</td>
                  <td className="py-3 text-slate-500">{item.productModel} #{item.productId}</td>
                  <td className="py-3">{item.quantity}</td>
                  <td className="py-3 text-right">{formatAmount(item.unitPrice, order.currency)}</td>
                  <td className="py-3 text-right font-medium">{formatAmount(item.unitPrice * item.quantity, order.currency)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-200 dark:border-zinc-700"><tr><td colSpan={4} className="py-3 text-right font-bold">Order total</td><td className="py-3 text-right font-bold">{formatAmount(order.amount, order.currency)}</td></tr></tfoot>
          </table>
          {order.items.length === 0 ? <p className="py-4 text-sm text-slate-500">No item lines were recorded.</p> : null}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-lg font-bold">Timeline and audit history</h2>
        <ol className="mt-4 space-y-4 border-l border-slate-200 pl-5 dark:border-zinc-700">
          <li><p className="text-sm font-semibold">Order created</p><p className="text-xs text-slate-500">{formatDate(order.createdAt)}</p></li>
          {auditLogs.map((log) => (
            <li key={log.id}>
              <p className="text-sm font-semibold">{log.action.replaceAll("_", " ")}</p>
              <p className="text-xs text-slate-500">{formatDate(log.createdAt)} · {log.actorEmail || "system"}</p>
              {log.metadata ? <pre className="mt-2 overflow-x-auto rounded-md bg-slate-50 p-2 text-xs text-slate-600 dark:bg-zinc-800 dark:text-slate-300">{JSON.stringify(log.metadata, null, 2)}</pre> : null}
            </li>
          ))}
          <li><p className="text-sm font-semibold">Last record update</p><p className="text-xs text-slate-500">{formatDate(order.updatedAt)}</p></li>
        </ol>
      </section>
    </main>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OrderActions } from '@/app/orders/OrderActions';

const statusLabels: Record<string, string> = {
  REQUESTED: 'Request received',
  PAID: 'Payment confirmed',
  PROCESSING: 'Being prepared',
  SHIPPED: 'Shipped',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
  CHARGEBACK: 'Payment disputed',
};

function formatAmount(amount: number, currency: string) {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency }).format(amount);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export default async function CustomerOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireUser();
  const { id } = await params;
  const orderId = Number(id);

  if (!Number.isInteger(orderId) || orderId < 1) {
    notFound();
  }

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      customer: {
        email: session.email,
      },
    },
    include: {
      customer: true,
      items: true,
    },
  });

  if (!order) {
    notFound();
  }

  const auditLogs = await prisma.auditLog.findMany({
    where: { entityType: 'Order', entityId: String(order.id) },
    orderBy: { createdAt: 'asc' },
  });

  const timeline = [
    {
      label: 'Order placed',
      detail: formatDate(order.createdAt),
    },
    ...auditLogs.map((log) => ({
      label: log.action.replace(/_/g, ' '),
      detail: `${formatDate(log.createdAt)} · ${log.actorEmail || 'system'}`,
    })),
    {
      label: 'Current status',
      detail: statusLabels[order.status.toUpperCase()] || order.status,
    },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 text-slate-900 dark:text-slate-100">
      <Link href="/orders" className="text-sm font-semibold text-cyan-700 hover:underline dark:text-cyan-300">Back to orders</Link>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">Order</p>
            <h1 className="mt-2 text-3xl font-bold">{order.reference}</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Placed {formatDate(order.createdAt)}</p>
          </div>
          <span className="rounded-full bg-cyan-100 px-3 py-1 text-sm font-semibold text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300">
            {statusLabels[order.status.toUpperCase()] || order.status}
          </span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">Delivery address</h2>
          <p className="mt-4 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{order.deliveryAddress || 'Address not available.'}</p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">Customer</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-slate-500">Name</dt><dd className="font-medium">{order.customer.name}</dd></div>
            <div><dt className="text-slate-500">Email</dt><dd className="font-medium">{order.customer.email}</dd></div>
            <div><dt className="text-slate-500">Phone</dt><dd className="font-medium">{order.customer.phone || 'Not provided'}</dd></div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">{order.status.toUpperCase() === 'REQUESTED' ? 'Request summary' : 'Payment'}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="text-slate-500">Reference</dt><dd className="break-all font-medium">{order.reference}</dd></div>
            <div><dt className="text-slate-500">Status</dt><dd className="font-medium">{statusLabels[order.status.toUpperCase()] || order.status}</dd></div>
            <div><dt className="text-slate-500">{order.status.toUpperCase() === 'REQUESTED' ? 'Estimated total' : 'Total'}</dt><dd className="font-bold">{formatAmount(order.amount, order.currency)}</dd></div>
          </dl>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-lg font-bold">Order items</h2>
        <div className="mt-4 space-y-2 text-sm">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-b-0 dark:border-zinc-800">
              <span>{item.name} <span className="text-slate-500">x{item.quantity}</span></span>
              <span>{formatAmount(item.unitPrice * item.quantity, order.currency)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-slate-200 pt-3 text-base font-bold dark:border-zinc-700">
          <span>Total</span>
          <span>{formatAmount(order.amount, order.currency)}</span>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-lg font-bold">Status timeline</h2>
        <ol className="mt-4 space-y-4 border-l border-slate-200 pl-5 dark:border-zinc-700">
          {timeline.map((entry) => (
            <li key={`${entry.label}-${entry.detail}`}>
              <p className="text-sm font-semibold">{entry.label}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{entry.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <OrderActions orderId={order.id} status={order.status} />
    </main>
  );
}

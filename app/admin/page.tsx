import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adjustProductStock } from "./actions";
import { OrderStatusForm } from "./OrderStatusForm";
import { activeStatuses, revenueStatuses } from "./statuses";
import { AdminOperations } from "./AdminOperations";

const ORDER_PAGE_SIZE = 12;

function formatAmount(amount: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(amount ?? 0);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function buildOrderWhere(params: Record<string, string | undefined>) {
  const q = params.q?.trim();
  const status = params.status?.trim().toUpperCase();
  const from = params.from ? new Date(params.from) : null;
  const to = params.to ? new Date(params.to) : null;

  const filters: Record<string, unknown>[] = [];

  if (q) {
    filters.push({
      OR: [
        { reference: { contains: q, mode: "insensitive" } },
        { deliveryAddress: { contains: q, mode: "insensitive" } },
        { customer: { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } },
      ],
    });
  }

  if (status && status !== "ALL") {
    filters.push({ status: { equals: status } });
  }

  if (from && Number.isFinite(from.getTime())) {
    filters.push({ createdAt: { gte: from } });
  }

  if (to && Number.isFinite(to.getTime())) {
    filters.push({ createdAt: { lte: to } });
  }

  return filters.length ? { AND: filters } : {};
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const session = await requireAdmin();
  const params = await searchParams;
  const currentPage = Math.max(1, Number(params.page ?? "1") || 1);
  const where = buildOrderWhere(params);

  const [userCount, customerCount, productCount, lowStockProducts, totalOrders, orders, activeOrders, revenue, recentAdjustments] =
    await Promise.all([
      prisma.user.count(),
      prisma.customer.count(),
      prisma.product.count(),
      prisma.product.findMany({
        where: { current_stock: { lte: 5 } },
        include: { manufacturer: true, category: true },
        orderBy: { current_stock: "asc" },
        take: 8,
      }),
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: { customer: true, items: true },
        orderBy: { createdAt: "desc" },
        skip: (currentPage - 1) * ORDER_PAGE_SIZE,
        take: ORDER_PAGE_SIZE,
      }),
      prisma.order.count({ where: { status: { in: [...activeStatuses] } } }),
      prisma.order.aggregate({
        where: { status: { in: [...revenueStatuses] } },
        _sum: { amount: true },
      }),
      prisma.inventoryAdjustment.findMany({
        include: { product: true },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

  const totalPages = Math.max(1, Math.ceil(totalOrders / ORDER_PAGE_SIZE));
  const refreshedAt = new Date();
  const currentRangeStart = totalOrders === 0 ? 0 : (currentPage - 1) * ORDER_PAGE_SIZE + 1;
  const currentRangeEnd = Math.min(currentPage * ORDER_PAGE_SIZE, totalOrders);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 text-slate-900 dark:text-slate-100">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">Operations</p>
          <h1 className="mt-2 text-3xl font-bold">Admin dashboard</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Welcome back, {session.name}. Monitor orders, customers, and inventory.</p>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">{session.email}</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400" role="status">
        <span>Data refreshed {formatDate(refreshedAt)}</span>
        <span>Refresh the page before acting on a long-open dashboard.</span>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Total users", userCount.toString()],
          ["Customers", customerCount.toString()],
          ["Products", productCount.toString()],
          ["Active orders", activeOrders.toString()],
          ["Recorded sales", formatAmount(revenue._sum.amount ?? 0)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
            <p className="mt-3 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </section>

      <section className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <div className="border-b border-slate-200 p-5 dark:border-zinc-700">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-xl font-bold">Order activity</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Recent customer requests, purchases, and fulfilment status.</p>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{totalOrders} total orders</div>
            </div>
            <form method="get" className="mt-4 grid gap-3 md:grid-cols-5">
              <input name="q" defaultValue={params.q || ""} placeholder="Search order, customer, address" className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800" />
              <select name="status" defaultValue={params.status || "ALL"} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800">
                <option value="ALL">All statuses</option>
                <option value="REQUESTED">Request received</option>
                <option value="PAID">Paid</option>
                <option value="PROCESSING">Processing</option>
                <option value="SHIPPED">Shipped</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="REFUNDED">Refunded</option>
                <option value="CHARGEBACK">Chargeback</option>
              </select>
              <input name="from" type="date" defaultValue={params.from || ""} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800" />
              <input name="to" type="date" defaultValue={params.to || ""} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800" />
              <button type="submit" className="rounded-md bg-cyan-600 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-700">Apply filters</button>
            </form>
          </div>

          <div className="overflow-x-auto">
            {orders.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No orders match the current filters. Try widening the search or date range.
              </div>
            ) : (
              <>
                <table className="w-full min-w-180 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-zinc-800 dark:text-slate-400">
                    <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Delivery address</th><th className="px-5 py-3">Amount / estimate</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="px-5 py-4 font-medium"><Link href={`/admin/orders/${order.id}`} className="text-cyan-700 hover:underline dark:text-cyan-300">{order.reference.slice(-12)}</Link></td>
                        <td className="px-5 py-4"><span className="block">{order.customer.name}</span><span className="text-xs text-slate-500">{order.customer.email}</span></td>
                        <td className="max-w-64 px-5 py-4 text-slate-600 dark:text-slate-300">{order.deliveryAddress || order.customer.address.join(" | ") || "Address not provided"}</td>
                        <td className="px-5 py-4">{formatAmount(order.amount)}</td>
                        <td className="px-5 py-4 text-slate-500">{formatDate(order.createdAt)}</td>
                        <td className="px-5 py-4"><OrderStatusForm orderId={order.id} currentStatus={order.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm text-slate-500 dark:border-zinc-700 dark:text-slate-400">
                  <span>Showing {currentRangeStart}–{currentRangeEnd} of {totalOrders}</span>
                  <div className="flex items-center gap-2">
                    {currentPage > 1 ? <Link href={`/admin?page=${currentPage - 1}${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}${params.status ? `&status=${encodeURIComponent(params.status)}` : ""}${params.from ? `&from=${encodeURIComponent(params.from)}` : ""}${params.to ? `&to=${encodeURIComponent(params.to)}` : ""}`} className="rounded-md border border-slate-300 px-2 py-1 dark:border-zinc-600">Previous</Link> : <span className="rounded-md border border-slate-200 px-2 py-1 text-slate-400 dark:border-zinc-700 dark:text-slate-500">Previous</span>}
                    <span>{currentPage} / {totalPages}</span>
                    {currentPage < totalPages ? <Link href={`/admin?page=${currentPage + 1}${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}${params.status ? `&status=${encodeURIComponent(params.status)}` : ""}${params.from ? `&from=${encodeURIComponent(params.from)}` : ""}${params.to ? `&to=${encodeURIComponent(params.to)}` : ""}`} className="rounded-md border border-slate-300 px-2 py-1 dark:border-zinc-600">Next</Link> : <span className="rounded-md border border-slate-200 px-2 py-1 text-slate-400 dark:border-zinc-700 dark:text-slate-500">Next</span>}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <div className="border-b border-slate-200 p-5 dark:border-zinc-700">
            <h2 className="text-xl font-bold">Low stock watch</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Products with five or fewer units available.</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800">
            {lowStockProducts.map((product) => (
              <div key={product.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-medium">{product.item_description || product.code}</p>
                  <p className="text-xs text-slate-500">{product.manufacturer.name} · {product.category.name}</p>
                </div>
                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">{product.current_stock ?? 0} left</span>
              </div>
            ))}
            {lowStockProducts.length === 0 ? <p className="p-5 text-sm text-slate-500">No low-stock products.</p> : null}
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <div className="border-b border-slate-200 p-5 dark:border-zinc-700">
          <h2 className="text-xl font-bold">Inventory adjustments</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Every manual change records its reason, actor, and resulting stock.</p>
        </div>
        <div className="grid gap-6 p-5 lg:grid-cols-[1fr_2fr]">
          <form action={adjustProductStock} className="space-y-3">
            <input name="productId" type="number" min="1" required placeholder="Product ID" className="w-full rounded-md border border-slate-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-800" />
            <input name="quantityDelta" type="number" required placeholder="Adjustment (+/- units)" className="w-full rounded-md border border-slate-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-800" />
            <input name="reason" required placeholder="Reason" className="w-full rounded-md border border-slate-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-800" />
            <button type="submit" className="rounded-md bg-cyan-600 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-700">Record adjustment</button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full min-w-140 text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-2">Product</th><th className="py-2">Change</th><th className="py-2">Stock</th><th className="py-2">Reason</th><th className="py-2">Actor</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {recentAdjustments.map((adjustment) => (
                  <tr key={adjustment.id}>
                    <td className="py-3">{adjustment.product.item_description || adjustment.product.code}</td>
                    <td className="py-3">{adjustment.quantityDelta > 0 ? "+" : ""}{adjustment.quantityDelta}</td>
                    <td className="py-3">{adjustment.stockBefore} → {adjustment.stockAfter}</td>
                    <td className="py-3">{adjustment.reason}</td>
                    <td className="py-3 text-xs text-slate-500">{adjustment.actorEmail || "system"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {recentAdjustments.length === 0 ? <p className="py-3 text-sm text-slate-500">No adjustments recorded yet.</p> : null}
          </div>
        </div>
      </section>
      <AdminOperations />
    </main>
  );
}

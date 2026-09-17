import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adjustProductStock, updateOrderStatus } from "./actions";

export default async function AdminPage() {
  const session = await requireAdmin();

  // Independent dashboard queries run together so a slow metric does not
  // unnecessarily delay every other panel.
  const [userCount, customerCount, productCount, lowStockProducts, orders, sales, recentAdjustments] =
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
      prisma.order.findMany({
        include: { customer: true, items: true },
        orderBy: { createdAt: "desc" },
        take: 12,
      }),
      prisma.order.aggregate({ _sum: { amount: true } }),
      prisma.inventoryAdjustment.findMany({
        include: { product: true },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

  const activeOrders = orders.filter(
    (order) => !["COMPLETED", "CANCELLED", "PAID", "REFUNDED", "CHARGEBACK"].includes(order.status.toUpperCase()),
  ).length;
  const formatAmount = (amount: number) =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(amount);
  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(date);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 text-slate-900 dark:text-slate-100">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">
            Operations
          </p>
          <h1 className="mt-2 text-3xl font-bold">Admin dashboard</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Welcome back, {session.name}. Monitor orders, customers, and inventory.
          </p>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">{session.email}</p>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Total users", userCount.toString()],
          ["Customers", customerCount.toString()],
          ["Products", productCount.toString()],
          ["Active orders", activeOrders.toString()],
          ["Recorded sales", formatAmount(sales._sum.amount ?? 0)],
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
            <h2 className="text-xl font-bold">Order activity</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Recent customer purchases and fulfilment status.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-zinc-800 dark:text-slate-400">
                <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Delivery address</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-5 py-4 font-medium">{order.reference.slice(-12)}</td>
                    <td className="px-5 py-4"><span className="block">{order.customer.name}</span><span className="text-xs text-slate-500">{order.customer.email}</span></td>
                    <td className="max-w-64 px-5 py-4 text-slate-600 dark:text-slate-300">{order.deliveryAddress || order.customer.address.join(" | ") || "Address not provided"}</td>
                    <td className="px-5 py-4">{formatAmount(order.amount)}</td>
                    <td className="px-5 py-4 text-slate-500">{formatDate(order.createdAt)}</td>
                    <td className="px-5 py-4"><form action={updateOrderStatus} className="flex items-center gap-2"><input type="hidden" name="orderId" value={order.id} /><select name="status" defaultValue={order.status} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-zinc-600 dark:bg-zinc-800"><option value="PAID">Paid</option><option value="PROCESSING">Processing</option><option value="SHIPPED">Shipped</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option><option value="REFUNDED">Refunded</option><option value="CHARGEBACK">Chargeback</option></select><button type="submit" className="rounded-md bg-cyan-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700">Save</button></form></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length === 0 ? <p className="p-6 text-sm text-slate-500">No orders recorded yet.</p> : null}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <div className="border-b border-slate-200 p-5 dark:border-zinc-700">
            <h2 className="text-xl font-bold">Low stock watch</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Products with five or fewer units available.</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800">
            {lowStockProducts.map((product) => <div key={product.id} className="flex items-center justify-between gap-4 p-4"><div><p className="font-medium">{product.item_description || product.code}</p><p className="text-xs text-slate-500">{product.manufacturer.name} · {product.category.name}</p></div><span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">{product.current_stock ?? 0} left</span></div>)}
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
                {recentAdjustments.map((adjustment) => <tr key={adjustment.id}><td className="py-3">{adjustment.product.item_description || adjustment.product.code}</td><td className="py-3">{adjustment.quantityDelta > 0 ? "+" : ""}{adjustment.quantityDelta}</td><td className="py-3">{adjustment.stockBefore} → {adjustment.stockAfter}</td><td className="py-3">{adjustment.reason}</td><td className="py-3 text-xs text-slate-500">{adjustment.actorEmail || "system"}</td></tr>)}
              </tbody>
            </table>
            {recentAdjustments.length === 0 ? <p className="py-3 text-sm text-slate-500">No adjustments recorded yet.</p> : null}
          </div>
        </div>
      </section>
    </main>
  );
}

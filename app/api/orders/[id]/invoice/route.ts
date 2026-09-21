import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireUser();
  const { id } = await params;
  const orderId = Number(id);

  if (!Number.isInteger(orderId) || orderId < 1) {
    return new Response("Invalid order.", { status: 400 });
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, customer: { email: session.email } },
    include: { customer: true, items: true },
  });

  if (!order) {
    return new Response("Order not found.", { status: 404 });
  }

  const formatAmount = (amount: number) =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency: order.currency }).format(amount);
  const formatDate = new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(order.createdAt);
  const rows = order.items
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${formatAmount(item.unitPrice)}</td><td>${formatAmount(item.unitPrice * item.quantity)}</td></tr>`,
    )
    .join("");

  return new Response(`<!doctype html>
<html><head><meta charset="utf-8"><title>Invoice ${escapeHtml(order.reference)}</title>
<style>body{font-family:Arial,sans-serif;color:#172033;max-width:800px;margin:40px auto;padding:0 24px}header{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #172033;padding-bottom:20px}table{width:100%;border-collapse:collapse;margin-top:28px}th,td{text-align:left;border-bottom:1px solid #d8dee9;padding:12px 8px}th:nth-child(n+2),td:nth-child(n+2){text-align:right}.total{display:flex;justify-content:flex-end;gap:48px;font-size:18px;font-weight:bold;margin-top:20px}@media print{body{margin:0}}</style>
</head><body><header><div><h1>Portland Bathrooms</h1><p>Invoice</p></div><div><strong>${escapeHtml(order.reference)}</strong><p>${formatDate}</p><p>${escapeHtml(order.status)}</p></div></header>
<section><p><strong>Bill to:</strong><br>${escapeHtml(order.customer.name)}<br>${escapeHtml(order.customer.email)}</p><p><strong>Delivery address:</strong><br>${escapeHtml(order.deliveryAddress || "Not available")}</p></section>
<table><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table><div class="total"><span>Total</span><span>${formatAmount(order.amount)}</span></div><script>window.onload=()=>window.print()</script></body></html>`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": `inline; filename="invoice-${order.reference}.html"` },
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

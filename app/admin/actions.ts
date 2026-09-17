"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const allowedStatuses = new Set([
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
  "CHARGEBACK",
]);

export async function updateOrderStatus(formData: FormData) {
  await requireAdmin();

  const orderId = Number(formData.get("orderId"));
  const status = String(formData.get("status"));
  if (!Number.isInteger(orderId) || !allowedStatuses.has(status)) {
    throw new Error("Invalid order status update.");
  }

  // Re-check the role inside the server action; hiding the admin link is not
  // an authorization boundary.
  await prisma.order.update({ where: { id: orderId }, data: { status } });
  revalidatePath("/admin");
  revalidatePath("/orders");
}
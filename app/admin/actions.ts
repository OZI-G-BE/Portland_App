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
  const session = await requireAdmin();

  const orderId = Number(formData.get("orderId"));
  const status = String(formData.get("status"));
  if (!Number.isInteger(orderId) || !allowedStatuses.has(status)) {
    throw new Error("Invalid order status update.");
  }

  // Re-check the role inside the server action; hiding the admin link is not
  // an authorization boundary.
  await prisma.$transaction(async (transaction) => {
    await transaction.order.update({ where: { id: orderId }, data: { status } });
    await transaction.auditLog.create({
      data: {
        actorEmail: session.email,
        action: "ORDER_STATUS_UPDATED",
        entityType: "Order",
        entityId: String(orderId),
        metadata: { status },
      },
    });
  });
  revalidatePath("/admin");
  revalidatePath("/orders");
}

export async function adjustProductStock(formData: FormData) {
  const session = await requireAdmin();
  const productId = Number(formData.get("productId"));
  const quantityDelta = Number(formData.get("quantityDelta"));
  const reason = String(formData.get("reason") || "").trim();

  if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantityDelta) || quantityDelta === 0 || !reason) {
    throw new Error("Enter a product, a non-zero whole-unit adjustment, and a reason.");
  }

  await prisma.$transaction(async (transaction) => {
    const changed = quantityDelta > 0
      ? await transaction.product.updateMany({
          where: { id: productId },
          data: { current_stock: { increment: quantityDelta }, total: { increment: quantityDelta } },
        })
      : await transaction.product.updateMany({
          where: { id: productId, current_stock: { gte: Math.abs(quantityDelta) } },
          data: { current_stock: { decrement: Math.abs(quantityDelta) }, total: { decrement: Math.abs(quantityDelta) } },
        });

    if (changed.count !== 1) {
      throw new Error("Product not found or the adjustment would make stock negative.");
    }

    const product = await transaction.product.findUniqueOrThrow({ where: { id: productId }, select: { current_stock: true } });
    const stockAfter = product.current_stock ?? 0;
    const stockBefore = stockAfter - quantityDelta;
    await transaction.inventoryAdjustment.create({
      data: { productId, quantityDelta, stockBefore, stockAfter, reason, source: "ADMIN", actorEmail: session.email },
    });
    await transaction.auditLog.create({
      data: {
        actorEmail: session.email,
        action: "INVENTORY_ADJUSTED",
        entityType: "Product",
        entityId: String(productId),
        metadata: { quantityDelta, stockBefore, stockAfter, reason },
      },
    });
  });

  revalidatePath("/admin");
  revalidatePath("/products");
}
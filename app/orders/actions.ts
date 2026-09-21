"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export type OrderCustomerActionState = { success: boolean; message: string };

export async function requestOrderSupport(
  previousState: OrderCustomerActionState | null,
  formData: FormData,
): Promise<OrderCustomerActionState> {
  const session = await requireUser();
  const orderId = Number(formData.get("orderId"));
  const reason = String(formData.get("reason") || "").trim();

  if (!Number.isInteger(orderId) || orderId < 1 || reason.length < 10 || reason.length > 1000) {
    return { success: false, message: "Choose an order and provide 10 to 1,000 characters describing the issue." };
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, customer: { email: session.email } },
    include: { customer: true },
  });
  if (!order) return { success: false, message: "Order not found." };
  if (["CANCELLED", "REFUNDED", "CHARGEBACK"].includes(order.status.toUpperCase())) {
    return { success: false, message: "This order is already closed." };
  }

  await prisma.auditLog.create({
    data: {
      actorEmail: session.email,
      action: "CUSTOMER_SUPPORT_REQUESTED",
      entityType: "Order",
      entityId: String(order.id),
      metadata: { reason },
    },
  });
  revalidatePath(`/orders/${order.id}`);
  return { success: true, message: "Support request submitted. Our team will review it." };
}

export async function cancelCustomerOrder(
  previousState: OrderCustomerActionState | null,
  formData: FormData,
): Promise<OrderCustomerActionState> {
  const session = await requireUser();
  const orderId = Number(formData.get("orderId"));

  if (!Number.isInteger(orderId) || orderId < 1) {
    return { success: false, message: "Choose a valid order." };
  }

  try {
    const order = await prisma.$transaction(async (transaction) => {
      const current = await transaction.order.findFirst({
        where: { id: orderId, customer: { email: session.email } },
        include: { items: true, customer: true },
      });
      if (!current) throw new Error("Order not found.");
      if (!["PAID", "PROCESSING"].includes(current.status.toUpperCase())) {
        throw new Error("Cancellation is available only before dispatch. Submit a support request for help with this order.");
      }

      for (const item of current.items) {
        const changed = await transaction.product.updateMany({
          where: { id: item.productId },
          data: { current_stock: { increment: item.quantity }, total: { increment: item.quantity } },
        });
        if (changed.count !== 1) throw new Error(`Product ${item.productId} was not found.`);
        const product = await transaction.product.findUniqueOrThrow({ where: { id: item.productId }, select: { current_stock: true } });
        const stockAfter = product.current_stock ?? 0;
        await transaction.inventoryAdjustment.create({
          data: {
            productId: item.productId,
            quantityDelta: item.quantity,
            stockBefore: stockAfter - item.quantity,
            stockAfter,
            reason: `Customer cancelled order ${current.reference}`,
            source: "CANCELLATION",
            actorEmail: session.email,
          },
        });
      }

      const updated = await transaction.order.update({ where: { id: current.id }, data: { status: "CANCELLED" } });
      await transaction.auditLog.create({
        data: {
          actorEmail: session.email,
          action: "CUSTOMER_ORDER_CANCELLED",
          entityType: "Order",
          entityId: String(current.id),
          metadata: { restoredItems: current.items.length },
        },
      });
      return { ...updated, customer: current.customer };
    });

    await sendTransactionalEmail("cancellation", {
      reference: order.reference,
      customerName: order.customer.name,
      email: order.customer.email,
      amount: order.amount,
      currency: order.currency,
      status: order.status,
    });
    revalidatePath("/orders");
    revalidatePath(`/orders/${order.id}`);
    return { success: true, message: "Your order was cancelled and its stock was released." };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Unable to cancel this order." };
  }
}

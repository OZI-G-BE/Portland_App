"use server";

import { revalidatePath } from "next/cache";
import { createOneTimeToken, requireAdmin } from "@/lib/auth";
import { sendTransactionalEmail, sendVerificationEmail } from "@/lib/email";
import { requestPaystackRefund } from "@/lib/paystack";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";

const allowedStatuses = new Set([
  "REQUESTED",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "COMPLETED",
]);

export type OrderStatusActionState = {
  success: boolean;
  error?: string;
  message?: string;
  status?: string;
};

export async function updateOrderStatus(
  previousState: OrderStatusActionState | null,
  formData: FormData,
): Promise<OrderStatusActionState> {
  const session = await requireAdmin();

  const orderId = Number(formData.get("orderId"));
  const status = String(formData.get("status") || "").trim().toUpperCase();

  if (!Number.isInteger(orderId) || !allowedStatuses.has(status)) {
    return {
      success: false,
      error: "Invalid order status update.",
      message: "The selected status could not be applied.",
    };
  }

  try {
    const previousStatus = await prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findUnique({ where: { id: orderId }, select: { status: true } });
      if (!order) throw new Error("Order not found.");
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
      return order.status;
    });

    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { customer: true } });
    if (order && previousStatus !== status && (status === "SHIPPED" || status === "COMPLETED")) {
      await sendTransactionalEmail(status === "SHIPPED" ? "shipment" : "delivery", {
        reference: order.reference,
        customerName: order.customer.name,
        email: order.customer.email,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
      });
    }

    revalidatePath("/admin");
    revalidatePath("/orders");
    revalidatePath(`/admin/orders/${orderId}`);

    return {
      success: true,
      status,
      message: `Order ${orderId} is now marked as ${status}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update the order status.";
    return {
      success: false,
      error: message,
      message,
    };
  }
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

export type AdminOperationState = {
  success: boolean;
  message: string;
  customer?: { name: string; email: string; phone: string | null; verified: boolean; orderCount: number };
};

export async function cancelOrder(
  previousState: AdminOperationState | null,
  formData: FormData,
): Promise<AdminOperationState> {
  const session = await requireAdmin();
  const orderId = Number(formData.get("orderId"));

  if (!Number.isInteger(orderId) || orderId < 1) {
    return { success: false, message: "Enter a valid order." };
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findUnique({ where: { id: orderId }, include: { items: true } });
      if (!order) throw new Error("Order not found.");
      if (!["PAID", "PROCESSING"].includes(order.status)) {
        throw new Error("Only paid or processing orders can be cancelled before dispatch.");
      }

      for (const item of order.items) {
        const changed = await transaction.product.updateMany({
          where: { id: item.productId },
          data: { current_stock: { increment: item.quantity }, total: { increment: item.quantity } },
        });
        if (changed.count !== 1) throw new Error(`Product ${item.productId} was not found.`);
        const product = await transaction.product.findUniqueOrThrow({ where: { id: item.productId }, select: { current_stock: true } });
        const stockAfter = product.current_stock ?? 0;
        await transaction.inventoryAdjustment.create({
          data: { productId: item.productId, quantityDelta: item.quantity, stockBefore: stockAfter - item.quantity, stockAfter, reason: `Cancelled order ${order.reference}`, source: "CANCELLATION", actorEmail: session.email },
        });
      }

      await transaction.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
      await transaction.auditLog.create({
        data: { actorEmail: session.email, action: "ORDER_CANCELLED", entityType: "Order", entityId: String(orderId), metadata: { restoredItems: order.items.length } },
      });
    });
    const cancelledOrder = await prisma.order.findUnique({ where: { id: orderId }, include: { customer: true } });
    if (cancelledOrder) {
      await sendTransactionalEmail("cancellation", {
        reference: cancelledOrder.reference,
        customerName: cancelledOrder.customer.name,
        email: cancelledOrder.customer.email,
        amount: cancelledOrder.amount,
        currency: cancelledOrder.currency,
        status: cancelledOrder.status,
      });
    }
    revalidatePath("/admin");
    revalidatePath(`/admin/orders/${orderId}`);
    return { success: true, message: `Order ${orderId} was cancelled and its stock was restored.` };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Unable to cancel the order." };
  }
}

export async function refundOrder(
  previousState: AdminOperationState | null,
  formData: FormData,
): Promise<AdminOperationState> {
  const session = await requireAdmin();
  const orderId = Number(formData.get("orderId"));
  if (!Number.isInteger(orderId) || orderId < 1) return { success: false, message: "Enter a valid order." };

  try {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new Error("Order not found.");
    if (!["PAID", "PROCESSING", "COMPLETED"].includes(order.status)) throw new Error("This order is not eligible for a refund request.");
    if (order.amount === 0) throw new Error("Zero-value orders do not have a Paystack charge to refund.");
    const refund = await requestPaystackRefund({ reference: order.reference, amount: order.amount });
    if (!refund.status) throw new Error(refund.message || "Paystack rejected the refund request.");

    await prisma.auditLog.create({
      data: { actorEmail: session.email, action: "REFUND_REQUESTED", entityType: "Order", entityId: String(orderId), metadata: { amount: order.amount, providerMessage: refund.message } },
    });
    revalidatePath(`/admin/orders/${orderId}`);
    return { success: true, message: "Refund requested. The Paystack refund webhook will set the final status." };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Unable to request the refund." };
  }
}

export async function lookupCustomer(
  previousState: AdminOperationState | null,
  formData: FormData,
): Promise<AdminOperationState> {
  await requireAdmin();
  const query = String(formData.get("query") || "").trim();
  if (query.length < 2) return { success: false, message: "Enter at least two characters to search." };

  const customer = await prisma.customer.findFirst({
    where: { OR: [{ email: { contains: query, mode: "insensitive" } }, { name: { contains: query, mode: "insensitive" } }, { phone: { contains: query, mode: "insensitive" } }] },
    include: { user: { select: { emailVerifiedAt: true } }, _count: { select: { orders: true } } },
  });
  if (!customer) return { success: false, message: "No customer matched that search." };
  return { success: true, message: "Customer found.", customer: { name: customer.name, email: customer.email, phone: customer.phone, verified: Boolean(customer.user?.emailVerifiedAt), orderCount: customer._count.orders } };
}

export async function resendCustomerVerification(
  previousState: AdminOperationState | null,
  formData: FormData,
): Promise<AdminOperationState> {
  const session = await requireAdmin();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email) return { success: false, message: "Select a customer first." };
  const rate = await consumeRateLimit(`admin:verification:${email}`, 3, 60 * 60 * 1000);
  if (!rate.allowed) return { success: false, message: "Verification resend limit reached for this customer." };
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { success: false, message: "User account not found." };
  if (user.emailVerifiedAt) return { success: false, message: "This customer is already verified." };

  const { token, tokenHash } = createOneTimeToken();
  const appUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) return { success: false, message: "APP_URL or NEXT_PUBLIC_APP_URL must be configured to send verification email." };
  await prisma.user.update({ where: { id: user.id }, data: { emailVerificationToken: tokenHash, emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
  try {
    await sendVerificationEmail(user.email, user.name, token, appUrl);
  } catch {
    return { success: false, message: "The token was refreshed, but the verification email could not be sent." };
  }
  await prisma.auditLog.create({ data: { actorEmail: session.email, action: "VERIFICATION_RESENT", entityType: "User", entityId: String(user.id), metadata: { email: user.email } } });
  return { success: true, message: "A new verification email was sent." };
}
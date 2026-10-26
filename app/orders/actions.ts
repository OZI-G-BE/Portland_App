"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { sendOrderRequestNotification, sendTransactionalEmail } from "@/lib/email";
import { CART_COOKIE, resolveCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

export type OrderCustomerActionState = { success: boolean; message: string };

export type RequestOrderActionState = { success: boolean; message: string; reference?: string };

export async function submitOrderRequest(
  _previousState: RequestOrderActionState,
  formData: FormData,
): Promise<RequestOrderActionState> {
  const session = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();

  if (name.length < 2 || name.length > 100) {
    return { success: false, message: "Enter a name between 2 and 100 characters." };
  }
  if (phone.length > 32) {
    return { success: false, message: "Phone number must be 32 characters or fewer." };
  }
  if (address.length < 5 || address.length > 500) {
    return { success: false, message: "Enter a delivery address between 5 and 500 characters." };
  }

  const cookieStore = await cookies();
  const resolved = await resolveCart(cookieStore.get(CART_COOKIE)?.value);
  if (resolved.malformed) {
    return { success: false, message: "Your request list is invalid. Please rebuild it from the product pages." };
  }
  if (resolved.cart.length === 0) {
    return { success: false, message: "Your request list is empty. Add products before submitting." };
  }
  if (resolved.unavailableProductIds.length > 0) {
    return { success: false, message: "One or more products are no longer available. Please update your request list." };
  }
  if (resolved.overStockProductIds.length > 0) {
    return { success: false, message: "One or more products exceed current stock. Please adjust your quantities." };
  }

  const user = await prisma.user.findUnique({
    where: { email: session.email },
    select: { id: true, email: true },
  });
  if (!user) {
    return { success: false, message: "Your account could not be found. Please sign in again." };
  }

  const cart = resolved.cart;
  const amount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (!Number.isSafeInteger(amount) || amount < 0) {
    return { success: false, message: "The request total is invalid. Please contact us for help." };
  }

  const reference = `request_${randomUUID()}`;
  const order = await prisma.$transaction(async (transaction) => {
    const customer = await transaction.customer.upsert({
      where: { email: user.email },
      update: { name, phone: phone || null, userId: user.id },
      create: {
        name,
        email: user.email,
        phone: phone || null,
        userId: user.id,
        address: [address],
      },
    });
    const requestedOrder = await transaction.order.create({
      data: {
        reference,
        customerId: customer.id,
        amount,
        currency: "NGN",
        deliveryAddress: address,
        status: "REQUESTED",
        items: {
          create: cart.map((item) => ({
            productId: Number(item.productId),
            productModel: item.productModel,
            name: item.name,
            unitPrice: item.price,
            quantity: item.quantity,
          })),
        },
      },
    });
    await transaction.auditLog.create({
      data: {
        actorEmail: user.email,
        action: "ORDER_REQUEST_SUBMITTED",
        entityType: "Order",
        entityId: String(requestedOrder.id),
        metadata: { itemCount: cart.reduce((count, item) => count + item.quantity, 0) },
      },
    });
    return requestedOrder;
  });

  cookieStore.delete(CART_COOKIE);
  revalidatePath("/cart");
  revalidatePath("/orders");
  revalidatePath("/admin");

  let notificationFailed = false;
  try {
    const admins = await prisma.user.findMany({
      where: { role: "admin" },
      select: { email: true },
    });
    if (admins.length === 0) {
      notificationFailed = true;
      console.error("Order request notification skipped: no admin accounts are configured.");
    } else {
      const notification = await sendOrderRequestNotification(
        admins.map((admin) => admin.email),
        {
          reference: order.reference,
          orderId: order.id,
          customerName: name,
          customerEmail: user.email,
          customerPhone: phone || null,
          deliveryAddress: address,
          amount,
          currency: order.currency,
          items: cart.map(({ name: itemName, quantity, price }) => ({
            name: itemName,
            quantity,
            unitPrice: price,
          })),
        },
      );
      if (notification.failedCount > 0) {
        notificationFailed = true;
        console.error(
          `Order request notification failed for ${notification.failedCount} of ${admins.length} admin(s).`,
        );
      }
    }
  } catch (error) {
    notificationFailed = true;
    console.error("Unable to notify admins about order request:", error);
  }

  return {
    success: true,
    message: notificationFailed
      ? "Your request was submitted, but our team could not be notified automatically. Please contact us with your reference."
      : "Your request has been submitted. We’ll contact you to confirm availability and final costs.",
    reference: order.reference,
  };
}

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
      const isRequest = current.status.toUpperCase() === "REQUESTED";
      if (!isRequest && !["PAID", "PROCESSING"].includes(current.status.toUpperCase())) {
        throw new Error("Cancellation is available only before dispatch. Submit a support request for help with this order.");
      }

      if (!isRequest) {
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
      }

      const updated = await transaction.order.update({ where: { id: current.id }, data: { status: "CANCELLED" } });
      await transaction.auditLog.create({
        data: {
          actorEmail: session.email,
          action: "CUSTOMER_ORDER_CANCELLED",
          entityType: "Order",
          entityId: String(current.id),
          metadata: { restoredItems: isRequest ? 0 : current.items.length },
        },
      });
      return { ...updated, customer: current.customer, isRequest };
    });

    if (!order.isRequest) {
      await sendTransactionalEmail("cancellation", {
        reference: order.reference,
        customerName: order.customer.name,
        email: order.customer.email,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
      });
    }
    revalidatePath("/orders");
    revalidatePath(`/orders/${order.id}`);
    return {
      success: true,
      message: order.isRequest
        ? "Your request was cancelled."
        : "Your order was cancelled and its stock was released.",
    };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Unable to cancel this order." };
  }
}

import nodemailer from "nodemailer";
import { withRetry } from "@/lib/retry";

export type OrderEmailData = {
  reference: string;
  customerName: string;
  email: string;
  amount: number;
  currency: string;
  status: string;
};

export type OrderRequestNotificationData = {
  reference: string;
  orderId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  deliveryAddress: string;
  amount: number;
  currency: string;
  items: Array<{ name: string; quantity: number; unitPrice: number }>;
};

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  if (!host || !user || !password) {
    throw new Error("SMTP_HOST, SMTP_USER, and SMTP_PASSWORD must be configured");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass: password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  });
}

async function sendMailWithTimeout(message: Parameters<ReturnType<typeof getTransporter>['sendMail']>[0]) {
  const transporter = getTransporter();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10_000);

  try {
    await withRetry(
      () =>
        transporter.sendMail({
          ...message,
          headers: {
            ...(message.headers ?? {}),
            'x-portland-request': 'transactional-email',
          },
        }),
      {
        retries: 2,
        baseDelayMs: 250,
        shouldRetry: (error) => {
          const messageText = error instanceof Error ? error.message : String(error);
          return messageText.includes('ECONNRESET') || messageText.includes('ETIMEDOUT') || messageText.includes('timeout');
        },
      },
    );
  } finally {
    clearTimeout(timeoutId);
    controller.abort();
  }
}

export async function sendVerificationEmail(
  email: string,
  name: string,
  token: string,
  requestUrl: string,
) {
  const verificationUrl = new URL("/api/verify-email", requestUrl);
  verificationUrl.searchParams.set("token", token);
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;

  await sendMailWithTimeout({
    from,
    to: email,
    subject: "Verify your Portland account",
    text: `Hi ${name}, verify your Portland account here: ${verificationUrl.toString()}`,
    html: `<p>Hi ${name},</p><p>Verify your Portland account by clicking the link below:</p><p><a href="${verificationUrl.toString()}">Verify email address</a></p><p>This link expires in 24 hours.</p>`,
  });
}

export async function sendPasswordResetEmail(
  email: string,
  name: string,
  token: string,
  requestUrl: string,
) {
  const resetUrl = new URL("/reset-password", requestUrl);
  resetUrl.searchParams.set("token", token);
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;

  await sendMailWithTimeout({
    from,
    to: email,
    subject: "Reset your Portland password",
    text: `Hi ${name}, reset your Portland password here: ${resetUrl.toString()}`,
    html: `<p>Hi ${name},</p><p>Reset your Portland password by clicking the link below:</p><p><a href="${resetUrl.toString()}">Reset password</a></p><p>This link expires in one hour.</p>`,
  });
}

export async function sendOrderEmail(
  event: "confirmation" | "shipment" | "delivery" | "cancellation" | "payment-failure",
  order: OrderEmailData,
) {
  const subjects = {
    confirmation: `Order ${order.reference} confirmed`,
    shipment: `Order ${order.reference} has shipped`,
    delivery: `Order ${order.reference} delivered`,
    cancellation: `Order ${order.reference} cancelled`,
    "payment-failure": `Payment failed for order ${order.reference}`,
  } as const;
  const messages = {
    confirmation: "Your payment was confirmed and your order is being prepared.",
    shipment: "Your order has shipped and is on its way.",
    delivery: "Your order has been marked as completed.",
    cancellation: "Your order has been cancelled.",
    "payment-failure": "Your payment was not completed. You can try checkout again when ready.",
  } as const;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const amount = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: order.currency,
  }).format(order.amount);

  await sendMailWithTimeout({
    from,
    to: order.email,
    subject: subjects[event],
    text: `Hi ${order.customerName},\n\n${messages[event]}\n\nReference: ${order.reference}\nTotal: ${amount}\nStatus: ${order.status}`,
    html: `<p>Hi ${order.customerName},</p><p>${messages[event]}</p><p><strong>Reference:</strong> ${order.reference}<br><strong>Total:</strong> ${amount}<br><strong>Status:</strong> ${order.status}</p>`,
  });
}

export async function sendOrderRequestNotification(
  adminEmails: string[],
  request: OrderRequestNotificationData,
) {
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const amount = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: request.currency,
  }).format(request.amount);
  const items = request.items
    .map((item) => `- ${item.name} x${item.quantity} @ ${new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: request.currency,
    }).format(item.unitPrice)}`)
    .join("\n");

  const results = await Promise.allSettled(
    adminEmails.map((email) =>
      sendMailWithTimeout({
        from,
        to: email,
        subject: `New order request ${request.reference}`,
        text: [
          "A customer submitted a new order request.",
          "",
          `Reference: ${request.reference}`,
          `Admin order ID: ${request.orderId}`,
          `Customer: ${request.customerName}`,
          `Email: ${request.customerEmail}`,
          `Phone: ${request.customerPhone || "Not provided"}`,
          `Delivery address: ${request.deliveryAddress}`,
          `Estimated total: ${amount}`,
          "",
          "Requested items:",
          items,
          "",
          "Review this request in the admin dashboard.",
        ].join("\n"),
      }),
    ),
  );

  return {
    sentCount: results.filter((result) => result.status === "fulfilled").length,
    failedCount: results.filter((result) => result.status === "rejected").length,
  };
}

export async function sendTransactionalEmail(
  event: "confirmation" | "shipment" | "delivery" | "cancellation" | "payment-failure",
  order: OrderEmailData,
) {
  try {
    await sendOrderEmail(event, order);
  } catch (error) {
    console.error(`Transactional ${event} email failed:`, error);
  }
}

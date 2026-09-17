import nodemailer from "nodemailer";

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
  });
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

  await getTransporter().sendMail({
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

  await getTransporter().sendMail({
    from,
    to: email,
    subject: "Reset your Portland password",
    text: `Hi ${name}, reset your Portland password here: ${resetUrl.toString()}`,
    html: `<p>Hi ${name},</p><p>Reset your Portland password by clicking the link below:</p><p><a href="${resetUrl.toString()}">Reset password</a></p><p>This link expires in one hour.</p>`,
  });
}

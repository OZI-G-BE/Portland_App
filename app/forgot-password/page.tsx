"use client";

import Link from "next/link";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setMessage("");
    const response = await fetch("/api/password-reset/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const data = await response.json(); setMessage(data.message || "Check your email."); setLoading(false);
  }
  return <main className="mx-auto max-w-md px-4 py-16"><h1 className="text-3xl font-bold">Reset your password</h1><form onSubmit={submit} className="mt-6 space-y-4"><input aria-label="Email address" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border px-3 py-3" placeholder="Email address" /><button disabled={loading} className="w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white">{loading ? "Sending..." : "Send reset link"}</button></form>{message ? <p className="mt-4 text-sm">{message}</p> : null}<Link href="/login" className="mt-6 block text-sm text-cyan-700">Back to sign in</Link></main>;
}
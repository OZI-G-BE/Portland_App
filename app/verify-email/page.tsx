"use client";

import { useState } from "react";

export default function ResendVerificationPage() {
  const [email, setEmail] = useState(""); const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); const response = await fetch("/api/verification/resend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }); const data = await response.json(); setMessage(data.message || "Check your email."); }
  return <main className="mx-auto max-w-md px-4 py-16"><h1 className="text-3xl font-bold">Verify your email</h1><p className="mt-2 text-sm text-slate-600">Request a fresh verification link.</p><form onSubmit={submit} className="mt-6 space-y-4"><input aria-label="Email address" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border px-3 py-3" placeholder="Email address" /><button type="submit" className="w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white">Send verification email</button></form>{message ? <p role="status" aria-live="polite" className="mt-4 text-sm">{message}</p> : null}</main>;
}
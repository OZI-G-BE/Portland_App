"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export default function ResetPasswordPage() {
  const token = useSearchParams().get("token") || "";
  const [password, setPassword] = useState(""); const [confirmation, setConfirmation] = useState(""); const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); const response = await fetch("/api/password-reset/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password, passwordConfirmation: confirmation }) }); const data = await response.json(); setMessage(data.message || "Done."); }
  return <main className="mx-auto max-w-md px-4 py-16"><h1 className="text-3xl font-bold">Choose a new password</h1><form onSubmit={submit} className="mt-6 space-y-4"><input aria-label="New password" type="password" required minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border px-3 py-3" placeholder="New password" /><input aria-label="Confirm new password" type="password" required minLength={12} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="w-full rounded-lg border px-3 py-3" placeholder="Confirm new password" /><button className="w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white">Update password</button></form>{message ? <p className="mt-4 text-sm">{message}</p> : null}<Link href="/login" className="mt-6 block text-sm text-cyan-700">Back to sign in</Link></main>;
}
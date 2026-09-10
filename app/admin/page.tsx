import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function AdminPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-zinc-700 dark:bg-zinc-800">
        <p className="text-sm font-medium uppercase tracking-[0.25em] text-cyan-700 dark:text-cyan-300">
          Dashboard
        </p>
        <h1 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
          Welcome back, {session.name}
        </h1>
        <p className="mt-4 text-lg text-gray-700 dark:text-gray-300">
          You are logged in as <span className="font-semibold">{session.email}</span>.
        </p>
      </div>
    </main>
  );
}

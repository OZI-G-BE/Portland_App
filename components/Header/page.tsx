import Image from "next/image";
import Link from "next/link";
import { getSession } from "@/lib/auth";

export default async function Header() {
  const session = await getSession();

  return (
    <header className="border-b border-gray-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
      <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center">
          <Image src="/portland_dark_logo.png" alt="Portland Logo" width={150} height={40} />
        </Link>

        <div className="flex items-center gap-6">
          <Link href="#" className="text-sm font-medium text-gray-700 transition hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">
            Products
          </Link>
          <Link href="#" className="text-sm font-medium text-gray-700 transition hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">
            About
          </Link>
          <Link href="#" className="text-sm font-medium text-gray-700 transition hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">
            Contact
          </Link>

          {session ? (
            <div className="flex items-center gap-3">
              <Link
                href="/admin"
                className="rounded-lg border border-cyan-600 px-3 py-2 text-sm font-medium text-cyan-700 transition hover:bg-cyan-50 dark:text-cyan-300 dark:hover:bg-cyan-950/40"
              >
                Admin
              </Link>
              <form action="/api/logout" method="POST">
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  Logout
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
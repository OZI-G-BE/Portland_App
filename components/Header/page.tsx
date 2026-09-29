import Image from "next/image";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getHeaderNavigation } from "@/lib/catalog";
import ProductsDropdown from "./ProductsDropdown";

export default async function Header() {
  const [session, nav] = await Promise.all([
    getSession(),
    getHeaderNavigation(),
  ]);
  const { manufacturers, categories } = nav;

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/90 backdrop-blur-sm dark:border-zinc-700 dark:bg-zinc-900/90">
      <nav className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center">
          {/* No JS theme toggle exists; swap logos via the CSS prefers-color-scheme variant. */}
          <Image src="/portland_light_logo.png" alt="Portland Logo" width={150} height={40} className="dark:hidden" />
          <Image src="/portland_dark_logo.png" alt="Portland Logo" width={150} height={40} className="hidden dark:block" />
        </Link>

        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2 sm:gap-4">
          <ProductsDropdown
            manufacturers={manufacturers}
            categories={categories}
          />
          <Link href="/" className="hidden text-sm font-medium text-gray-700 transition hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:text-gray-300 dark:hover:text-blue-400 sm:inline">
            About
          </Link>
          <Link href="/" className="hidden text-sm font-medium text-gray-700 transition hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:text-gray-300 dark:hover:text-blue-400 sm:inline">
            Contact
          </Link>

          {session ? (
            <div className="flex items-center gap-3">
              {session.role === "admin" ? (
                <Link
                  href="/admin"
                  className="rounded-lg border border-cyan-600 px-3 py-2 text-sm font-medium text-cyan-700 transition hover:bg-cyan-50 dark:text-cyan-300 dark:hover:bg-cyan-950/40"
                >
                  Admin dashboard
                </Link>
              ) : null}
              {session.role === "customer" ? (
                <>
                  <Link
                    href="/account"
                    className="rounded-lg border border-cyan-600 px-3 py-2 text-sm font-medium text-cyan-700 transition hover:bg-cyan-50 dark:text-cyan-300 dark:hover:bg-cyan-950/40"
                  >
                    My account
                  </Link>
                  <Link
                    href="/orders"
                    className="rounded-lg border border-cyan-600 px-3 py-2 text-sm font-medium text-cyan-700 transition hover:bg-cyan-50 dark:text-cyan-300 dark:hover:bg-cyan-950/40"
                  >
                    My orders
                  </Link>
                </>
              ) : null}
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
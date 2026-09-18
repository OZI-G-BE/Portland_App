import Image from "next/image";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function Header() {
  const [session, manufacturers, categories] = await Promise.all([
    getSession(),
    prisma.manufacturer.findMany({ orderBy: { name: "asc" } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/90 backdrop-blur-sm dark:border-zinc-700 dark:bg-zinc-900/90">
      <nav className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center">
          {/* No JS theme toggle exists; swap logos via the CSS prefers-color-scheme variant. */}
          <Image src="/portland_light_logo.png" alt="Portland Logo" width={150} height={40} className="dark:hidden" />
          <Image src="/portland_dark_logo.png" alt="Portland Logo" width={150} height={40} className="hidden dark:block" />
        </Link>

        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2 sm:gap-4">
          <details className="products-dropdown relative">
            <summary className="cursor-pointer list-none rounded-lg px-2 py-2 text-sm font-medium text-gray-700 transition hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:text-gray-300 dark:hover:text-blue-400">
              Products <span className="ml-1 text-xs">&#9662;</span>
            </summary>
            <div className="products-menu absolute right-0 top-full z-20 w-[min(90vw,32rem)] pt-2">
              <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-xl dark:border-zinc-700 dark:bg-zinc-800">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    Manufacturers
                  </p>
                  <div className="space-y-1">
                    {manufacturers.map((manufacturer) => (
                      <Link
                        key={manufacturer.id}
                        href={`/products/manufacturer?name=${encodeURIComponent(manufacturer.name)}`}
                        className="block rounded-md px-2 py-1.5 text-xs text-gray-700 hover:bg-cyan-50 hover:text-cyan-700 dark:text-gray-200 dark:hover:bg-zinc-700 dark:hover:text-cyan-300"
                      >
                        {manufacturer.name.replace(/_/g, " ")}
                      </Link>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    Categories
                  </p>
                  <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                    {categories.map((category) => (
                      <Link
                        key={category.id}
                        href={`/products/category?name=${encodeURIComponent(category.name)}`}
                        className="block rounded-md px-2 py-1.5 text-xs text-gray-700 hover:bg-cyan-50 hover:text-cyan-700 dark:text-gray-200 dark:hover:bg-zinc-700 dark:hover:text-cyan-300"
                      >
                        {category.name.replace(/_/g, " ")}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </div>
          </details>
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
"use client";

import Link from "next/link";

type NavigationItem = {
  id: number;
  name: string;
};

type ProductsDropdownProps = {
  manufacturers: NavigationItem[];
  categories: NavigationItem[];
};

function supportsHover() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export default function ProductsDropdown({
  manufacturers,
  categories,
}: ProductsDropdownProps) {
  return (
    <details
      className="products-dropdown relative"
      onMouseEnter={(event) => {
        if (supportsHover()) event.currentTarget.open = true;
      }}
      onMouseLeave={(event) => {
        if (
          supportsHover() &&
          !event.currentTarget.contains(document.activeElement)
        ) {
          event.currentTarget.open = false;
        }
      }}
      onFocus={(event) => {
        if (supportsHover()) event.currentTarget.open = true;
      }}
      onBlur={(event) => {
        if (
          supportsHover() &&
          !event.currentTarget.matches(":hover") &&
          !event.currentTarget.contains(event.relatedTarget as Node | null)
        ) {
          event.currentTarget.open = false;
        }
      }}
    >
      <summary
        className="cursor-pointer list-none rounded-lg px-2 py-2 text-sm font-medium text-gray-700 transition hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:text-gray-300 dark:hover:text-blue-400"
        onClick={(event) => {
          if (supportsHover()) event.preventDefault();
        }}
      >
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
  );
}
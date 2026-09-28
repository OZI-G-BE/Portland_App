import Link from "next/link";

type CardProps = {
  filterType: "manufacturer" | "category";
  filterValue: string;
  title: string;
  mark: string;
  count: number;
  accent: string;
};

export default function Card({ filterType, filterValue, title, mark, count, accent }: CardProps) {
  return (
    <Link href={`/products/${filterType}?name=${encodeURIComponent(filterValue)}`} className="group block no-underline">
      <article className="h-full overflow-hidden rounded-2xl bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl dark:bg-zinc-800">
        <div className={`flex aspect-4/3 items-center justify-center bg-linear-to-br ${accent} p-6`}>
          <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/80 bg-white/10 text-3xl font-black tracking-wider text-white shadow-lg backdrop-blur-sm">
            {mark}
          </div>
        </div>

        <div className="px-6 py-5">
          <h2 className="mb-2 text-2xl font-bold text-gray-900 dark:text-gray-100">{title}</h2>
          <p className="text-base text-gray-700 dark:text-gray-300">
            {count} {count === 1 ? 'product' : 'products'} available
          </p>
        </div>
      </article>
    </Link>
  );
}
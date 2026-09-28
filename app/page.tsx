import Card from "@/components/card/page";
import { prisma } from "@/lib/prisma";

const accents = [
  "from-cyan-500 to-blue-600",
  "from-violet-500 to-fuchsia-600",
  "from-sky-500 to-teal-500",
  "from-amber-500 to-orange-600",
  "from-emerald-500 to-green-600",
];

export default async function Home() {
  const [manufacturers, categories] = await Promise.all([
    prisma.manufacturer.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } }),
  ]);

  const filters = [
    ...manufacturers.map((manufacturer) => ({
      title: manufacturer.name.replace(/_/g, " "),
      filterType: "manufacturer" as const,
      filterValue: manufacturer.name,
      mark: manufacturer.name.slice(0, 2).toUpperCase(),
      count: manufacturer._count.products,
    })),
    ...categories.map((category) => ({
      title: category.name.replace(/_/g, " "),
      filterType: "category" as const,
      filterValue: category.name,
      mark: category.name.slice(0, 2).toUpperCase(),
      count: category._count.products,
    })),
  ];

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-8 dark:bg-zinc-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 text-center">
          <p className="mb-2 text-sm font-medium uppercase tracking-[0.25em] text-cyan-700 dark:text-cyan-300">
            Portland Bathrooms
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-black dark:text-zinc-50">
            Welcome to Portland
          </h1>
        </header>

        <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filters.map((item, index) => (
            <Card
              key={item.title}
              title={item.title}
              filterType={item.filterType}
              filterValue={item.filterValue}
              mark={item.mark}
              count={item.count}
              accent={accents[index % accents.length]}
            />
          ))}
        </section>
      </div>
    </main>
  );
}

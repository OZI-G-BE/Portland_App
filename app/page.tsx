import Card from "@/components/card/page";

const categories = [
  { title: "Alca Plast", category: "Alca_Plast_Items", mark: "AP", accent: "from-cyan-500 to-blue-600" },
  { title: "Jaquar", category: "Jaquar_Items", mark: "J", accent: "from-violet-500 to-fuchsia-600" },
  { title: "Showers", category: "Showers", mark: "SH", accent: "from-sky-500 to-teal-500" },
  { title: "Toilets", category: "Toilets", mark: "T", accent: "from-amber-500 to-orange-600" },
  { title: "Accessories", category: "Accessories", mark: "A", accent: "from-emerald-500 to-green-600" },
];

export default function Home() {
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
          {categories.map((item) => (
            <Card
              key={item.title}
              title={item.title}
              category={item.category}
              mark={item.mark}
              accent={item.accent}
            />
          ))}
        </section>
      </div>
    </main>
  );
}

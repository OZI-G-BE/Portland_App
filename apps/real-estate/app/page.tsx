const offerings = [
  {
    title: "Find a home",
    description: "Explore a considered selection of homes across Portland.",
    mark: "HOME",
    accent: "from-cyan-500 to-blue-600",
  },
  {
    title: "Know the neighborhood",
    description: "Get to know the places, amenities, and communities around you.",
    mark: "PDX",
    accent: "from-violet-500 to-fuchsia-600",
  },
  {
    title: "Property guidance",
    description: "Get thoughtful support at every step of your property journey.",
    mark: "GUIDE",
    accent: "from-sky-500 to-teal-500",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-100 px-4 py-8 dark:bg-zinc-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 text-center">
          <p className="mb-2 text-sm font-medium uppercase tracking-[0.25em] text-cyan-700 dark:text-cyan-300">
            Portland Properties
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-black dark:text-zinc-50">
            Find a place to call home.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-gray-600 dark:text-gray-300">
            Discover Portland homes and get the guidance you need to make your
            next move.
          </p>
        </header>

        <section
          aria-label="Real estate services"
          className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"
        >
          {offerings.map((offering) => (
            <article
              key={offering.title}
              className="h-full overflow-hidden rounded-2xl bg-white shadow-md dark:bg-zinc-800"
            >
              <div
                aria-hidden="true"
                className={`flex aspect-4/3 items-center justify-center bg-linear-to-br ${offering.accent} p-6`}
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/80 bg-white/10 text-lg font-black tracking-wider text-white shadow-lg backdrop-blur-sm">
                  {offering.mark}
                </div>
              </div>
              <div className="px-6 py-5">
                <h2 className="mb-2 text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {offering.title}
                </h2>
                <p className="text-base leading-7 text-gray-700 dark:text-gray-300">
                  {offering.description}
                </p>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

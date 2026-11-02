import Image from "next/image";

const projectTypes = [
  {
    number: "01",
    title: "Residential",
    description:
      "Bring dependable solar power and energy storage to the place you call home.",
  },
  {
    number: "02",
    title: "Commercial",
    description:
      "Plan a smarter energy system around your business, building, and operations.",
  },
  {
    number: "03",
    title: "Industrial",
    description:
      "Explore renewable energy solutions built for demanding sites and larger-scale needs.",
  },
];

const solutionSteps = [
  {
    title: "Generate",
    description:
      "Capture clean energy from the sun with a solar solution tailored to your project.",
  },
  {
    title: "Manage",
    description:
      "Bring generation, conversion, and energy use together in one considered system.",
  },
  {
    title: "Store",
    description:
      "Add battery storage to help make more of your solar energy available when you need it.",
  },
];

const partners = [
  {
    name: "Encore New Energy",
    description:
      "Encore manufactures custom lithium-ion polymer batteries and provides one-stop battery solutions. Its battery expertise can support the storage component of suitable renewable energy projects.",
    url: "https://encorenew.com/about/",
    logo: null,
  },
  {
    name: "Deye",
    description:
      "Deye's solar inverters, PV systems, and residential and commercial energy-storage products provide technology options for converting and managing solar power.",
    url: "https://www.deyeinverter.com/",
    logo: "/partner-logos/deye.svg",
  },
  {
    name: "Red Solar",
    description:
      "Red Solar develops high-efficiency standard and customized PV products, plus solar-power solutions spanning residential, commercial, industrial, and microgrid applications.",
    url: "https://www.red-solar.com/about_us",
    logo: "/partner-logos/red-solar.png",
  },
];

function SatkayLogo({
  className,
  onDarkSurface = false,
}: {
  className: string;
  onDarkSurface?: boolean;
}) {
  const darkLogo = "/partner-logos/Energy dark logo with no BG.png";
  const lightLogo = "/partner-logos/Energy white logo with no BG.png";

  if (onDarkSurface) {
    return (
      <Image
        alt="Satkay Renewable Energy"
        className={`h-auto object-contain ${className}`}
        height={1080}
        src={lightLogo}
        width={1920}
      />
    );
  }

  return (
    <>
      <Image
        alt="Satkay Renewable Energy"
        className={`h-auto object-contain dark:hidden ${className}`}
        height={1080}
        src={darkLogo}
        width={1920}
      />
      <Image
        alt="Satkay Renewable Energy"
        className={`hidden h-auto object-contain dark:block ${className}`}
        height={1080}
        src={lightLogo}
        width={1920}
      />
    </>
  );
}

function SunMark() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 2.5v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.22-6.72-1.42 1.42M6.7 17.3l-1.42 1.42m13.44 0L17.3 17.3M6.7 6.7 5.28 5.28"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="overflow-hidden bg-[#f7f8f5] text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 sm:px-8"
        >
          <a
            className="flex w-36 shrink-0 items-center sm:w-44"
            href="#home"
            aria-label="Satkay Renewable Energy home"
          >
            <SatkayLogo className="w-full" />
          </a>
          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a className="transition hover:text-emerald-700 dark:hover:text-emerald-300" href="#solutions">
              Solutions
            </a>
            <a className="transition hover:text-emerald-700 dark:hover:text-emerald-300" href="#sectors">
              Who we serve
            </a>
            <a className="transition hover:text-emerald-700 dark:hover:text-emerald-300" href="#partners">
              Partners
            </a>
          </div>
          <a
            className="rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            href="#solutions"
          >
            Explore solutions
          </a>
        </nav>
      </header>

      <section
        id="home"
        className="relative isolate overflow-hidden bg-[#102c25] text-white"
      >
        <div
          aria-hidden="true"
          className="absolute -right-36 -top-56 -z-10 h-152 w-152 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -right-12 -top-32 -z-10 h-120 w-120 rounded-full border border-white/10"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-100/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">
              <SunMark />
              Energy for what comes next
            </p>
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Complete renewable energy solutions.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              Satkay Renewable Energy brings solar-powered solutions together
              for residential, commercial, and industrial projects.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a
                className="rounded-full bg-emerald-300 px-6 py-3 text-sm font-bold text-emerald-950 transition hover:bg-emerald-200"
                href="#solutions"
              >
                Explore our solutions
              </a>
              <a
                className="rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white transition hover:border-white/60 hover:bg-white/5"
                href="#partners"
              >
                Meet our partners
              </a>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-sm text-slate-300">
              <span>Residential</span>
              <span>Commercial</span>
              <span>Industrial</span>
            </div>
          </div>

          <div
            aria-label="Illustration of a solar-powered home"
            className="relative mx-auto w-full max-w-lg"
            role="img"
          >
            <div className="absolute -inset-8 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-4xl border border-white/15 bg-linear-to-br from-emerald-100/15 to-white/3 p-5 shadow-2xl shadow-black/20 sm:p-8">
              <div className="mb-8 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
                  Powered by the sun
                </span>
                <span className="flex items-center gap-2 rounded-full bg-emerald-300/10 px-3 py-1.5 text-xs text-emerald-100">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" />
                  Renewable
                </span>
              </div>
              <svg
                aria-hidden="true"
                className="h-auto w-full"
                fill="none"
                viewBox="0 0 500 350"
              >
                <circle cx="365" cy="84" r="39" fill="#B7E7A8" />
                <path
                  d="M30 291h440"
                  stroke="#B7D7C8"
                  strokeOpacity=".35"
                  strokeWidth="2"
                />
                <path
                  d="M84 178 215 87l131 91v112H84V178Z"
                  fill="#E8F4E8"
                  fillOpacity=".95"
                />
                <path d="M65 184 215 78l150 106" stroke="#B7E7A8" strokeWidth="12" />
                <path
                  d="M105 169h112v62H105z"
                  fill="#1D6570"
                  stroke="#C9E6D3"
                  strokeWidth="3"
                />
                <path d="M161 169v62m-56-31h112" stroke="#C9E6D3" strokeWidth="2" />
                <path d="M237 196h76v94h-76z" fill="#B9D2C0" />
                <path d="M253 213h44v77h-44z" fill="#466B59" />
                <path d="M113 246h78v44h-78z" fill="#A9C9B3" />
                <path d="M128 258h48v32h-48z" fill="#466B59" />
                <path
                  d="M354 203c23 13 40 37 40 65h-82c0-28 17-52 42-65Z"
                  fill="#4B8F68"
                />
                <path d="M394 268h12v23h-12z" fill="#B7E7A8" />
                <path d="M40 265c17-17 39-17 55 0m-68 17c27-27 63-27 89 0" stroke="#B7E7A8" strokeLinecap="round" strokeWidth="4" />
                <circle cx="74" cy="227" r="5" fill="#B7E7A8" />
                <circle cx="427" cy="145" r="4" fill="#B7E7A8" />
                <circle cx="459" cy="178" r="3" fill="#B7E7A8" />
              </svg>
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/15 pt-5 text-center">
                {["Solar", "Storage", "Smart energy"].map((item) => (
                  <span
                    className="text-xs font-medium text-slate-300 sm:text-sm"
                    key={item}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24" id="sectors">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800 dark:text-emerald-300">
            One partner, every scale
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            Renewable energy that fits your project.
          </h2>
          <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">
            From a family home to a commercial facility or industrial site, we
            help bring the right solar-powered system together.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {projectTypes.map((project) => (
            <article
              className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              key={project.number}
            >
              <span className="text-sm font-bold tracking-[0.14em] text-emerald-700 dark:text-emerald-300">
                {project.number}
              </span>
              <h3 className="mt-8 text-xl font-semibold text-slate-950 dark:text-white">
                {project.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {project.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-white py-20 dark:bg-slate-900 sm:py-24" id="solutions">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800 dark:text-emerald-300">
              The complete picture
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
              More than panels on a roof.
            </h2>
            <p className="mt-4 max-w-lg leading-7 text-slate-600 dark:text-slate-300">
              A renewable energy system works best when its parts work
              together. We bring solar generation, energy management, and
              storage into one project-focused solution.
            </p>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {solutionSteps.map((step, index) => (
              <article className="flex gap-5 py-6 first:pt-0" key={step.title}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 leading-6 text-slate-600 dark:text-slate-300">
                    {step.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24"
        id="partners"
      >
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800 dark:text-emerald-300">
              A stronger solution, together
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
              Technology from trusted partners.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
            We bring together specialist products and expertise to support
            renewable energy projects from concept to system.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {partners.map((partner) => (
            <article
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              key={partner.name}
            >
              <div
                aria-label={
                  partner.logo
                    ? `${partner.name} logo`
                    : `${partner.name} logo placeholder`
                }
                className="flex h-24 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 dark:border-slate-700 dark:bg-slate-800"
                role="img"
              >
                {partner.logo ? (
                  <Image
                    alt={`${partner.name} logo`}
                    className="h-full max-h-16 w-full object-contain"
                    height={80}
                    src={partner.logo}
                    width={240}
                  />
                ) : (
                  <span className="text-center text-sm font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                    Logo coming soon
                  </span>
                )}
              </div>
              <h3 className="mt-5 text-lg font-semibold text-slate-950 dark:text-white">
                {partner.name}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {partner.description}
              </p>
              <a
                className="mt-4 inline-flex text-sm font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-4 transition hover:text-emerald-950 dark:text-emerald-300 dark:hover:text-emerald-200"
                href={partner.url}
                rel="noreferrer"
                target="_blank"
              >
                Visit official website
                <span aria-hidden="true" className="ml-1">
                  ↗
                </span>
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24" id="satkay">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-4xl bg-emerald-900 px-7 py-10 text-white sm:flex-row sm:items-center sm:justify-between sm:px-12 sm:py-12">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">
              Satkay Renewable Energy
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              Power your next project with solar.
            </h2>
            <p className="mt-3 leading-7 text-emerald-100">
              Complete renewable energy solutions for residential, commercial,
              and industrial projects.
            </p>
            <a
              className="mt-6 inline-flex rounded-full bg-emerald-300 px-5 py-2.5 text-sm font-bold text-emerald-950 transition hover:bg-emerald-200"
              href="#sectors"
            >
              Explore project types
            </a>
          </div>
          <SatkayLogo className="w-48 sm:w-56" onDarkSurface />
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 text-sm text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <SatkayLogo className="w-40" />
          <span>Complete renewable energy solutions, powered by solar.</span>
        </div>
      </footer>
    </main>
  );
}

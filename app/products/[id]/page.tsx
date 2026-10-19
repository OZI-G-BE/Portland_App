import ItemCard from '@/components/ItemCard/page';
import { fetchProducts, type ProductSort } from '@/components/functions/fetchTable';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BackButton from '@/components/BackBtn/page';

type ProductPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const itemsPerPage = 6;
const sortOptions: ProductSort[] = ['newest', 'price-asc', 'price-desc', 'name-asc'];

function parsePrice(value: string | string[] | undefined) {
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const { name, page = '1', q, sort, minPrice, maxPrice, availability } = query;
  const filter = typeof name === 'string' ? name.trim() : '';
  const requestedPage = typeof page === 'string' ? parseInt(page, 10) : NaN;
  const requestedSort = typeof sort === 'string' && sortOptions.includes(sort as ProductSort)
    ? sort as ProductSort
    : 'newest';
  const currentPage = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const filterType = id;

  if ((id !== 'manufacturer' && id !== 'category') || !filter || Array.isArray(name)) {
    notFound();
  }

  const queryFilter = {
    ...(filterType === 'manufacturer' ? { manufacturerName: filter } : { categoryName: filter }),
    ...(typeof q === 'string' && q.trim() ? { search: q.trim() } : {}),
    ...(parsePrice(minPrice) !== undefined ? { minPrice: parsePrice(minPrice) } : {}),
    ...(parsePrice(maxPrice) !== undefined ? { maxPrice: parsePrice(maxPrice) } : {}),
    ...(availability === 'in-stock' ? { inStock: true } : {}),
  };
  const result = await fetchProducts(
    queryFilter,
    { skip: (currentPage - 1) * itemsPerPage, take: itemsPerPage },
    requestedSort,
  );

  const totalItems = result.totalCount;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const activePage = Math.min(currentPage, totalPages);
  const pageItems = activePage === currentPage
    ? result.items
    : (await fetchProducts(
        queryFilter,
        { skip: (activePage - 1) * itemsPerPage, take: itemsPerPage },
        requestedSort,
      )).items;
  const prevPage = Math.max(1, activePage - 1);
  const nextPage = Math.min(totalPages, activePage + 1);

  function pageHref(pageNumber: number) {
    const params = new URLSearchParams({ name: filter, page: String(pageNumber) });
    if (typeof q === 'string' && q.trim()) params.set('q', q.trim());
    if (typeof sort === 'string' && sortOptions.includes(sort as ProductSort)) params.set('sort', sort);
    if (parsePrice(minPrice) !== undefined) params.set('minPrice', String(parsePrice(minPrice)));
    if (parsePrice(maxPrice) !== undefined) params.set('maxPrice', String(parsePrice(maxPrice)));
    if (availability === 'in-stock') params.set('availability', availability);
    return `/products/${id}?${params.toString()}`;
  }

  const categoryName = filter.replace(/_/g, ' ') || 'Products';
  return (
    <main className="max-w-5xl mx-auto px-5 py-12 md:py-16 bg-blue-50 dark:bg-zinc-900 min-h-screen">
      <BackButton fallbackUrl="../" />
      <div className="flex justify-between gap-4 mb-6 md:flex-row flex-col md:items-end items-start">
        <div>
          <p className="m-0 mb-1.5 dark:text-zinc-100 text-slate-700 text-xs uppercase tracking-widest font-bold">Products</p>
          <h1 className="m-0 text-2xl md:text-4xl lg:text-5xl font-bold">{categoryName.replace(/_/g, " ")}</h1>
        </div>
        <span className="px-3 py-2 rounded-full bg-sky-100 text-sky-900 text-sm font-bold">{totalItems} products</span>
      </div>

      <form action={`/products/${id}`} method="get" className="mb-8 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800 sm:grid-cols-2 lg:grid-cols-6">
        <input type="hidden" name="name" value={filter} />
        <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700 dark:text-zinc-100 sm:col-span-2 lg:col-span-2">
          Search products
          <input name="q" type="search" defaultValue={typeof q === 'string' ? q : ''} placeholder="Name, code, or collection" className="h-10 rounded-md border border-slate-300 px-3 font-normal dark:border-zinc-600 dark:bg-zinc-900" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700 dark:text-zinc-100">
          Sort by
          <select name="sort" defaultValue={requestedSort} className="h-10 rounded-md border border-slate-300 px-3 font-normal dark:border-zinc-600 dark:bg-zinc-900">
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700 dark:text-zinc-100">
          Minimum price
          <input name="minPrice" type="number" min="0" step="1" defaultValue={parsePrice(minPrice)} className="h-10 rounded-md border border-slate-300 px-3 font-normal dark:border-zinc-600 dark:bg-zinc-900" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700 dark:text-zinc-100">
          Maximum price
          <input name="maxPrice" type="number" min="0" step="1" defaultValue={parsePrice(maxPrice)} className="h-10 rounded-md border border-slate-300 px-3 font-normal dark:border-zinc-600 dark:bg-zinc-900" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-slate-700 dark:text-zinc-100">
          Availability
          <select name="availability" defaultValue={availability === 'in-stock' ? 'in-stock' : 'all'} className="h-10 rounded-md border border-slate-300 px-3 font-normal dark:border-zinc-600 dark:bg-zinc-900">
            <option value="all">All products</option>
            <option value="in-stock">In stock</option>
          </select>
        </label>
        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-6">
          <button type="submit" className="rounded-md bg-slate-900 px-4 py-2.5 font-bold text-white hover:bg-slate-700">Apply filters</button>
          <Link href={`/products/${id}?name=${encodeURIComponent(filter)}`} className="font-semibold text-slate-700 underline underline-offset-4 dark:text-zinc-100">Clear</Link>
        </div>
      </form>

      {totalItems === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 px-5 py-10 text-center text-slate-600 dark:border-zinc-600 dark:text-zinc-100">No products match these filters.</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems.filter((item?: any) => item.price !== undefined && item.price > 0).map((item) => (

            <ItemCard key={item.id} id={item.id} collection={item.collection} price={item.price} code={item.code} manufacturer={item.manufacturer.name} item_description={item.item_description} current_stock={item.current_stock} new_stock={item.new_stock} total={item.total} Image_URL={item.Image_URL} Gallery_URLs={item.Gallery_URLs} />
          ))}
        </div>
      )}

      {totalItems > 0 ? (
        <nav aria-label="Pagination" className="mt-7 flex flex-col items-center justify-center gap-4 text-base font-semibold text-slate-600 dark:text-zinc-100 sm:flex-row">
          <Link aria-disabled={activePage === 1} tabIndex={activePage === 1 ? -1 : 0} href={pageHref(prevPage)} className={`rounded-lg bg-slate-900 px-3.5 py-2.5 text-white transition-colors hover:bg-slate-800 ${activePage === 1 ? 'pointer-events-none cursor-not-allowed opacity-45' : ''}`}>
            Previous
          </Link>
          <p aria-live="polite">Page {activePage} of {totalPages}</p>
          <Link aria-disabled={activePage === totalPages} tabIndex={activePage === totalPages ? -1 : 0} href={pageHref(nextPage)} className={`rounded-lg bg-slate-900 px-3.5 py-2.5 text-white transition-colors hover:bg-slate-800 ${activePage === totalPages ? 'pointer-events-none cursor-not-allowed opacity-45' : ''}`}>
            Next
          </Link>
        </nav>
      ) : null}
    </main>
  );
}

import ItemCard from '@/components/ItemCard/page';
import { fetchProducts } from '@/components/functions/fetchTable';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BackButton from '@/components/BackBtn/page';

type ProductPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
};

const itemsPerPage = 6;

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { id } = await params;
  const { page = '1' } = await searchParams;
  const requestedPage = parseInt(page as string);
  const currentPage = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  // The route carries a `manufacturer:name` or `category:name` filter. Decode
  // it before querying Prisma, then paginate the result for the catalog UI.
  const [filterType, filterValue] = id.replaceAll('%20', '').replace(/%3A/g, ':').split(':');
  const filter = decodeURIComponent(filterValue ?? '');

  if ((filterType !== 'manufacturer' && filterType !== 'category') || !filter) {
    notFound();
  }

  const { items: pageItems, totalCount: totalItems } = await fetchProducts(
    filterType === 'manufacturer'
      ? { manufacturerName: filter }
      : { categoryName: filter },
    { skip: (currentPage - 1) * itemsPerPage, take: itemsPerPage },
  );

  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const prevPage = Math.max(1, currentPage - 1);
  const nextPage = Math.min(totalPages, currentPage + 1);

  // Format category name for display
  const categoryName = filter || 'Products';
  return (
    <main className="max-w-5xl mx-auto px-5 py-12 md:py-16 bg-blue-50 dark:bg-zinc-900 min-h-screen">
     <BackButton fallbackUrl='../'/>
      <div className="flex justify-between gap-4 mb-6 md:flex-row flex-col md:items-end items-start">
        <div>
          <p className="m-0 mb-1.5 dark:text-zinc-100 text-slate-700 text-xs uppercase tracking-widest font-bold">Products</p>
          <h1 className="m-0 text-2xl md:text-4xl lg:text-5xl font-bold">{categoryName.replace(/_/g, " ")}</h1>
        </div>
        <span className="px-3 py-2 rounded-full bg-sky-100 text-sky-900 text-sm font-bold">{totalItems} items</span>
      </div>

      {totalItems === 0 ? (
        <p className="text-slate-600 dark:text-zinc-100">No products match this filter yet.</p>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {pageItems.map((item) => (
          <ItemCard key={item.id} id={item.id} collection={item.collection} price={item.price} code={item.code} manufacturer={item.manufacturer.name} item_description={item.item_description} current_stock={item.current_stock} new_stock={item.new_stock} total={item.total} Image_URL={item.Image_URL} />
        ))}
      </div>
      )}

{totalItems > 0 ? (
<div className="text-slate-600 dark:text-zinc-100 text-base font-semibold mt-7">
<div className="flex justify-center items-center gap-4  md:flex-row flex-col" aria-label="Pagination">

<Link href={`?page=${prevPage}`} className={`${currentPage===1 ? ' gap-4 md:flex-row flex-col" aria-label="Pagination" opacity-45 cursor-not-allowed pointer-events-none' : ' gap-4  md:flex-row flex-col" aria-label="Pagination"'}`}>
        <button className="border-none rounded-lg bg-slate-900 text-white px-3.5 py-2.5 font-bold cursor-pointer hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed pointer-events-none transition-colors">
          Previous
        </button>
</Link>

         <p>Page {currentPage} of {totalPages}</p>     

<Link href={`?page=${nextPage}`} className={`${currentPage===totalPages ? 'gap-4 md:flex-row flex-col" aria-label="Pagination" opacity-45 cursor-not-allowed pointer-events-none' : ' gap-4  md:flex-row flex-col" aria-label="Pagination"'}`}>
        <button className="border-none rounded-lg bg-slate-900 text-white px-3.5 py-2.5 font-bold cursor-pointer hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed pointer-events-none transition-colors">
          Next
        </button>        
</Link>
      </div>
        
      </div>
      ) : null}
    </main>
  );
}

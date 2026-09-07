import { PrismaClient, Prisma } from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import ItemCard from '@/components/ItemCard/page';
import { fetchTableData } from '@/components/functions/fetchTable';
import Link from 'next/link';
import BackButton from '@/components/BackBtn/page';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
});

type ProductPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
};

const itemsPerPage = 6;

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { id } = await params;
  console.log(id)
  const { page = '1' } = await searchParams;
  const currentPage = Math.max(1, parseInt(page as string));
  const prevPage = Math.max(1, currentPage - 1);
  const nextPage = Math.max(1, currentPage + 1);
  
  // Query items from database
  const allItems = await fetchTableData(id as Prisma.ModelName); 
  // make an enum that determines the table that is fetched from prisma
  
  
  const totalItems = allItems.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const isDisabled = currentPage === 1 || currentPage === totalPages;

  // Paginate items
  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageItems: {
 id: number;
 manufacturer: string;
 collection: string | null;
 code: string;
 item_description: string | null;
 price: number | null;
 current_stock: number | null;
 new_stock: number | null;
 total: number | null;
 Image_URL: string | null;
}[] = allItems.slice(startIndex, startIndex + itemsPerPage);

  // Format category name for display
  const categoryName = id.split("_").slice(0, -1).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
// id.charAt(0).toUpperCase() + id.slice(1);
  return (
    <main className="max-w-5xl mx-auto px-5 py-12 md:py-16 bg-blue-50 dark:bg-zinc-900 min-h-screen">
     <BackButton fallbackUrl='../'/>
      <div className="flex justify-between gap-4 mb-6 md:flex-row flex-col md:items-end items-start">
        <div>
          <p className="m-0 mb-1.5 dark:text-zinc-100 text-slate-700 text-xs uppercase tracking-widest font-bold">Products</p>
          <h1 className="m-0 text-2xl md:text-4xl lg:text-5xl font-bold">{categoryName}</h1>
        </div>
        <span className="px-3 py-2 rounded-full bg-sky-100 text-sky-900 text-sm font-bold">{totalItems} items</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        
        
        {pageItems.map((item) => (
          <ItemCard key ={item.id} id={item.id} table={id}  collection={item.collection} price = {item.price} code = {item.code}  manufacturer={item.manufacturer} item_description ={item.item_description} current_stock = {item.current_stock}   new_stock = {item.new_stock}  total = {item.total} Image_URL={item.Image_URL} />
        ))}


      </div>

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
    </main>
  );
}

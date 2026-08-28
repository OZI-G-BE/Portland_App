"use client";

import { useMemo, useState } from "react";

const sinkItems = Array.from({ length: 24 }, ( _,index) => ({
  id: index + 1,
  name: `Sink ${index + 1}`,
  category: "Bathroom Fixtures",
  finish: ["Matte Black", "Chrome", "Brushed Nickel", "White"][index % 4],
  price: 190 + (index % 6) * 45,
  size: ["24\"", "30\"", "36\"", "42\""][index % 4],
}));

const itemsPerPage = 6;

export default function SinksPage() {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(sinkItems.length / itemsPerPage);

  const pageItems = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sinkItems.slice(startIndex, startIndex + itemsPerPage);
  }, [currentPage]);

  return (
    <main className="max-w-5xl mx-auto px-5 py-12 md:py-16 bg-blue-50 dark:bg-zinc-900 min-h-screen">
     
      <div className="flex justify-between gap-4 mb-6 md:flex-row flex-col md:items-end items-start">
        <div>
          <p className="m-0 mb-1.5 dark:text-zinc-100 text-slate-700 text-xs uppercase tracking-widest font-bold">Products</p>
          <h1 className="m-0 text-2xl md:text-4xl lg:text-5xl font-bold">Sinks</h1>
        </div>
        <span className="px-3 py-2 rounded-full bg-sky-100 text-sky-900 text-sm font-bold">{sinkItems.length} items</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        
        
        {pageItems.map((item) => (
          <article className="dark:bg-zinc-700 bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow" key={item.id}>
           
           {/* replace with image */}
            <div className="h-42 bg-linear-to-br from-blue-100 to-blue-200 flex items-center justify-center" aria-label={`${item.name} preview`}>
              <div className="w-35 h-28 rounded-t-md rounded-b-3xl bg-linear-to-b from-slate-50 to-blue-100 border-2 border-slate-300 relative shadow-inner" />
            </div>
           {/* replace with image */}


            <div className="p-4">
              <p className="m-0 mb-2 dark:text-zinc-100  text-slate-500 text-xs font-bold uppercase tracking-wide">{item.category}</p>
              <h2 className="m-0 mb-2.5 text-lg font-semibold">{item.name}</h2>
              <div className="flex justify-between gap-3 dark:text-zinc-100 text-slate-600 text-sm mb-4">
                <span>{item.size}</span>
                <span>{item.finish}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <strong className="text-xl">${item.price}</strong>
                <button type="button" className="border-none rounded-lg bg-slate-900 text-white px-3.5 py-2.5 font-bold cursor-pointer hover:bg-slate-800 transition-colors">View details</button>
              </div>
            </div>
          </article>
        ))}


      </div>

      <div className="flex justify-center items-center gap-4 mt-7 md:flex-row flex-col" aria-label="Pagination">
        <button
          type="button"
          onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
          disabled={currentPage === 1}
          className="border-none rounded-lg bg-slate-900 text-white px-3.5 py-2.5 font-bold cursor-pointer hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          Previous
        </button>

        <div className="text-slate-600 dark:text-zinc-100 text-base font-semibold">
          Page {currentPage} of {totalPages}
        </div>

        <button
          type="button"
          onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
          disabled={currentPage === totalPages}
          className="border-none rounded-lg bg-slate-900 text-white px-3.5 py-2.5 font-bold cursor-pointer hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          Next
        </button>
      </div>
    </main>
  );
}

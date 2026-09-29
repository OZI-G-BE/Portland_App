

import { fetchProductById } from '@/components/functions/fetchTable';
import { fetchRelatedProducts } from '@/components/functions/fetchTable';
import ItemCard from '@/components/ItemCard/page';
import ProductView_CS from '../clientSide';
import ProductGallery from '../ProductGallery';
import BackButton from '@/components/BackBtn/page';
import { notFound } from 'next/navigation';

type ItemProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
};


export default async function ProductPage({params}: ItemProps) {
  
  const { id } = await params;
  const itemid = Number(id);

  if (!Number.isInteger(itemid) || itemid < 1) {
    notFound();
  }

  const mainItem = await fetchProductById(itemid);
  if (!mainItem) {
    notFound();
  }
  const { items: relatedProducts } = await fetchRelatedProducts(mainItem.categoryId, mainItem.id);

  return (
    <>
      <BackButton fallbackUrl="../" />
      <main className="mx-auto max-w-7xl px-4 py-10 text-slate-900 dark:text-slate-100 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-2">
          <ProductGallery
            galleryUrls={mainItem.Gallery_URLs}
            alt={`${mainItem.item_description || mainItem.code} product image`}
          />
          <ProductView_CS mainItem={mainItem} productModel="Product" />
        </div>

        {relatedProducts.length > 0 ? (
          <section aria-labelledby="related-products-heading" className="mt-16 border-t border-slate-200 pt-8 dark:border-zinc-700">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-widest text-cyan-800 dark:text-cyan-300">More from this category</p>
                <h2 id="related-products-heading" className="text-2xl font-bold">Related products</h2>
              </div>
              <span className="text-sm text-slate-600 dark:text-zinc-300">{relatedProducts.length} items</span>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <ItemCard key={item.id} id={item.id} collection={item.collection} price={item.price} code={item.code} manufacturer={item.manufacturer.name} item_description={item.item_description} current_stock={item.current_stock} new_stock={item.new_stock} total={item.total} Image_URL={item.Image_URL} Gallery_URLs={item.Gallery_URLs}/>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </>
  );
}
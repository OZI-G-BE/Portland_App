import Link from 'next/link';
import Image from 'next/image';
type  ItemCardProps = {
   id: number | null;
   collection: string | null;
   price: number | null;
   code: string | null;
   manufacturer: string | null;
   item_description: string | null;
   current_stock: number | null;
   new_stock: number | null;
   total: number | null;
  Image_URL: string | null;
  Gallery_URLs: string[] | null;

}

export default function ItemCard({ id , collection,  price,  code,   manufacturer, item_description, current_stock, Image_URL, Gallery_URLs }: ItemCardProps) {

  const isValidUrl = Boolean(Image_URL && Image_URL.trim() !== '' && Image_URL.trim() !== 'undefined');
  const productName = item_description || code || 'Product';

    return (
<article className="dark:bg-zinc-700 bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow" key={id}>
           
            <div className="relative flex h-48 items-center justify-center bg-slate-100 dark:bg-zinc-800" aria-label={`${productName} preview`}>
              {isValidUrl ? (
                <Image src={Image_URL!.trim()} alt={productName} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-contain p-4" />
              ) : (
                <Image src="/no-image.svg" alt={`No image available for ${productName}`} width={160} height={120} />
              )}
            </div>


            <div className="p-4">
              <p className="m-0 mb-2 dark:text-zinc-100  text-slate-500 text-xs font-bold uppercase tracking-wide">{collection}</p>
              <h2 className="m-0 mb-2.5 text-lg font-semibold">{productName}</h2>
              <div className="flex justify-between gap-3 dark:text-zinc-100 text-slate-600 text-sm mb-4">
                <span>{manufacturer}</span>
                <span>{code}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <strong className="text-xl">₦{price?.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                <Link href={id ? `/products/productView/${id}` : '/'} className="rounded-lg bg-slate-900 px-3.5 py-2.5 font-bold text-white transition-colors hover:bg-slate-800">
                  View details
                </Link>
               
              </div>
              <p className={`mt-3 text-sm font-semibold ${(current_stock ?? 0) > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                {(current_stock ?? 0) > 0 ? `${current_stock} in stock` : 'Out of stock'}
              </p>
            </div>
          </article>
    )
     
}
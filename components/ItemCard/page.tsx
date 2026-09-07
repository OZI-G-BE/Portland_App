import Link from 'next/link';
import Image from 'next/image';
type  ItemCardProps = {
  table: string | null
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

}

export default async function ItemCard({ table, id , collection,  price,  code,   manufacturer, item_description , current_stock ,  new_stock ,total, Image_URL  }: ItemCardProps) {

 const isValidUrl = Image_URL && Image_URL !== "undefined" && Image_URL.trim() !== "";
  const displayImage = isValidUrl ? Image_URL.trim() : "https://www.jaquar.com/images/thumbs/0057117_single-lever-basin-mixer-gold-bright-pvd_960.jpeg"; 

    return (
<article className="dark:bg-zinc-700 bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow" key={id}>
           
           {/* replace with image */}
            <div className="h-42 bg-linear-to-br from-blue-100 to-blue-200 flex items-center justify-center" aria-label={`${item_description} preview`}>
             <Image
             src={`${displayImage}`} alt="product" width={100} height={100} />
            </div>
           {/* replace with image */}


            <div className="p-4">
              <p className="m-0 mb-2 dark:text-zinc-100  text-slate-500 text-xs font-bold uppercase tracking-wide">{collection}</p>
              <h2 className="m-0 mb-2.5 text-lg font-semibold">{`${item_description}`}</h2>
              <div className="flex justify-between gap-3 dark:text-zinc-100 text-slate-600 text-sm mb-4">
                <span>{manufacturer}</span>
                <span>{code}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <strong className="text-xl">${price}</strong>
               <Link href={`/products/productView/${code}+${table}+${id}`}
               
               >
               
                <button type="button" className="border-none rounded-lg bg-slate-900 text-white px-3.5 py-2.5 font-bold cursor-pointer hover:bg-slate-800 transition-colors">View details</button>
               </Link>
               
              </div>
            </div>
          </article>
    )
     
}
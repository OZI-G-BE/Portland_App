

import { PrismaClient, Prisma } from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { fetchItemById, fetchTableData } from '@/components/functions/fetchTable';
import Link from 'next/link';
import Image from 'next/image';
import ProductView_CS from '../clientSide';
import BackButton from '@/components/BackBtn/page';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
});

type ItemProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
};


export default async function ProductPage({params}: ItemProps) {
  
  const { id } = await params;
  const item_signatures: string[] = id.split("%2B")
  const itemCode: string = item_signatures[0]
  const table: Prisma.ModelName = item_signatures[1] as Prisma.ModelName
  const itemid: number = +item_signatures[2]
  console.log(item_signatures)
  const mainItem = await fetchItemById(table, itemid); 
  console.log(mainItem)

interface Product {
  id: string;
  name: string;
  price: number;
  item_description: string;
  collection: string;
  manufacturer: string;
  images: string[];
  maxQty: number;
//   colors: string[];

}


const MOCK_PRODUCT: Product = {
    id: 'prod_98723',
    name: mainItem.item_description,
      price: +mainItem.price || 0    ,
      item_description: mainItem.item_description,
      images: [
    mainItem.Image_URL    
      ],
      maxQty: mainItem.current_stock || 0,
    //   colors: ['Charcoal Black', 'Desert Tan', 'Olive Drab'],
    
      collection: "jax",
      manufacturer: "nlue"
    };


  return(<>
  <BackButton fallbackUrl='../'/>
  <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 font-sans text-slate-100">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-10">
  {/* Left Column: Main Product Image */}
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-500 border border-slate-200">
          
          <Image
            src={mainItem.Image_URL || '/placeholder.png'}
            alt={mainItem.item_description || 'Product Image'}
            fill
            priority
            className="object-cover object-center transition-opacity duration-300"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>

        {/* Right Column: Thumbnails, Product Details, and Buying Options */}
        <div className="flex flex-col gap-8">
          {/* Thumbnails */}
          <div className="grid grid-cols-5 gap-4">
            {MOCK_PRODUCT.images.map((img, index) => (
              <button
                key={index}
                // onClick={() => mainItem.Image_URL = img}
                className={`relative aspect-square overflow-hidden rounded-lg bg-slate-100 border-2 transition-all ${
                  mainItem.Image_URL === img ? 'border-indigo-600 scale-[1.02]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <Image
                  src={img}
                  alt={`${MOCK_PRODUCT.name} detail view ${index + 1}`}
                  fill
                  className="object-cover object-center"
                />
              </button>
            ))}
          </div>

          <ProductView_CS
            mainItem={mainItem}
            productModel={table}
          />
        </div>


        
      </div>
  </main>

  </>
  )
}
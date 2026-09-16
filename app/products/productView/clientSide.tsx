"use client";

import { useState } from 'react';
import { addToCart } from '@/app/actions/cart';
// 1. Type Definitions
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

interface MainItem {
  id: number;
  item_description: string | null;
  price: number | null;
  Image_URL: string | null;
  current_stock: number | null;
}

// 2. Mock Product Data



export default function ProductView_CS({
  mainItem,
  productModel,
}: {
  mainItem: MainItem;
productModel: string;
}) {
    

    const MOCK_PRODUCT: Product = {
    id: 'prod_98723',
      name: mainItem.item_description || 'Product',
        price: mainItem.price || 0,
        item_description: mainItem.item_description || 'Product',
      images: [
      mainItem.Image_URL || ''
      ],
      maxQty: mainItem.current_stock || 0,
    //   colors: ['Charcoal Black', 'Desert Tan', 'Olive Drab'],
    
      collection: "jax",
      manufacturer: "nlue"
    };
    
  // 3. State Management

  // use new function in fetchTables.ts to find the exact item using its id rather than its code
  const [product] = useState<Product>(MOCK_PRODUCT);
  const [selectedImage] = useState<string>(
    mainItem.Image_URL || '',
  );
//   const [selectedColor, setSelectedColor] = useState<string>(MOCK_PRODUCT.colors[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  
  // 4. Quantity Handlers
  const incrementQuantity = () => setQuantity((prev) => prev + 1);
  const decrementQuantity = () => setQuantity((prev) => (prev > 1 ? prev - 1 : 1));

  // 5. Add to Cart Handler
  const handleAddToCart = async () => {
    setIsAdding(true);
    setStatusMessage(null);

    try {
      await addToCart({
        productId: String(mainItem.id),
        productModel,
        name: product.name,
        price: product.price,
        image: selectedImage,
        quantity,
      });

      setStatusMessage({ text: `${quantity}x ${product.name} added to cart.`, tone: 'success' });
    } catch (error) {
      console.error('Failed to add item to cart:', error);
      setStatusMessage({
        text: error instanceof Error ? error.message : 'Unable to add this item to the cart.',
        tone: 'error',
      });
    } finally {
      setIsAdding(false);
    }
  };


// set up enums here as well

  return (
    <>
    
     {/* Right Column: Product Details & Buying Options */}
        <div className="flex flex-col justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-4 text-3xl font-semibold text-slate-900 dark:text-slate-100">
              ₦{(product.price * quantity).toFixed(2)}
            </p>
            <p className="mt-6 text-base leading-relaxed text-slate-700 dark:text-slate-100">
              {product.item_description}
            </p>

            {/* Color Picker
            <div className="mt-8">
              <h3 className="text-sm font-medium text-slate-900">Color: <span className="font-normal text-slate-500">{selectedColor}</span></h3>
              <div className="mt-3 flex items-center gap-3">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`rounded-full px-4 py-2 text-xs font-medium border transition-all ${
                      selectedColor === color
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div> */}

          </div>

          {/* Action Row: Quantity & Add to Cart */}
          <div className="mt-10 border-t border-slate-100 pt-8 flex flex-col sm:flex-row gap-4">
            {/* Quantity Selector */}
            <div className="flex items-center justify-between border border-slate-200 rounded-lg p-1 bg-white h-12 w-full sm:w-32 shadow-sm">
              <button
                type="button"
                onClick={decrementQuantity}
                disabled={quantity <= 1}
                className="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:pointer-events-none text-xl font-medium transition-colors"
              >
                &minus;
              </button>
              <span className="font-semibold text-slate-900 w-8 text-center select-none">
                {quantity}
              </span>
              <button
                type="button"
                onClick={incrementQuantity}
                disabled={quantity >= product.maxQty}
                className="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-800 text-xl font-medium transition-colors"
              >
                &#43;
              </button>
            </div>

            {/* Add to Cart Button */}
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAdding}
              className="flex-1 h-12 flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold rounded-lg shadow-sm hover:shadow-md transition-all active:scale-[0.99]"
            >
              {isAdding ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Add to Cart'
              )}
            </button>
          </div>

          <p
            role="status"
            aria-live="polite"
            className={`mt-3 text-sm ${
              statusMessage
                ? statusMessage.tone === 'success'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
                : 'sr-only'
            }`}
          >
            {statusMessage?.text}
          </p>

        </div>
    </>
 
  );
}
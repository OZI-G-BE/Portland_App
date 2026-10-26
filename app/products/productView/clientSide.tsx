"use client";

import { useEffect, useState } from 'react';
import { addToCart } from '@/app/actions/cart';
// 1. Type Definitions
interface MainItem {
  id: number;
  code: string;
  collection: string | null;
  item_description: string | null;
  price: number | null;
  Image_URL: string | null;
  current_stock: number | null;
  manufacturer: { name: string };
}


export default function ProductView_CS({
  mainItem,
  productModel,
}: {
  mainItem: MainItem;
productModel: string;
}) {
    
  const productName = mainItem.item_description || mainItem.code;
  const productPrice = mainItem.price ?? 0;
  const stockCount = mainItem.current_stock ?? 0;
  const hasProductImage = Boolean(mainItem.Image_URL?.trim() && mainItem.Image_URL.trim() !== 'undefined');
  const [selectedImage] = useState<string>(hasProductImage ? mainItem.Image_URL!.trim() : '/no-image.svg');
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetch('/api/wishlist')
      .then(async (response) => {
        if (!response.ok) return;
        const result = (await response.json()) as { productIds?: number[] };
        setIsSaved(result.productIds?.includes(mainItem.id) ?? false);
      })
      .catch(() => undefined);
  }, [mainItem.id]);

  
  // 4. Quantity Handlers
  const incrementQuantity = () => setQuantity((prev) => Math.min(prev + 1, stockCount));
  const decrementQuantity = () => setQuantity((prev) => (prev > 1 ? prev - 1 : 1));

  // 5. Add to Cart Handler
  const handleAddToCart = async () => {
    setIsAdding(true);
    setStatusMessage(null);

    try {
      await addToCart({
        productId: String(mainItem.id),
        productModel,
        name: productName,
        price: productPrice,
        image: selectedImage,
        quantity,
      });

      setStatusMessage({ text: `${quantity}x ${productName} added to your request.`, tone: 'success' });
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

  const handleWishlistToggle = async () => {
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const response = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: mainItem.id }),
      });
      const result = (await response.json()) as { saved?: boolean; error?: string };
      if (!response.ok) throw new Error(result.error || 'Sign in to save products.');
      setIsSaved(result.saved ?? false);
      setStatusMessage({ text: result.saved ? 'Product saved.' : 'Product removed from saved products.', tone: 'success' });
    } catch (error) {
      setStatusMessage({ text: error instanceof Error ? error.message : 'Unable to update saved products.', tone: 'error' });
    } finally {
      setIsSaving(false);
    }
  };


// set up enums here as well

  return (
    <>
    
     {/* Right Column: Product Details & Buying Options */}
        <div className="flex flex-col justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
              {productName}
            </h1>
            <p className="mt-4 text-3xl font-semibold text-slate-900 dark:text-slate-100">
              ₦{(productPrice * quantity).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="mt-6 text-base leading-relaxed text-slate-700 dark:text-slate-100">
              {mainItem.item_description || productName}
            </p>
            <p className={`mt-4 text-sm font-semibold ${stockCount > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
              {stockCount > 0 ? `${stockCount} available to order` : 'Currently unavailable: out of stock'}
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
                disabled={quantity >= stockCount || stockCount === 0}
                className="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-800 text-xl font-medium transition-colors"
              >
                &#43;
              </button>
            </div>

            {/* Add to Request Button */}
            <div className="flex flex-1 gap-3">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAdding || stockCount === 0}
              className="flex-1 h-12 flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold rounded-lg shadow-sm hover:shadow-md transition-all active:scale-[0.99]"
            >
              {isAdding ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                stockCount === 0 ? 'Out of stock' : 'Add to request'
              )}
            </button>
            <button
              type="button"
              onClick={handleWishlistToggle}
              disabled={isSaving}
              aria-pressed={isSaved}
              className="h-12 rounded-lg border border-slate-300 px-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-600 dark:text-slate-100 dark:hover:bg-zinc-800"
            >
              {isSaved ? 'Saved' : 'Save'}
            </button>
            </div>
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
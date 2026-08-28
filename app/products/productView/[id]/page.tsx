"use client";

import React, { useState } from 'react';
import Image from 'next/image';

// 1. Type Definitions
interface Product {
  id: string;
  name: string;
  price: number;
  item_description: string;
  collection: string;
  manufacturer: string;
  images: string[];
  colors: string[];
  sizes: string[];
}

// 2. Mock Product Data
const MOCK_PRODUCT: Product = {
  id: 'prod_98723',
  name: 'Minimalist Leather Backpack',
  price: 149.00,
  item_description: 'A sleek, weather-resistant backpack engineered for the modern commuter. Features a dedicated 16" laptop sleeve, hidden security pockets, and ergonomic padded shoulder straps crafted from premium top-grain leather.',
  images: [
    'https://www.jaquar.com/images/thumbs/0057117_single-lever-basin-mixer-gold-bright-pvd_960.jpeg'
    
  ],
  colors: ['Charcoal Black', 'Desert Tan', 'Olive Drab'],
  sizes: ['Standard (18L)', 'Pro (24L)'],

  collection: "jax",
  manufacturer: "nlue"
};

type ItemProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
};


export default async function ProductPage({params}: ItemProps) {
  // 3. State Management
  const [product] = useState<Product>(MOCK_PRODUCT);
  const [selectedImage, setSelectedImage] = useState<string>(MOCK_PRODUCT.images[0]);
  const [selectedColor, setSelectedColor] = useState<string>(MOCK_PRODUCT.colors[0]);
  const [selectedSize, setSelectedSize] = useState<string>(MOCK_PRODUCT.sizes[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdding, setIsAdding] = useState<boolean>(false);

  
  // 4. Quantity Handlers
  const incrementQuantity = () => setQuantity((prev) => prev + 1);
  const decrementQuantity = () => setQuantity((prev) => (prev > 1 ? prev - 1 : 1));

  // 5. Add to Cart Handler
  const handleAddToCart = async () => {
    setIsAdding(true);
    
    const cartItem = {
        productId: product.id,
        name: product.name,
        price: product.price,
      image: selectedImage,
      color: selectedColor,
      size: selectedSize,
      quantity: quantity,
    };
    
    // Simulate API Call / Cart Context update
    console.log('Item added to cart:', cartItem);
    
    await new Promise((resolve) => setTimeout(resolve, 600)); 
    setIsAdding(false);
    alert(`${quantity}x ${product.name} (${selectedColor} / ${selectedSize}) added to cart!`);
};

const { id } = await params;
const manufacturer: string = id.split("+")[1]
const code: string = id.split("+")[0]

// set up enums here as well

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 font-sans text-slate-100">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-10">
        
        {/* Left Column: Image Gallery */}
        <div className="flex flex-col gap-4">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-500 border border-slate-200">
            <Image
              src={selectedImage}
              alt={product.name}
              fill
              priority
              className="object-cover object-center transition-opacity duration-300"
              sizes="(max-w-7xl) 50vw, 100vw"
            />
          </div>
          {/* Thumbnails */}
          <div className="grid grid-cols-4 gap-4">
            {product.images.map((img, index) => (
              <button
                key={index}
                onClick={() => setSelectedImage(img)}
                className={`relative aspect-square overflow-hidden rounded-lg bg-slate-100 border-2 transition-all ${
                  selectedImage === img ? 'border-indigo-600 scale-[1.02]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <Image
                  src={img}
                  alt={`${product.name} detail view ${index + 1}`}
                  fill
                  className="object-cover object-center"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Product Details & Buying Options */}
        <div className="flex flex-col justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-100 sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-4 text-3xl font-semibold text-slate-100">
              ${(product.price * quantity).toFixed(2)}
            </p>
            <p className="mt-6 text-base leading-relaxed text-slate-100">
              {product.item_description}
            </p>

            {/* Color Picker */}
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
            </div>

            {/* Size Picker */}
            <div className="mt-8">
              <h3 className="text-sm font-medium text-slate-900">Size: <span className="font-normal text-slate-500">{selectedSize}</span></h3>
              <div className="mt-3 flex items-center gap-3">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`rounded-lg px-4 py-2.5 text-sm font-medium border transition-all ${
                      selectedSize === size
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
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

        </div>
      </div>
    </main>
  );
}

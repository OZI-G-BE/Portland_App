'use client';

import Image from 'next/image';
import { useState } from 'react';

export default function ProductGallery({ galleryUrls, alt }: { galleryUrls: string[] | null | undefined; alt: string }) {
  const imageUrls = (galleryUrls ?? [])
    .map((url) => url.trim())
    .filter((url) => url && url !== 'undefined');
  const [selectedImage, setSelectedImage] = useState(imageUrls[0] ?? null);
  const hasImage = Boolean(selectedImage);
  const [isZoomed, setIsZoomed] = useState(false);

  return (
    <section aria-label="Product image gallery">
      <button
        type="button"
        disabled={!hasImage}
        onClick={() => setIsZoomed(true)}
        aria-label={hasImage ? `Zoom in on ${alt}` : 'Product image unavailable'}
        className="relative block aspect-square w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 disabled:cursor-default dark:border-zinc-700 dark:bg-zinc-800"
      >
        {hasImage ? (
          <Image
            src={selectedImage!}
            alt={alt}
            fill
            loading="eager"
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-contain p-5 transition-transform duration-300 hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-3 p-8 text-sm font-semibold text-slate-600 dark:text-zinc-300">
            <Image src="/no-image.svg" alt="" width={192} height={144} loading="eager" />
            No product image available
          </span>
        )}
      </button>

      {imageUrls.length > 0 ? (
        <div className="mt-3 flex gap-3" aria-label="Product image thumbnails">
          {imageUrls.map((imageUrl, index) => (
            <button
              key={`${imageUrl}-${index}`}
              type="button"
              aria-label={`View image ${index + 1} of ${alt}`}
              aria-pressed={selectedImage === imageUrl}
              onClick={() => {
                setSelectedImage(imageUrl);
                setIsZoomed(false);
              }}
              className={`relative aspect-square w-20 overflow-hidden rounded-md border-2 bg-white dark:bg-zinc-800 ${selectedImage === imageUrl ? 'border-cyan-700' : 'border-slate-200 dark:border-zinc-600'}`}
            >
              <Image src={imageUrl} alt="" fill sizes="80px" className="object-contain p-2" />
            </button>
          ))}
        </div>
      ) : null}

      {isZoomed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Zoomed image of ${alt}`}
          onClick={() => setIsZoomed(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setIsZoomed(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-5"
        >
          <button
            type="button"
            autoFocus
            onClick={() => setIsZoomed(false)}
            aria-label="Close zoomed image"
            className="absolute right-5 top-5 z-10 grid size-11 place-items-center rounded-full bg-white text-2xl font-semibold text-slate-900"
          >
            ×
          </button>
          <div className="relative h-[min(85vh,900px)] w-[min(90vw,1100px)]" onClick={(event) => event.stopPropagation()}>
            <Image src={selectedImage!} alt={alt} fill sizes="90vw" className="object-contain" />
          </div>
        </div>
      ) : null}
    </section>
  );
}
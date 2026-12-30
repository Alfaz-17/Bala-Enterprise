'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ImageItem {
  url: string;
  altText?: string;
  caption?: string;
  width?: number;
  height?: number;
}

interface ImageGalleryProps {
  images: ImageItem[];
  title: string;
}

export default function ImageGallery({ images, title }: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeIndex = Math.min(selectedIndex, Math.max(0, images.length - 1));
  const activeImageData = images[activeIndex];

  if (images.length === 0) {
    return (
      <div className="relative h-64 sm:h-96 bg-[#F5F4F0] border border-[#888780]/20 flex items-center justify-center text-muted-foreground text-sm">
        No Image Available
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Image */}
      <div className="relative aspect-[4/3] bg-[#F5F3EE] rounded-md overflow-hidden">
        <Image
          src={activeImageData.url}
          alt={activeImageData.altText || title}
          fill
          sizes="(max-width: 1023px) 100vw, 50vw"
          priority={activeIndex === 0}
          className="object-contain"
        />
        {images.length > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => setSelectedIndex((activeIndex + images.length - 1) % images.length)}
              className="absolute left-2 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-white shadow hover:text-[#a33e1e]">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => setSelectedIndex((activeIndex + 1) % images.length)}
              className="absolute right-2 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-white shadow hover:text-[#a33e1e]">
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="absolute bottom-2 right-2 rounded bg-black/65 px-2 py-1 text-xs text-white" aria-live="polite">{activeIndex + 1} / {images.length}</span>
          </>
        )}
      </div>
      {activeImageData?.caption && <p className="text-xs leading-relaxed text-muted-foreground">{activeImageData.caption}</p>}

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {images.map((img, index) => (
            <button
              key={`${img.url}-${index}`}
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={activeIndex === index}
              onClick={() => setSelectedIndex(index)}
              className={`relative h-16 w-20 border flex-shrink-0 overflow-hidden ${
                activeIndex === index
                  ? 'border-[#D85A30]'
                  : 'border-[#888780]/20 hover:border-[#888780]'
              }`}
            >
              <Image
                src={img.url}
                alt={img.altText || `${title} view ${index + 1}`}
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

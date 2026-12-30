import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ImageIcon } from 'lucide-react';

interface ProductCardProps {
  product: {
    _id: string;
    name: string;
    slug: string;
    modelNumber?: string;
    capacity?: string;
    capacityUnit?: string;
    shortDescription?: string;
    thumbnail?: string;
    thumbnailAlt?: string;
    priceDisplay?: string;
    category?: { name?: string } | string;
  };
}

export default function ProductCard({ product }: ProductCardProps) {
  const capacity = product.capacity && product.capacityUnit && !product.capacity.toLowerCase().includes(product.capacityUnit.toLowerCase())
    ? `${product.capacity} ${product.capacityUnit}` : product.capacity;
  const category = typeof product.category === 'object' ? product.category?.name : undefined;

  return (
    <Link href={`/products/${product.slug}`}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-black/10 bg-white transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D85A30]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F5F3EE] flex items-center justify-center">
        {product.thumbnail ? (
          <Image src={product.thumbnail} alt={product.thumbnailAlt || `${product.name} industrial equipment`} fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-contain p-2 sm:p-4 transition-transform duration-300 group-hover:scale-105" />
        ) : <ImageIcon className="h-8 w-8 text-black/30" aria-label="No product photo available" />}
        {capacity && <span className="absolute left-2 top-2 rounded bg-[#131312] px-2 py-1 text-[10px] font-bold text-white">{capacity}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        {category && <p className="text-xs font-semibold text-[#a33e1e]">{category}</p>}
        <h3 className="font-heading text-sm sm:text-base font-bold leading-snug text-[#131312] group-hover:text-[#a33e1e]">{product.name}</h3>
        <p className="mt-auto text-xs sm:text-sm text-black/65">{product.priceDisplay || 'Price on request'}</p>
        <span className="flex items-center justify-between border-t border-black/10 pt-2 text-xs font-bold text-[#a33e1e]">
          View details <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

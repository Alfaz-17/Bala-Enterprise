import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';

interface ProductCardProps {
  product: {
    _id: string;
    name: string;
    slug: string;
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
  const capacityLabel =
    product.capacity &&
    product.capacityUnit &&
    !product.capacity.toLowerCase().includes(product.capacityUnit.toLowerCase())
      ? `${product.capacity} ${product.capacityUnit}`
      : product.capacity;
  const categoryName =
    typeof product.category === 'object' && product.category?.name
      ? product.category.name
      : 'Heavy Machinery';

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group relative flex flex-col bg-white border border-black/10 hover:border-[#D85A30]/50 hover:shadow-md w-full cursor-pointer transition-all duration-300"
    >
      {/* Capacity Badge */}
      {capacityLabel && (
        <div className="absolute top-2.5 left-2.5 z-20 pointer-events-none">
          <span className="bg-[#131312] text-white text-[10px] font-sans uppercase tracking-wider font-bold px-2 py-0.5 border border-white/10">
            {capacityLabel}
          </span>
        </div>
      )}

      {/* Product Image Container */}
      <div className="relative h-40 sm:h-52 md:h-60 w-full bg-[#FCF6ED] border-b border-black/5 overflow-hidden flex items-center justify-center p-3 sm:p-5 transition-all duration-500">
        {/* Technical Radial Dot Grid Pattern */}
        <div
          className="absolute inset-0 opacity-[0.07] group-hover:opacity-[0.11] transition-opacity duration-500 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(0,0,0,0.5) 1px, transparent 0)',
            backgroundSize: '1.25rem 1.25rem',
          }}
        />

        {/* Ambient Glow Orb */}
        <div className="absolute -top-20 -right-20 h-40 w-40 rounded-full bg-[#D85A30]/10 group-hover:bg-[#D85A30]/20 blur-[50px] transition-all duration-500 pointer-events-none" />

        {(() => {
          const imgUrl =
            product.thumbnail ||
            (() => {
              const name = product.name.toLowerCase();
              if (name.includes('stacker')) return '/Categories_3d/Stacker.png';
              if (name.includes('hoist')) return '/Categories_3d/0a4d7a0d-e724-4c3d-b5e3-d3020ba287bf.png';
              if (name.includes('winch')) return '/Categories_3d/837efcf2-bdd8-4892-8868-267e6b22ca49.png';
              if (name.includes('pallet')) return '/hero_pallet.png';
              if (name.includes('crane') || name.includes('gantry') || name.includes('jib')) {
                return '/Categories_3d/0a4d7a0d-e724-4c3d-b5e3-d3020ba287bf.png';
              }
              return null;
            })();

          if (imgUrl) {
            return (
              <div className="relative w-full h-full transform transition-all duration-500 group-hover:scale-105 will-change-transform">
                <Image
                  src={imgUrl}
                  alt={
                    product.thumbnailAlt ||
                    `${product.name}${capacityLabel ? ` ${capacityLabel}` : ''} industrial equipment`
                  }
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-contain"
                  style={{ mixBlendMode: 'multiply' }}
                />
              </div>
            );
          }

          return (
            <div className="text-zinc-500 text-xs font-medium uppercase tracking-wider font-sans text-center px-2">
              Industrial Equipment
            </div>
          );
        })()}
      </div>

      {/* Typography & Details Container */}
      <div className="flex-1 p-3 sm:p-4 flex flex-col justify-between gap-2.5">
        <div>
          <p className="font-sans text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#D85A30] truncate mb-1">
            {categoryName}
          </p>

          <h3 className="font-heading text-xs sm:text-sm md:text-base font-bold text-[#131312] group-hover:text-[#D85A30] transition-colors leading-snug line-clamp-2">
            {product.name}
          </h3>
        </div>

        <div className="flex items-center justify-between border-t border-black/5 pt-2">
          <span className="text-[11px] sm:text-xs font-sans font-bold text-[#131312]/80 group-hover:text-[#D85A30] transition-colors">
            View Details
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#D85A30] transform group-hover:translate-x-1 transition-transform shrink-0" />
        </div>
      </div>
    </Link>
  );
}

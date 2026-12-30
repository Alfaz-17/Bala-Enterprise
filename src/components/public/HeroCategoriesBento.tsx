import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Layers } from 'lucide-react';

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  imageUrl?: string;
  imageAltText?: string;
  description?: string;
  sortOrder?: number;
}

export default function HeroCategoriesBento({ categories }: { categories: CategoryItem[] }) {
  const sorted = [...categories].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  if (!sorted.length) return null;

  return (
    <section className="bg-[#FAF9F6] py-12 sm:py-16 lg:py-20 border-b border-black/10">
      <div className="section-container">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-tech mb-2 text-[#D85A30]">Equipment catalog</p>
            <h2 className="heading-section font-black text-[#131312]">Browse by category</h2>
            <p className="mt-2 text-sm sm:text-base text-[#131312]/65">Choose a category to see equipment and specifications.</p>
          </div>
          <Link href="/products" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#a33e1e] hover:underline">
            View all products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {sorted.map((category) => (
            <Link key={category._id} href={`/products/category/${category.slug}`}
              className="group flex flex-col overflow-hidden rounded-lg border border-black/10 bg-white transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D85A30]">
              <div className="relative aspect-[5/3] bg-[#F3F0EA] flex items-center justify-center overflow-hidden">
                {category.imageUrl ? (
                  <Image src={category.imageUrl} alt={category.imageAltText || category.name} fill
                    sizes="(max-width: 1023px) 50vw, 25vw" className="object-contain p-2 transition-transform duration-300 group-hover:scale-105" />
                ) : <Layers className="h-9 w-9 text-[#D85A30]/70" aria-hidden="true" />}
              </div>
              <div className="flex flex-1 items-center justify-between gap-2 p-3 sm:p-5">
                <h3 className="font-heading text-sm sm:text-lg font-bold text-[#131312]">{category.name}</h3>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#D85A30]" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

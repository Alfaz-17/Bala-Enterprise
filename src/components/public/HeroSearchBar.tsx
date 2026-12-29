'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search } from 'lucide-react';

interface QuickCategory {
  name: string;
  slug: string;
}

interface HeroSearchBarProps {
  quickCategories?: QuickCategory[];
}

export default function HeroSearchBar({ quickCategories = [] }: HeroSearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/products');
    }
  };

  return (
    <div className="space-y-2.5 pt-2 max-w-lg">
      <form
        onSubmit={handleSubmit}
        className="flex items-stretch bg-white border border-white/20 shadow-xl overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-3.5 flex-1 min-w-0">
          <Search className="h-4 w-4 text-[#D85A30] shrink-0" />
          <input
            type="text"
            aria-label="Search cranes, hoists, or winches"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search hoist, crane, winch, 2 Ton..."
            className="w-full min-h-11 bg-transparent border-none outline-none text-base sm:text-sm text-[#131312] placeholder:text-black/45"
          />
        </div>
        <button
          type="submit"
          className="px-4 sm:px-5 bg-[#D85A30] hover:bg-[#c24a24] text-white text-xs font-bold uppercase tracking-wider transition-colors shrink-0 cursor-pointer"
        >
          Search
        </button>
      </form>

      {quickCategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-white/70 mr-1">Popular:</span>
          {quickCategories.slice(0, 4).map((cat) => (
            <Link
              key={cat.slug}
              href={`/products/category/${cat.slug}`}
              className="px-2.5 py-1 bg-black/45 hover:bg-[#D85A30] border border-white/20 text-[11px] font-medium text-white transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

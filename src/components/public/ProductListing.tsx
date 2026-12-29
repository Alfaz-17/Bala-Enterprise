'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  SlidersHorizontal,
  ChevronRight,
  Search,
  X,
  RotateCcw,
} from 'lucide-react';

import ProductCard from './ProductCard';
import { normalizeModelKey } from '@/lib/search-utils';

interface CategoryData {
  _id: string;
  name: string;
  slug: string;
}

interface ProductData {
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
  category?: { _id?: string; name?: string; slug?: string } | string;
}

interface ProductListingProps {
  categories: CategoryData[];
  initialProducts: ProductData[];
  initialCategory?: string;
  initialSearch?: string;
  initialPage?: number;
}

export default function ProductListing({
  categories,
  initialProducts,
  initialCategory = '',
  initialSearch = '',
  initialPage = 1,
}: ProductListingProps) {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get('category') ?? initialCategory;
  const urlSearch = searchParams.get('search') ?? initialSearch;

  const [activeCategory, setActiveCategory] = useState<string>(urlCategory || '');
  const [searchQuery, setSearchQuery] = useState<string>(urlSearch || '');
  const [syncedUrlState, setSyncedUrlState] = useState({
    category: urlCategory || '',
    search: urlSearch || '',
  });
  const [currentPage, setCurrentPage] = useState(Math.max(1, initialPage));
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const ITEMS_PER_PAGE = 9;

  // Keep local filter state synced when external navigation changes URL params
  if (
    syncedUrlState.category !== (urlCategory || '') ||
    syncedUrlState.search !== (urlSearch || '')
  ) {
    setSyncedUrlState({ category: urlCategory || '', search: urlSearch || '' });
    setActiveCategory(urlCategory || '');
    setSearchQuery(urlSearch || '');
    setCurrentPage(1);
  }

  const syncUrlParams = (nextCategory: string, nextSearch: string) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (nextCategory) params.set('category', nextCategory);
    if (nextSearch.trim()) params.set('search', nextSearch.trim());
    const qs = params.toString();
    const nextUrl = qs ? `/products?${qs}` : '/products';
    window.history.replaceState(null, '', nextUrl);
  };

  // Count products per category for helpful sidebar/drawer badges
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const prod of initialProducts) {
      const catSlug =
        typeof prod.category === 'object' && prod.category?.slug
          ? prod.category.slug
          : '';
      if (catSlug) {
        counts.set(catSlug, (counts.get(catSlug) || 0) + 1);
      }
    }
    return counts;
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialProducts.filter((prod) => {
      const catObj =
        prod.category && typeof prod.category === 'object' ? prod.category : undefined;
      const catSlug = catObj?.slug || '';
      const catName = catObj?.name || '';

      if (activeCategory && catSlug !== activeCategory) {
        return false;
      }

      if (q) {
        const haystack = [
          prod.name,
          prod.modelNumber,
          prod.capacity,
          prod.capacityUnit,
          prod.shortDescription,
          catName,
        ]
          .filter(Boolean)
          .join(' ');
        const normHaystack = normalizeModelKey(haystack);
        const normQuery = normalizeModelKey(q);
        if (
          !haystack.toLowerCase().includes(q) &&
          !(normQuery.length >= 2 && normHaystack.includes(normQuery))
        ) {
          return false;
        }
      }

      return true;
    });
  }, [initialProducts, activeCategory, searchQuery]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const activeCategoryName =
    categories.find((c) => c.slug === activeCategory)?.name || activeCategory;

  function handleCategorySelect(slug: string) {
    setActiveCategory(slug);
    setCurrentPage(1);
    syncUrlParams(slug, searchQuery);
    setMobileFilterOpen(false);
  }

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    setCurrentPage(1);
    syncUrlParams(activeCategory, val);
  }

  function handleResetAll() {
    setActiveCategory('');
    setSearchQuery('');
    setCurrentPage(1);
    syncUrlParams('', '');
  }

  const renderCategoryButtons = () => (
    <div className="flex flex-col gap-1.5">
      <Link
        href="/products"
        onClick={() => {
          setActiveCategory('');
          setCurrentPage(1);
          setMobileFilterOpen(false);
        }}
        className={`w-full px-4 py-3 text-left font-sans text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-between cursor-pointer ${
          activeCategory === ''
            ? 'bg-[#131312] text-white border-l-4 border-[#D85A30]'
            : 'text-[#131312]/80 hover:bg-[#FAF9F6] hover:text-[#D85A30]'
        }`}
      >
        <span>All Equipment ({initialProducts.length})</span>
        <ChevronRight
          className={`w-3.5 h-3.5 ${activeCategory === '' ? 'text-[#D85A30]' : 'opacity-0'}`}
        />
      </Link>

      {categories.map((cat) => {
        const isActive = activeCategory === cat.slug;
        const count = categoryCounts.get(cat.slug) || 0;
        return (
          <Link
            key={cat._id}
            href={`/products/category/${cat.slug}`}
            onClick={() => setMobileFilterOpen(false)}
            className={`w-full px-4 py-3 text-left font-sans text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-between cursor-pointer ${
              isActive
                ? 'bg-[#131312] text-white border-l-4 border-[#D85A30]'
                : 'text-[#131312]/80 hover:bg-[#FAF9F6] hover:text-[#D85A30]'
            }`}
          >
            <span className="truncate pr-2">
              {cat.name} <span className="opacity-60 font-normal">({count})</span>
            </span>
            <ChevronRight
              className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#D85A30]' : 'opacity-0'}`}
            />
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-10">
      {/* Desktop Sidebar Filters */}
      <aside className="hidden lg:block space-y-4">
        <div className="flex items-center gap-3 border-b border-black/10 pb-3">
          <SlidersHorizontal className="h-4 w-4 text-[#D85A30]" />
          <h2 className="label-tech !text-xs !text-[#131312]">
            Filter by Category
          </h2>
        </div>

        <div className="bg-white p-3 border border-black/10 shadow-sm sticky top-28">
          {renderCategoryButtons()}
        </div>
      </aside>

      {/* Main Catalog Area (Search + Active Chips + Grid) */}
      <div className="lg:col-span-3 space-y-5">
        {/* Top Search & Mobile Filter Row (Aarfa-Marine style) */}
        <div className="grid grid-cols-[48px_minmax(0,1fr)] lg:grid-cols-1 gap-2.5 sm:gap-3 items-center">
          {/* Mobile Filter Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            aria-label="Open category filters"
            className="lg:hidden h-12 w-12 bg-white border border-black/15 flex items-center justify-center text-[#131312] hover:border-[#D85A30] hover:text-[#D85A30] shadow-xs transition-colors relative"
          >
            <SlidersHorizontal className="h-5 w-5" />
            {activeCategory && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#D85A30]" />
            )}
          </button>

          {/* Search Input */}
          <div className="flex items-center gap-2.5 bg-white border border-black/15 px-3.5 h-12 focus-within:border-[#D85A30] focus-within:shadow-sm transition-all">
            <Search className="h-4 w-4 text-[#D85A30] shrink-0" />
            <input
              type="text"
              aria-label="Search products"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search crane, hoist, winch, stacker, capacity (e.g. 2 Ton)..."
              className="w-full bg-transparent border-none outline-none text-base text-[#131312] placeholder:text-black/45"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => handleSearchChange('')}
                className="p-1.5 text-black/50 hover:text-[#D85A30] transition-colors shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Quick Scrollable Category Pills (Crawlable Links) */}
        <div className="flex lg:hidden gap-2 overflow-x-auto pb-1 no-scrollbar">
          <Link
            href="/products"
            onClick={() => {
              setActiveCategory('');
              setCurrentPage(1);
            }}
            className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider whitespace-nowrap border transition-colors shrink-0 ${
              activeCategory === ''
                ? 'bg-[#131312] text-white border-[#131312]'
                : 'bg-white text-[#131312] border-black/15'
            }`}
          >
            All ({initialProducts.length})
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat._id}
              href={`/products/category/${cat.slug}`}
              className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider whitespace-nowrap border transition-colors shrink-0 ${
                activeCategory === cat.slug
                  ? 'bg-[#131312] text-white border-[#131312]'
                  : 'bg-white text-[#131312] border-black/15'
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {/* Active Filters & Result Count Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-black/10">
          <p className="text-xs sm:text-sm font-medium text-[#131312]/75">
            Showing <strong className="text-[#131312]">{filteredProducts.length}</strong>{' '}
            {filteredProducts.length === 1 ? 'product' : 'products'}
            {totalPages > 1 && ` · Page ${safePage} of ${totalPages}`}
          </p>

          {(activeCategory || searchQuery.trim()) && (
            <div className="flex flex-wrap items-center gap-2">
              {activeCategory && (
                <button
                  type="button"
                  onClick={() => handleCategorySelect('')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#131312] text-white text-xs font-semibold cursor-pointer"
                >
                  <span>{activeCategoryName}</span>
                  <X className="h-3.5 w-3.5 text-[#D85A30]" />
                </button>
              )}
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-black/20 text-[#131312] text-xs font-semibold cursor-pointer"
                >
                  <span>Search: &ldquo;{searchQuery.trim()}&rdquo;</span>
                  <X className="h-3.5 w-3.5 text-[#D85A30]" />
                </button>
              )}
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-bold text-[#D85A30] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          )}
        </div>

        {/* Grid or Empty State */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 px-6 bg-white border border-dashed border-black/20 space-y-4">
            <p className="font-heading text-base sm:text-lg font-bold text-[#131312]">
              No matching equipment found
            </p>
            <p className="text-xs sm:text-sm text-[#131312]/70 max-w-md mx-auto">
              Try a shorter keyword like &ldquo;hoist&rdquo;, &ldquo;winch&rdquo;, or &ldquo;stacker&rdquo;, or ask our factory team for custom sizes.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-11 px-5 py-2.5 border border-black/20 bg-[#FAF9F6] text-xs font-bold uppercase tracking-wider text-[#131312] hover:border-[#D85A30] cursor-pointer"
              >
                Clear Search &amp; Filters
              </button>
              <Link
                href={`/contact${
                  searchQuery.trim()
                    ? `?product=${encodeURIComponent(searchQuery.trim())}`
                    : activeCategory
                      ? `?category=${encodeURIComponent(activeCategory)}`
                      : ''
                }`}
                className="min-h-11 px-5 py-2.5 bg-[#D85A30] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#c24a24] inline-flex items-center"
              >
                Request Custom Quote
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
              {paginatedProducts.map((prod) => (
                <ProductCard key={prod._id} product={prod} />
              ))}
            </div>

            {/* Crawlable Pagination Controls */}
            {totalPages > 1 && (
              <nav aria-label="Catalog pagination" className="flex flex-wrap items-center justify-center gap-2 pt-6 border-t border-black/10">
                {(() => {
                  const buildPageHref = (pageNum: number) => {
                    const params = new URLSearchParams();
                    if (activeCategory) params.set('category', activeCategory);
                    if (searchQuery.trim()) params.set('search', searchQuery.trim());
                    if (pageNum > 1) params.set('page', String(pageNum));
                    const qs = params.toString();
                    return qs ? `/products?${qs}` : '/products';
                  };
                  return (
                    <>
                      {safePage > 1 ? (
                        <Link
                          href={buildPageHref(safePage - 1)}
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentPage(safePage - 1);
                            window.history.replaceState(null, '', buildPageHref(safePage - 1));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="min-h-10 px-4 py-2 bg-white border border-black/15 text-xs font-sans font-bold uppercase tracking-wider text-[#131312] hover:bg-[#FAF9F6] hover:text-[#D85A30] transition-colors inline-flex items-center"
                        >
                          Previous
                        </Link>
                      ) : (
                        <span className="min-h-10 px-4 py-2 bg-white border border-black/15 text-xs font-sans font-bold uppercase tracking-wider text-[#131312] opacity-40 inline-flex items-center cursor-not-allowed">
                          Previous
                        </span>
                      )}

                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <Link
                          key={pageNum}
                          href={buildPageHref(pageNum)}
                          aria-current={safePage === pageNum ? 'page' : undefined}
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentPage(pageNum);
                            window.history.replaceState(null, '', buildPageHref(pageNum));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-10 h-10 flex items-center justify-center text-xs font-sans font-bold transition-all ${
                            safePage === pageNum
                              ? 'bg-[#131312] text-white border-b-2 border-[#D85A30]'
                              : 'bg-white border border-black/15 text-[#131312] hover:bg-[#FAF9F6] hover:text-[#D85A30]'
                          }`}
                        >
                          {pageNum}
                        </Link>
                      ))}

                      {safePage < totalPages ? (
                        <Link
                          href={buildPageHref(safePage + 1)}
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentPage(safePage + 1);
                            window.history.replaceState(null, '', buildPageHref(safePage + 1));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="min-h-10 px-4 py-2 bg-white border border-black/15 text-xs font-sans font-bold uppercase tracking-wider text-[#131312] hover:bg-[#FAF9F6] hover:text-[#D85A30] transition-colors inline-flex items-center"
                        >
                          Next
                        </Link>
                      ) : (
                        <span className="min-h-10 px-4 py-2 bg-white border border-black/15 text-xs font-sans font-bold uppercase tracking-wider text-[#131312] opacity-40 inline-flex items-center cursor-not-allowed">
                          Next
                        </span>
                      )}
                    </>
                  );
                })()}
              </nav>
            )}
          </div>
        )}
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter equipment categories"
          className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-xs lg:hidden flex"
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="w-[300px] max-w-[85vw] bg-white h-full p-5 overflow-y-auto shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#D85A30]" />
                <h2 className="font-heading text-sm font-black uppercase text-[#131312]">
                  Select Category
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFilterOpen(false)}
                className="w-9 h-9 flex items-center justify-center text-[#131312]/70 hover:text-[#D85A30]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderCategoryButtons()}
          </div>
        </div>
      )}
    </div>
  );
}

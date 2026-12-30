'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { Menu, X, Phone, Mail, MapPin, ChevronDown, Search, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { trackEmailClick, trackPhoneClick } from '@/lib/analytics';
import { useOptionalQuickEnquiry } from '@/components/public/QuickEnquiryProvider';
import {
  buildPublicSiteInfo,
  stripPrivateSiteInfo,
  type PublicCategoryNavItem,
  type PublicLayoutSiteInfo,
} from '@/lib/site-config';

const links = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Products', href: '/products' },
  { label: 'Factory Photos', href: '/projects' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact Us', href: '/contact' },
];

interface SearchProductResult {
  _id: string;
  name: string;
  slug: string;
  capacity?: string;
  capacityUnit?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
  category?: { name?: string; slug?: string } | string;
}

interface HeaderProps {
  initialSiteInfo?: PublicLayoutSiteInfo;
  initialCategories?: PublicCategoryNavItem[];
}

export default function Header({ initialSiteInfo, initialCategories }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const quickEnquiry = useOptionalQuickEnquiry();
  const [isOpen, setIsOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [isProductsExpanded, setIsProductsExpanded] = useState(false);
  const [categories, setCategories] = useState<PublicCategoryNavItem[]>(
    initialCategories || []
  );
  const [isScrolled, setIsScrolled] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchProductResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [siteInfo, setSiteInfo] = useState<PublicLayoutSiteInfo>(
    () => initialSiteInfo || stripPrivateSiteInfo(buildPublicSiteInfo({}))
  );
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSiteInfo) return;
    fetch('/api/settings')
      .then((res) => res.json())
      .then((json) => {
        if (json.data) {
          setSiteInfo(stripPrivateSiteInfo(buildPublicSiteInfo(json.data)));
        }
      })
      .catch(() => {});
  }, [initialSiteInfo]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const inDesktop = searchContainerRef.current?.contains(target);
      const inMobile = mobileSearchContainerRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setShowResults(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowResults(false);
        setMobileSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      const timer = setTimeout(() => {
        mobileSearchInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [mobileSearchOpen]);

  const updateSearchQuery = (nextVal: string) => {
    setSearchQuery(nextVal);
    if (!nextVal.trim()) {
      setSearchResults([]);
      setIsSearching(false);
    } else {
      setShowResults(true);
    }
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return;
    }
    let cancelled = false;
    const delayDebounce = setTimeout(() => {
      setIsSearching(true);
      fetch(`/api/products?search=${encodeURIComponent(trimmed)}&limit=6`)
        .then((res) => res.json())
        .then((json) => {
          if (!cancelled && json.success && json.data) {
            setSearchResults(json.data.data || []);
          }
          if (!cancelled) setIsSearching(false);
        })
        .catch((err) => {
          console.error(err);
          if (!cancelled) setIsSearching(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(delayDebounce);
    };
  }, [searchQuery]);

  const matchingCategories = searchQuery.trim()
    ? categories
        .filter((cat) =>
          cat.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
        )
        .slice(0, 3)
    : [];

  const navigateToSearch = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setShowResults(false);
    setMobileSearchOpen(false);
    setIsOpen(false);
    router.push(`/products?search=${encodeURIComponent(trimmed)}`);
  };

  const handleSearchSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigateToSearch();
    }
  };

  const isHome = pathname === '/';

  useEffect(() => {
    if (initialCategories) return;
    fetch('/api/categories')
      .then((res) => res.json())
      .then((json) => {
        if (json.data) {
          setCategories(json.data);
        }
      })
      .catch((err) => console.error('Failed to fetch categories in header:', err));
  }, [initialCategories]);

  useEffect(() => {
    if (!isHome) {
      return;
    }

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    const rafId = window.requestAnimationFrame(handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, [isHome]);

  const effectiveScrolled = !isHome || isScrolled;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const isTransparent = isHome && !effectiveScrolled && !isOpen && !mobileSearchOpen;

  const renderSearchResultsDropdown = (isMobileDropdown = false) => {
    if (!showResults || !searchQuery.trim()) return null;

    return (
      <div
        className={`${
          isMobileDropdown
            ? 'mt-2 w-full'
            : 'absolute right-0 top-full mt-2 w-80 lg:w-96'
        } bg-white text-[#131312] border border-black/15 shadow-2xl z-[100] overflow-hidden`}
      >
        {matchingCategories.length > 0 && (
          <div className="px-3 py-2 bg-[#FAF9F6] border-b border-black/10">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#131312]/60 mb-1.5">
              Matching Categories
            </p>
            <div className="flex flex-wrap gap-1.5">
              {matchingCategories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/products/category/${cat.slug}`}
                  onClick={() => {
                    setShowResults(false);
                    setMobileSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="px-2.5 py-1 bg-white border border-black/15 text-[11px] font-bold text-[#131312] hover:border-[#D85A30] hover:text-[#D85A30] transition-colors cursor-pointer"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {isSearching ? (
          <div className="px-4 py-4 text-center text-[#131312]/60 text-xs font-medium">
            Searching equipment...
          </div>
        ) : searchResults.length > 0 ? (
          <div className="divide-y divide-black/10 max-h-80 overflow-y-auto">
            {searchResults.map((product) => {
              const catName =
                typeof product.category === 'object' && product.category?.name
                  ? product.category.name
                  : '';
              const capText =
                product.capacity &&
                product.capacityUnit &&
                !product.capacity
                  .toLowerCase()
                  .includes(product.capacityUnit.toLowerCase())
                  ? `${product.capacity} ${product.capacityUnit}`
                  : product.capacity;

              return (
                <Link
                  key={product._id}
                  href={`/products/${product.slug}`}
                  onClick={() => {
                    setShowResults(false);
                    setMobileSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF9F6] transition-colors flex items-center gap-3 cursor-pointer"
                >
                  {product.thumbnail ? (
                    <div className="relative w-10 h-10 bg-[#FCF6ED] overflow-hidden shrink-0 border border-black/10">
                      <Image
                        src={product.thumbnail}
                        alt={
                          product.thumbnailAlt ||
                          `${product.name} industrial equipment`
                        }
                        fill
                        sizes="40px"
                        className="object-contain p-0.5"
                      />
                    </div>
                  ) : (
                    <div className="w-10 h-10 bg-[#FAF9F6] border border-black/10 flex items-center justify-center shrink-0">
                      <Search className="h-4 w-4 text-[#131312]/40" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#131312] truncate">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-[#131312]/65 truncate mt-0.5">
                      {[catName, capText].filter(Boolean).join(' · ') || 'Material Handling Equipment'}
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#D85A30] shrink-0" />
                </Link>
              );
            })}
            <button
              type="button"
              onClick={navigateToSearch}
              className="w-full text-center px-4 py-2.5 text-xs font-bold text-white bg-[#131312] hover:bg-[#D85A30] transition-colors cursor-pointer"
            >
              View all results for &ldquo;{searchQuery.trim()}&rdquo; →
            </button>
          </div>
        ) : (
          <div className="px-4 py-4 text-center space-y-2">
            <p className="text-xs text-[#131312]/65">
              No matching equipment found for &ldquo;{searchQuery.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                const q = searchQuery.trim();
                setShowResults(false);
                setMobileSearchOpen(false);
                router.push(`/contact?product=${encodeURIComponent(q)}`);
              }}
              className="text-xs font-bold text-[#D85A30] hover:underline cursor-pointer"
            >
              Ask our team about &ldquo;{searchQuery.trim()}&rdquo; →
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <header
      className={`${
        isHome
          ? isScrolled || mobileSearchOpen
            ? 'fixed top-0 left-0 bg-[#F7EBDD] shadow-[0_4px_20px_rgba(0,0,0,0.06)] border-b border-black/10'
            : 'absolute top-0 left-0 bg-transparent border-b border-transparent'
          : 'sticky top-0 bg-[#F7EBDD] shadow-[0_4px_20px_rgba(0,0,0,0.06)] border-b border-black/10'
      } w-full transition-all duration-300 z-50`}
    >
      {/* Top Info Bar (Shown on scroll / inner pages) */}
      {(effectiveScrolled || mobileSearchOpen) && (
        <div className="bg-[#1A1A18] text-[#888780] text-[11px] py-1.5 border-b border-white/5 w-full relative z-50">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex justify-between items-center gap-3">
            <div className="flex items-center gap-2 sm:gap-5 min-w-0">
              <span className="hidden sm:inline font-medium tracking-wide">
                ISO 9001:2015 Certified Manufacturer
              </span>
              <span className="flex items-center gap-1.5 text-white/85 font-medium truncate">
                <MapPin className="h-3 w-3 text-[#D85A30] shrink-0" />
                <span className="truncate">Bhavnagar GIDC, Gujarat</span>
              </span>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <a
                href={`tel:${siteInfo.phone}`}
                onClick={() =>
                  trackPhoneClick({ phone: siteInfo.phone, sourcePage: 'header-topbar' })
                }
                className="flex items-center gap-1.5 hover:text-[#D85A30] transition-colors text-white/90 font-medium"
              >
                <Phone className="h-3 w-3 text-[#D85A30]" />
                <span>{siteInfo.phoneDisplay}</span>
              </a>
              <a
                href={`mailto:${siteInfo.email}`}
                onClick={() =>
                  trackEmailClick({ email: siteInfo.email, sourcePage: 'header-topbar' })
                }
                className="hidden min-[540px]:flex items-center gap-1.5 hover:text-[#D85A30] transition-colors text-white/85 font-medium"
              >
                <Mail className="h-3 w-3 text-[#D85A30]" />
                <span>{siteInfo.email}</span>
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 sm:h-20 md:h-24 gap-2">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <div
              className={`relative h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 transition-transform group-hover:scale-105 duration-300 ${
                isTransparent
                  ? 'filter drop-shadow-[0_2px_8px_rgba(255,255,255,0.18)] brightness-110'
                  : ''
              }`}
            >
              <Image
                src="/logo.webp"
                alt="Bala Enterprise Logo"
                fill
                priority
                sizes="(max-width: 768px) 64px, 80px"
                className="object-contain"
              />
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center space-x-3 lg:space-x-5 xl:space-x-6 h-full shrink-0">
            {links.map((link) => {
              if (link.label === 'Products') {
                return (
                  <div
                    key={link.href}
                    className="relative group/dropdown h-full flex items-center"
                  >
                    <Link
                      href={link.href}
                      className={`py-2 text-xs font-bold uppercase tracking-wider transition-colors duration-200 flex items-center gap-1 ${
                        isActive(link.href)
                          ? 'text-primary'
                          : isTransparent
                            ? 'text-white hover:text-primary drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'
                            : 'text-[#1A1A18] hover:text-primary'
                      }`}
                    >
                      <span>{link.label}</span>
                      <ChevronDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover/dropdown:rotate-180 text-current" />
                    </Link>
                    {isActive(link.href) && (
                      <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full" />
                    )}
                    {/* Hover Dropdown */}
                    <div className="absolute top-[85%] left-0 w-64 max-h-[65vh] overflow-y-auto bg-[#1A1A18] border border-white/10 rounded-md shadow-xl hidden group-hover/dropdown:block group-focus-within/dropdown:block z-50 py-2">
                      <Link
                        href="/products"
                        className="block px-4 py-2.5 text-xs font-bold text-white/70 hover:text-primary uppercase tracking-wider border-b border-white/10"
                      >
                        All Products
                      </Link>
                      <Link
                        href="/eot-cranes"
                        className="block px-4 py-2 text-xs font-bold text-[#D85A30] hover:text-white transition-colors border-b border-white/10"
                      >
                        EOT Cranes (1T – 50T)
                      </Link>
                      {categories.map((cat) => (
                        <Link
                          key={cat.slug}
                          href={`/products/category/${cat.slug}`}
                          className="block px-4 py-2 text-xs font-semibold text-white/85 hover:text-primary transition-colors"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative py-2 text-xs font-bold uppercase tracking-wider transition-colors duration-200 whitespace-nowrap ${
                    isActive(link.href)
                      ? 'text-primary'
                      : isTransparent
                        ? 'text-white hover:text-primary drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]'
                        : 'text-[#1A1A18] hover:text-primary'
                  }`}
                >
                  {link.label}
                  {isActive(link.href) && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop/Tablet Search + CTA + Verified Badges */}
          <div className="hidden md:flex items-center gap-2 lg:gap-2.5 shrink-0">
            {/* Search Bar with Live Typeahead (visible md+) */}
            <div ref={searchContainerRef} className="relative">
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-300 ${
                  isTransparent
                    ? 'bg-white/15 border-white/30 text-white focus-within:bg-white focus-within:text-[#1A1A18] focus-within:border-[#D85A30]'
                    : 'bg-white/85 border-black/15 text-[#1A1A18] focus-within:bg-white focus-within:border-[#D85A30] focus-within:shadow-md'
                }`}
              >
                <Search className="h-3.5 w-3.5 opacity-70 shrink-0" />
                <input
                  type="text"
                  aria-label="Search equipment"
                  placeholder="Search cranes, hoists..."
                  value={searchQuery}
                  onChange={(e) => updateSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (searchQuery.trim()) setShowResults(true);
                  }}
                  onKeyDown={handleSearchSubmit}
                  className="bg-transparent border-none outline-none !text-xs font-sans placeholder:text-current placeholder:opacity-70 transition-all duration-300 w-32 lg:w-40 focus:w-44 lg:focus:w-52 text-current"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => updateSearchQuery('')}
                    className="p-0.5 hover:opacity-100 opacity-70 transition-opacity shrink-0 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {renderSearchResultsDropdown(false)}
            </div>

            <button
              type="button"
              onClick={() => {
                if (quickEnquiry) {
                  quickEnquiry.openQuickEnquiry();
                } else {
                  router.push('/contact');
                }
              }}
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#D85A30] px-4 text-xs font-bold text-white hover:bg-[#b84724] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D85A30] cursor-pointer"
            >
              Get Price Quote
            </button>
          </div>

          {/* Mobile Action Buttons: Search + Menu */}
          <div className="md:hidden flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((prev) => !prev);
                setShowResults(Boolean(searchQuery.trim()));
              }}
              className={`min-h-11 min-w-11 inline-flex items-center justify-center focus:outline-none transition-colors ${
                isTransparent
                  ? 'text-white hover:text-primary'
                  : 'text-[#1A1A18] hover:text-primary'
              }`}
              aria-label="Search products"
              aria-expanded={mobileSearchOpen}
            >
              {mobileSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setIsOpen(!isOpen);
              }}
              className={`min-h-11 min-w-11 inline-flex items-center justify-center focus:outline-none transition-colors ${
                isTransparent
                  ? 'text-white hover:text-primary'
                  : 'text-[#1A1A18] hover:text-primary'
              }`}
              aria-label="Toggle Menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Quick Search Bar (slides open right beneath header bar) */}
        {mobileSearchOpen && (
          <div
            ref={mobileSearchContainerRef}
            className="md:hidden pb-3 pt-1 border-t border-black/10"
          >
            <div className="flex items-center gap-2 bg-white border border-black/20 px-3 py-2 focus-within:border-[#D85A30]">
              <Search className="h-4 w-4 text-[#D85A30] shrink-0" />
              <input
                ref={mobileSearchInputRef}
                type="text"
                aria-label="Search machinery"
                placeholder="Search crane, hoist, winch, 2 Ton..."
                value={searchQuery}
                onChange={(e) => updateSearchQuery(e.target.value)}
                onFocus={() => {
                  if (searchQuery.trim()) setShowResults(true);
                }}
                onKeyDown={handleSearchSubmit}
                className="flex-1 bg-transparent border-none outline-none text-base text-[#131312] placeholder:text-black/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => updateSearchQuery('')}
                  aria-label="Clear search"
                  className="p-1 text-black/50 hover:text-black"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {renderSearchResultsDropdown(true)}
          </div>
        )}
      </div>

      {/* Mobile Drawer (Sidebar) Overlay */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-xs z-50 transition-opacity duration-300 md:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsOpen(false)}
      />

      {/* Mobile Drawer (Sidebar) Content */}
      <div
        className={`fixed top-0 right-0 bottom-0 w-[300px] max-w-[85vw] bg-[#131312] border-l border-white/10 z-55 flex flex-col transition-transform duration-300 ease-out md:hidden ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <span className="font-heading text-xs font-black uppercase tracking-widest text-white/60">
            Menu
          </span>
          <button
            type="button"
            aria-label="Close Menu"
            onClick={() => setIsOpen(false)}
            className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-[#D85A30] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Navigation Links */}
        <div className="flex-1 overflow-y-auto py-4 px-5 space-y-1.5">
          {/* Drawer Search Bar */}
          <div className="mb-4">
            <div className="flex items-center gap-2 px-3 py-2.5 bg-white/10 border border-white/15 text-white">
              <Search className="h-4 w-4 opacity-70 text-white shrink-0" />
              <input
                type="text"
                placeholder="Search equipment..."
                value={searchQuery}
                onChange={(e) => updateSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    navigateToSearch();
                  }
                }}
                className="bg-transparent border-none outline-none text-base font-sans placeholder:text-white/50 text-white w-full"
              />
            </div>
          </div>

          {links.map((link) => {
            if (link.label === 'Products') {
              return (
                <div key={link.href} className="border-b border-white/10 pb-2">
                  <div className="flex items-center justify-between">
                    <Link
                      href={link.href}
                      onClick={() => setIsOpen(false)}
                      className={`block flex-1 py-3 text-sm font-sans font-bold uppercase tracking-wider transition-colors ${
                        isActive(link.href)
                          ? 'text-[#D85A30]'
                          : 'text-white/85 hover:text-[#D85A30]'
                      }`}
                    >
                      {link.label}
                    </Link>
                    <button
                      type="button"
                      aria-label="Expand product categories"
                      onClick={() => setIsProductsExpanded(!isProductsExpanded)}
                      className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-[#D85A30] transition-transform duration-300"
                      style={{
                        transform: isProductsExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Category Dropdown inside Mobile Sidebar */}
                  <div
                    className={`pl-4 border-l border-white/15 ml-2 space-y-1 overflow-hidden transition-all duration-300 ${
                      isProductsExpanded ? 'max-h-[500px] opacity-100 py-1' : 'max-h-0 opacity-0'
                    }`}
                  >
                    <Link
                      href="/products"
                      onClick={() => setIsOpen(false)}
                      className="block py-2 text-xs font-bold text-white/60 hover:text-[#D85A30] uppercase tracking-wider"
                    >
                      All Products
                    </Link>
                    <Link
                      href="/eot-cranes"
                      onClick={() => setIsOpen(false)}
                      className="block py-2 text-xs font-bold text-[#D85A30] hover:text-white transition-colors"
                    >
                      EOT Cranes (1T – 50T)
                    </Link>
                    {categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/products/category/${cat.slug}`}
                        onClick={() => setIsOpen(false)}
                        className="block py-2 text-xs font-semibold text-white/85 hover:text-[#D85A30] transition-colors"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`block py-3 text-sm font-sans font-bold uppercase tracking-wider border-b border-white/10 transition-colors ${
                  isActive(link.href)
                    ? 'text-[#D85A30]'
                    : 'text-white/85 hover:text-[#D85A30]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          {/* Clear Get Price Quote CTA inside mobile drawer */}
          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (quickEnquiry) {
                  quickEnquiry.openQuickEnquiry();
                } else {
                  router.push('/contact');
                }
              }}
              className="w-full min-h-12 flex items-center justify-center bg-[#D85A30] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors cursor-pointer"
            >
              Get Price Quote
            </button>
          </div>
        </div>

        {/* Drawer Footer with Official Logos & Socials */}
        <div className="p-5 border-t border-white/10 bg-black/30 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <a
              href={siteInfo.indiamartUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="h-10 bg-white flex items-center justify-center rounded-sm overflow-hidden border border-white/10"
            >
              <Image
                src="/indiamart.webp"
                alt="IndiaMART"
                width={100}
                height={28}
                className="h-7 w-auto object-contain scale-110"
              />
            </a>
            <a
              href={siteInfo.tradeindiaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="h-10 bg-white flex items-center justify-center rounded-sm overflow-hidden border border-white/10"
            >
              <Image
                src="/tradeindia.webp"
                alt="TradeIndia"
                width={100}
                height={28}
                className="h-7 w-auto object-contain scale-110"
              />
            </a>
          </div>

          {(siteInfo.youtubeUrl || siteInfo.instagramUrl || siteInfo.linkedinUrl) && (
            <div className="flex flex-wrap gap-2 text-center">
              {siteInfo.youtubeUrl && (
                <a
                  href={siteInfo.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 min-w-[90px] py-2.5 bg-[#FF0000] text-white text-[10px] font-sans font-black uppercase tracking-wider rounded-sm flex items-center justify-center gap-1"
                >
                  <span>YouTube</span>
                </a>
              )}
              {siteInfo.instagramUrl && (
                <a
                  href={siteInfo.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 min-w-[90px] py-2.5 bg-gradient-to-r from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white text-[10px] font-sans font-black uppercase tracking-wider rounded-sm flex items-center justify-center gap-1"
                >
                  <span>Instagram</span>
                </a>
              )}
              {siteInfo.linkedinUrl && (
                <a
                  href={siteInfo.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 min-w-[90px] py-2.5 bg-[#0A66C2] text-white text-[10px] font-sans font-black uppercase tracking-wider rounded-sm flex items-center justify-center gap-1.5"
                >
                  <span>LinkedIn</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Glowing Golden-Orange Bottom Border Line */}
      <div
        className={`h-[2.5px] w-full bg-gradient-to-r from-[#D85A30] via-[#FFB800] to-[#D85A30] shadow-[0_1px_8px_rgba(216,90,48,0.25)] transition-opacity duration-300 ${
          isTransparent ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </header>
  );
}

import { publicProductImageFilter } from '@/lib/product-images';
import { Suspense } from 'react';
import { connectToDatabase } from '@/lib/mongoose';
import { Category } from '@/models/Category';
import { Product } from '@/models/Product';
import { ProductImage } from '@/models/ProductImage';
import ProductListing from '@/components/public/ProductListing';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SITE_URL } from '@/lib/site-config';
import { getCategorySeoProfile } from '@/lib/catalog-seo';
import { buildPageSeoTitle, buildSafeCategorySeoDescription } from '@/lib/seo';

interface ProductsPageProps {
  searchParams: Promise<{ category?: string; search?: string; page?: string }>;
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const { category, search, page } = await searchParams;
  const trimmedSearch = search?.trim();
  const pageNum = Math.max(1, parseInt(page || '1', 10) || 1);

  if (trimmedSearch) {
    const title = `Search: "${trimmedSearch}" | Industrial Cranes & Hoists Catalog`;
    const description = `Internal catalog search results for "${trimmedSearch}" at Bala Enterprise.`;
    return {
      title,
      description,
      robots: {
        index: false,
        follow: true,
      },
      alternates: {
        canonical: '/products',
      },
      openGraph: {
        title,
        description,
        url: `${SITE_URL}/products`,
        type: 'website',
      },
    };
  }

  if (category) {
    await connectToDatabase();
    const categoryDoc = await Category.findOne({
      slug: category,
      status: 'active',
    })
      .select('name slug description seoTitle seoDescription intro')
      .lean();

    if (!categoryDoc) {
      notFound();
    }

    const profile = getCategorySeoProfile(categoryDoc);
    const title = buildPageSeoTitle(profile.seoTitle);
    const description = buildSafeCategorySeoDescription(profile.h1, profile.seoDescription);

    return {
      title,
      description,
      alternates: {
        canonical: `/products/category/${categoryDoc.slug}`,
      },
      openGraph: {
        title,
        description,
        url: `${SITE_URL}/products`,
        type: 'website',
      },
    };
  }

  const defaultTitle =
    pageNum > 1
      ? `Cranes, Hoists & Material Handling Gear - Page ${pageNum} | Bala Enterprise`
      : 'Cranes, Hoists & Material Handling Gear | Bala Enterprise';
  const defaultDescription =
    'Browse EOT crane equipment, wire rope hoists, electric winches, hand lift pallet trucks, manual stackers, and material handling products by Bala Enterprise.';

  return {
    title: defaultTitle,
    description: defaultDescription,
    alternates: {
      canonical: pageNum > 1 ? `/products?page=${pageNum}` : '/products',
    },
    openGraph: {
      title: defaultTitle,
      description: defaultDescription,
      url: `${SITE_URL}/products`,
      type: 'website',
    },
  };
}

async function getProductsCatalogData(categorySlug?: string) {
  await connectToDatabase();

  const categories = await Category.find({ status: 'active' })
    .sort({ sortOrder: 1 })
    .lean();

  if (categorySlug) {
    const categoryDoc = await Category.findOne({
      slug: categorySlug,
      status: 'active',
    }).lean();
    if (!categoryDoc) {
      return {
        categoryNotFound: true,
        categories: [],
        products: [],
      };
    }
  }

  const products = await Product.find({ status: 'active' })
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .lean();

  // Load best available thumbnail per product (primary first, fallback by sortOrder)
  const productIds = products.map((p) => p._id);
  const thumbnails = await ProductImage.find({
    ...publicProductImageFilter,
    product: { $in: productIds },
  })
    .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1 })
    .select('product url altText')
    .lean();

  const thumbMap = new Map<string, (typeof thumbnails)[number]>();
  for (const t of thumbnails) {
    const key = String(t.product);
    if (!thumbMap.has(key)) thumbMap.set(key, t);
  }

  const mappedProducts = products.map((p) => ({
    ...p,
    _id: String(p._id),
    category:
      p.category && typeof p.category === 'object'
        ? {
            _id: String((p.category as { _id?: unknown })._id),
            name: (p.category as { name?: string }).name,
            slug: (p.category as { slug?: string }).slug,
          }
        : String(p.category),
    thumbnail: thumbMap.get(String(p._id))?.url || undefined,
    thumbnailAlt: thumbMap.get(String(p._id))?.altText || `${p.name}${p.capacity ? ` ${p.capacity}${p.capacityUnit && !p.capacity.toLowerCase().includes(p.capacityUnit.toLowerCase()) ? ` ${p.capacityUnit}` : ''}` : ''} industrial equipment`,
  }));

  return {
    categoryNotFound: false,
    categories: categories.map((c) => ({
      _id: String(c._id),
      name: c.name,
      slug: c.slug,
    })),
    products: mappedProducts,
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const { category, search, page } = await searchParams;
  const initialPage = Math.max(1, parseInt(page || '1', 10) || 1);
  const { categoryNotFound, categories, products } =
    await getProductsCatalogData(category);

  if (categoryNotFound) {
    notFound();
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://www.balaenterprise.in',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: 'https://www.balaenterprise.in/products',
      },
    ],
  };

  return (
    <div className="bg-[#F7EBDD] min-h-screen text-[#131312] relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {/* Engineering blueprint dot grid */}
      <div 
        className="absolute inset-0 opacity-40 pointer-events-none" 
        style={{ 
          backgroundImage: 'radial-gradient(circle at 2px 2px, #E5E4DE 1px, transparent 0)', 
          backgroundSize: '20px 20px' 
        }} 
      />

      {/* Page Header */}
      <div className="relative bg-[#1A1A18] text-white overflow-hidden py-12 sm:py-16 md:py-20 border-b border-[#2A2A28]">
        {/* Dot pattern overlay inside header */}
        <div 
          className="absolute inset-0 opacity-15 pointer-events-none z-10" 
          style={{ 
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', 
            backgroundSize: '20px 20px' 
          }} 
        />
        
        {/* Side-by-side skewed image on desktop, subtle background on mobile */}
        <div className="absolute top-0 right-0 h-full w-full sm:w-[45%] lg:w-[50%] bg-[#1A1A18] sm:origin-top-right sm:transform sm:skew-x-[-15deg] sm:translate-x-[10%] z-0 overflow-hidden sm:border-l sm:border-white/10">
          <div className="absolute inset-0 sm:transform sm:skew-x-[15deg] sm:-translate-x-[10%] w-full sm:w-[130%] h-full">
            <Image
              src="/Image_from_internet/pexels-cmrcn-29224588.jpg"
              alt="Bala Enterprise Products Catalog"
              fill
              priority
              className="object-cover object-center opacity-25 sm:opacity-70 hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-[#D85A30]/25 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1A1A18] via-[#1A1A18]/75 sm:via-[#1A1A18]/40 to-transparent" />
          </div>
        </div>
        
        <div className="section-container relative z-10 w-full">
          <div className="max-w-full sm:max-w-[58%] lg:max-w-[60%] space-y-2 sm:space-y-3">
            <p className="label-tech text-[#D85A30] block">
              Equipment Catalog
            </p>
            <h1 className="heading-display uppercase text-white font-black">
              Products <span className="text-[#D85A30] italic font-medium">Catalog.</span>
            </h1>
            <p className="body-text text-white/85 max-w-xl text-xs sm:text-sm leading-relaxed">
              Search EOT crane equipment, wire rope hoists, hoist winches, hand lift stackers &amp; pallet trucks — and request a fast price quote.
            </p>
          </div>
        </div>
      </div>

      {/* Product Listing Main Catalog Area */}
      <div className="section-container py-10 sm:py-14 lg:py-16 relative z-10 space-y-8">
        {categories.length > 0 && !search && (
          <nav aria-label="Equipment categories directory" className="border border-black/10 bg-white/95 p-4 sm:p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="label-tech !text-[#131312]">Browse by Equipment Category</h2>
              <span className="text-xs text-[#131312]/60">Specs, price guidance &amp; buying tips</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/eot-cranes"
                className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider border bg-[#D85A30] text-white border-[#D85A30] hover:bg-[#c24a24] transition-colors"
              >
                EOT Cranes (1T – 50T)
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  href={`/products/category/${cat.slug}`}
                  className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                    category === cat.slug
                      ? 'bg-[#131312] text-white border-[#131312]'
                      : 'bg-[#FAF9F6] text-[#131312] border-black/10 hover:border-[#D85A30] hover:text-[#D85A30]'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </nav>
        )}
        <Suspense fallback={<div className="py-12 text-center text-sm text-[#131312]/60">Loading products...</div>}>
          <ProductListing
            categories={categories}
            initialProducts={products}
            initialCategory={category || ''}
            initialSearch={search || ''}
            initialPage={initialPage}
          />
        </Suspense>

        {/* SSR Complete Product & Category Index (Guarantees zero orphan products in initial HTML) */}
        {categories.length > 0 && products.length > 0 && (
          <nav
            aria-label="Complete product and category index"
            className="border-t border-black/10 pt-10 space-y-6"
          >
            <div>
              <p className="label-tech text-[#D85A30]">Direct Equipment Directory</p>
              <h2 className="heading-section font-black uppercase mt-1">
                All Categories &amp; Models ({products.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((cat) => {
                const catProducts = products.filter(
                  (p) =>
                    typeof p.category === 'object' &&
                    p.category &&
                    'slug' in p.category &&
                    p.category.slug === cat.slug
                );
                if (catProducts.length === 0) return null;
                return (
                  <div
                    key={cat._id}
                    className="bg-white border border-black/10 p-5 space-y-3 shadow-xs"
                  >
                    <h3 className="font-heading text-sm font-black uppercase border-b border-black/10 pb-2 flex items-center justify-between gap-2">
                      <Link
                        href={`/products/category/${cat.slug}`}
                        className="text-[#131312] hover:text-[#D85A30] transition-colors"
                      >
                        {cat.name}
                      </Link>
                      <span className="text-[11px] font-sans font-semibold text-muted-foreground">
                        {catProducts.length}
                      </span>
                    </h3>
                    <ul className="space-y-1.5 text-xs">
                      {catProducts.map((prod) => (
                        <li key={prod._id}>
                          <Link
                            href={`/products/${prod.slug}`}
                            className="text-[#131312]/80 hover:text-[#D85A30] hover:underline leading-snug block"
                          >
                            {prod.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

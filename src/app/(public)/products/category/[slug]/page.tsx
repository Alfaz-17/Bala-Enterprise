import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectToDatabase } from '@/lib/mongoose';
import { buildPublicSiteInfo, SITE_URL, toAbsoluteUrl } from '@/lib/site-config';
import { getSiteSettingsMap } from '@/lib/site-data.server';
import { Category } from '@/models/Category';
import { Product } from '@/models/Product';
import { ProductImage } from '@/models/ProductImage';
import ProductCard from '@/components/public/ProductCard';
import TrackedLink from '@/components/analytics/TrackedLink';
import { buildPageSeoTitle, buildSafeCategorySeoDescription, safeJsonLd } from '@/lib/seo';
import {
  buildProductSeoEnrichment,
  getCategorySeoProfile,
} from '@/lib/catalog-seo';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getCategoryPageData(slug: string) {
  await connectToDatabase();
  const category = await Category.findOne({ slug, status: 'active' }).lean();
  if (!category) return null;

  const products = await Product.find({ category: category._id, status: 'active' })
    .select(
      'name slug modelNumber capacity capacityUnit span shortDescription priceDisplay priceMin powerSource usageApplication minOrderQuantity manufacturerType specifications featured'
    )
    .sort({ featured: -1, createdAt: -1 })
    .lean();

  const productIds = products.map((product) => product._id);
  const images = productIds.length
    ? await ProductImage.find({ product: { $in: productIds } })
        .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1 })
        .select('product url altText')
        .lean()
    : [];

  const imageByProduct = new Map<string, (typeof images)[number]>();
  for (const image of images) {
    const pid = String(image.product);
    if (!imageByProduct.has(pid)) {
      imageByProduct.set(pid, image);
    }
  }

  return {
    category,
    products: products.map((product) => {
      const image = imageByProduct.get(String(product._id));
      const enriched = buildProductSeoEnrichment({
        ...product,
        category: { name: category.name, slug: category.slug },
      });
      return {
        ...product,
        _id: String(product._id),
        category: { name: category.name, slug: category.slug },
        thumbnail: image?.url,
        thumbnailAlt:
          image?.altText ||
          `${enriched.cleanName}${enriched.capacityLabel ? ` ${enriched.capacityLabel}` : ''} industrial equipment from Bala Enterprise`,
        cleanCapacity: enriched.capacityLabel,
        powerSource: enriched.powerSource,
      };
    }),
  };
}

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryPageData(slug);
  if (!data) {
    return {
      title: 'Category Not Found | Bala Enterprise',
      robots: { index: false, follow: false },
    };
  }

  const { category, products } = data;
  const profile = getCategorySeoProfile(category);
  const title = buildPageSeoTitle(profile.seoTitle);

  const fallbackDesc =
    products.length > 0
      ? `${profile.seoDescription}`
      : `Explore ${category.name} from Bala Enterprise, Bhavnagar, Gujarat.`;
  const description = buildSafeCategorySeoDescription(profile.h1, fallbackDesc);
  const image = category.imageUrl ? toAbsoluteUrl(category.imageUrl) : null;
  const url = `${SITE_URL}/products/category/${category.slug}`;

  return {
    title,
    description,
    keywords: [
      category.name,
      `${category.name} price`,
      `${category.name} price in India`,
      `${category.name} manufacturer Bhavnagar`,
      `${category.name} supplier Gujarat`,
      'Bala Enterprise',
      'Material handling equipment India',
    ],
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | Bala Enterprise`,
      description,
      url,
      siteName: 'Bala Enterprise',
      type: 'website',
      images: image
        ? [
            {
              url: image,
              alt: category.imageAltText || `${category.name} equipment from Bala Enterprise`,
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Bala Enterprise`,
      description,
      images: image
        ? [
            {
              url: image,
              alt: category.imageAltText || `${category.name} equipment from Bala Enterprise`,
            },
          ]
        : undefined,
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getCategoryPageData(slug);
  if (!data) notFound();

  const { category, products } = data;
  const profile = getCategorySeoProfile(category);
  const siteInfo = buildPublicSiteInfo(await getSiteSettingsMap());
  const pageUrl = `${SITE_URL}/products/category/${category.slug}`;
  const imageUrl = category.imageUrl ? toAbsoluteUrl(category.imageUrl) : null;

  const capacitiesList = Array.from(
    new Set(products.map((p) => p.cleanCapacity).filter(Boolean))
  ).slice(0, 6);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Products', item: `${SITE_URL}/products` },
      { '@type': 'ListItem', position: 3, name: category.name, item: pageUrl },
    ],
  };

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: profile.h1,
    description: profile.seoDescription,
    url: pageUrl,
    ...(imageUrl ? { image: imageUrl } : {}),
    about: {
      '@type': 'Thing',
      name: category.name,
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${SITE_URL}/products/${product.slug}`,
        name: product.name,
      })),
    },
  };

  const relatedCategories = await Category.find({
    status: 'active',
    _id: { $ne: category._id },
  })
    .select('name slug')
    .sort({ sortOrder: 1 })
    .limit(9)
    .lean();

  const faqSchema = profile.faqs.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: profile.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  const whatsappUrl = `https://wa.me/${siteInfo.whatsapp}?text=${encodeURIComponent(
    `Hello Bala Enterprise, please share prices and specifications for ${category.name} (${pageUrl}).`
  )}`;

  const introParagraphs = profile.intro.split(/\n+/).filter(Boolean);

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#131312]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }}
        />
      )}

      {/* 01. CATEGORY HERO */}
      <section className="bg-[#131312] text-white border-b border-white/10">
        <div className="section-container py-7 sm:py-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 text-xs uppercase tracking-wider text-white/60"
          >
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <span className="mx-2">/</span>
            <Link href="/products" className="hover:text-white">
              Products
            </Link>
            <span className="mx-2">/</span>
            <span aria-current="page" className="text-white">
              {category.name}
            </span>
          </nav>

          <div className="grid gap-8 md:grid-cols-[1fr_340px] items-center">
            <div>
              <p className="label-tech text-[#D85A30]">
                Bala Enterprise · Bhavnagar, Gujarat · GST Registered Manufacturer &amp; Supplier
              </p>
              <h1 className="font-heading mt-2 text-3xl sm:text-4xl lg:text-5xl leading-tight font-black">{profile.h1}</h1>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  {products.length} {products.length === 1 ? 'Model Available' : 'Active Models'}
                </span>
                {profile.keySpecs['Capacity Range'] && (
                  <span className="bg-[#D85A30]/20 border border-[#D85A30]/40 text-[#ffb094] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                    Range: {profile.keySpecs['Capacity Range']}
                  </span>
                )}
                <span className="bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  Pan-India Dispatch
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#category-products" className="inline-flex min-h-11 items-center rounded-md bg-white px-5 py-3 text-sm font-bold text-[#131312] hover:bg-[#FAF9F6]">
                  Browse products ↓
                </a>
                <Link
                  href={`/contact?category=${encodeURIComponent(category.slug)}`}
                  className="bg-[#D85A30] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c24a24] transition-colors"
                >
                  Request {category.name} Quote
                </Link>
                <TrackedLink
                  href={whatsappUrl}
                  trackingType="whatsapp"
                  trackingSource={`category:${category.slug}`}
                  trackingProductName={category.name}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-white/30 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/15 transition-colors"
                >
                  WhatsApp Sales Desk
                </TrackedLink>
                <TrackedLink
                  href={`tel:${siteInfo.phone}`}
                  trackingType="phone"
                  trackingSource={`category:${category.slug}`}
                  trackingPhone={siteInfo.phone}
                  className="border border-white/20 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white/85 hover:text-white transition-colors"
                >
                  Call {siteInfo.phoneDisplay}
                </TrackedLink>
              </div>
            </div>

            {imageUrl && (
              <div className="relative aspect-[4/3] overflow-hidden border border-white/10 bg-white/5 p-3">
                <Image
                  src={imageUrl}
                  alt={category.imageAltText || `${profile.h1} by Bala Enterprise`}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 340px"
                  className="object-contain"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <nav aria-label="Category page sections" className="border-b border-black/10 bg-white">
        <div className="section-container flex flex-wrap gap-x-5 gap-y-1 py-2 text-sm font-semibold">
          <a href="#category-products" className="py-2 hover:text-[#a33e1e]">Products</a>
          <a href="#buying-guide" className="py-2 hover:text-[#a33e1e]">Buying guide</a>
          {profile.faqs.length > 0 && <a href="#category-faqs" className="py-2 hover:text-[#a33e1e]">FAQs</a>}
        </div>
      </nav>

      {/* 03. CATEGORY PRODUCT CATALOG GRID */}
      <section id="category-products" className="section-container scroll-mt-24 py-8 sm:py-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-4">
          <div>
            <p className="label-tech text-[#D85A30]">Complete Model Range</p>
            <h2 className="heading-section font-black">{category.name} Products &amp; Models</h2>
          </div>
          {capacitiesList.length > 0 && (
            <p className="text-xs sm:text-sm text-muted-foreground">
              Available ratings: {capacitiesList.join(' · ')}
            </p>
          )}
        </div>

        {products.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <p className="border border-black/10 bg-white p-6 text-sm text-muted-foreground">
            Products in this category are being updated. Contact our sales team for current availability and pricing.
          </p>
        )}

        {/* 04. INDIAMART-STYLE MODEL & PRICE COMPARISON MATRIX */}
        {products.length > 0 && (
          <section className="mt-12 border-t border-black/10 pt-10">
            <div className="mb-5">
              <p className="label-tech text-[#D85A30]">Price &amp; Capacity Matrix</p>
              <h2 className="heading-section font-black">
                {category.name} Models, Specifications &amp; Price Guidance
              </h2>
            </div>
            <div className="overflow-x-auto border border-black/10 bg-white shadow-sm">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#131312] text-white uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Equipment / Model</th>
                    <th className="px-4 py-3">Model No.</th>
                    <th className="px-4 py-3">Rated Capacity</th>
                    <th className="px-4 py-3">Power / Operation</th>
                    <th className="px-4 py-3">Price Guidance</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {products.map((product, index) => (
                    <tr
                      key={product._id}
                      className={index % 2 === 0 ? 'bg-[#FAF9F6]' : 'bg-white'}
                    >
                      <td className="px-4 py-3 font-semibold">
                        <Link
                          href={`/products/${product.slug}`}
                          className="text-[#131312] hover:text-[#D85A30] underline-offset-4 hover:underline"
                        >
                          {product.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {product.modelNumber || '—'}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {product.cleanCapacity || 'Standard'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{product.powerSource}</td>
                      <td className="px-4 py-3 font-bold text-[#131312]">
                        {product.priceDisplay || 'Price on Request'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Link
                          href={`/products/${product.slug}`}
                          className="inline-block bg-[#D85A30] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#c24a24]"
                        >
                          View &amp; Quote
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 05. BUYING GUIDE & INDUSTRIAL APPLICATIONS */}
        <section id="buying-guide" className="scroll-mt-24 mt-12 border-t border-black/10 pt-8">
          <h2 className="heading-section font-black mb-4">About {category.name}</h2>
          <div className="mb-6 max-w-4xl space-y-3 text-sm sm:text-base leading-relaxed text-[#131312]/80">
            {introParagraphs.map((para, idx) => <p key={idx}>{para}</p>)}
          </div>
          <dl className="mb-6 grid grid-cols-2 gap-4 rounded-lg border border-black/10 bg-white p-4 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(profile.keySpecs).map(([label, val]) => (
              <div key={label} className="border-l-2 border-[#D85A30] pl-3 py-1">
                <dt className="text-xs font-semibold text-black/60">{label}</dt>
                <dd className="mt-1 text-sm font-bold text-[#131312]">{val}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-6 md:grid-cols-2">
          <div className="border border-black/10 bg-white p-6">
            <p className="label-tech text-[#D85A30]">Engineering Selection Guide</p>
            <h2 className="font-heading text-xl font-black mt-1 mb-4">
              How to Choose the Right {category.name}
            </h2>
            <ol className="list-decimal pl-5 space-y-2.5 text-sm leading-relaxed text-[#131312]/80">
              {profile.buyingGuide.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ol>
          </div>

          <div className="border border-black/10 bg-white p-6 flex flex-col justify-between">
            <div>
              <p className="label-tech text-[#D85A30]">Where Used</p>
              <h2 className="font-heading text-xl font-black mt-1 mb-4">
                Industrial Applications &amp; Supply Terms
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed text-[#131312]/80">
                {profile.applications.map((app) => (
                  <li key={app}>{app}</li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-black/10 pt-4 text-xs text-muted-foreground space-y-1">
              <p>
                <strong className="text-[#131312]">GST Invoice:</strong> Registered GSTIN 24AIVPM3595R2Z1 (Full Input Tax Credit)
              </p>
              <p>
                <strong className="text-[#131312]">Factory Dispatch:</strong> Plot No 28 A 5, Opp. Alang House Gali, Bhavnagar - 360041, Gujarat
              </p>
            </div>
          </div>
          </div>
        </section>

        {/* 06. CATEGORY FAQS */}
        {profile.faqs.length > 0 && (
          <section id="category-faqs" className="scroll-mt-24 mt-12 border-t border-black/10 pt-8">
            <p className="label-tech text-[#D85A30]">Buyer Questions Answered</p>
            <h2 className="heading-section font-black mt-1 mb-5">
              {category.name} Frequently Asked Questions
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {profile.faqs.map((faq) => (
                <article key={faq.question} className="border border-black/10 bg-white p-5">
                  <h3 className="font-bold text-sm text-[#131312]">{faq.question}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 07. RELATED CATEGORIES */}
        {relatedCategories.length > 0 && (
          <nav
            aria-label="Related product categories"
            className="mt-10 border-t border-black/10 pt-8"
          >
            <h2 className="heading-section font-black mb-4">Explore Other Equipment Categories</h2>
            <div className="flex flex-wrap gap-3">
              {relatedCategories.map((item) => (
                <Link
                  key={String(item._id)}
                  href={`/products/category/${item.slug}`}
                  className="border border-black/10 bg-white px-4 py-2 text-sm font-medium hover:border-[#D85A30] hover:text-[#D85A30] transition-colors"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </nav>
        )}

        {/* 08. QUOTATION CTA */}
        <div className="mt-10 border border-black/10 bg-[#131312] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-heading text-xl font-bold">
              Need help sizing {category.name.toLowerCase()} for your factory?
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75">
              Share required load capacity, lift height, power phase (220V/415V or manual), and delivery location with our Bhavnagar sales team for a fast GST quotation.
            </p>
          </div>
          <Link
            href={`/contact?category=${encodeURIComponent(category.slug)}`}
            className="shrink-0 inline-flex justify-center bg-[#D85A30] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c24a24] transition-colors"
          >
            Request Quotation
          </Link>
        </div>
      </section>
    </main>
  );
}

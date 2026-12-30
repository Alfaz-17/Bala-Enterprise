import { connectToDatabase } from '@/lib/mongoose';
import { Category } from '@/models/Category';
import { Product } from '@/models/Product';
import { ProductImage } from '@/models/ProductImage';
import ImageGallery from '@/components/public/ImageGallery';
import ProductCard from '@/components/public/ProductCard';
import ProductQuoteModal from '@/components/public/ProductQuoteModal';
import TrackedLink from '@/components/analytics/TrackedLink';
import EnquiryForm from '@/components/public/EnquiryForm';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { buildPublicSiteInfo, SITE_URL, toAbsoluteUrl } from '@/lib/site-config';
import { getSiteSettingsMap } from '@/lib/site-data.server';
import { buildPageSeoTitle, buildSafeProductSeoDescription, safeJsonLd } from '@/lib/seo';
import { buildProductSeoEnrichment, extractYouTubeEmbedUrl } from '@/lib/catalog-seo';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getProductDetails(slug: string) {
  await connectToDatabase();

  const product = await Product.findOne({ slug, status: 'active' })
    .populate('category', 'name slug')
    .lean();

  if (!product) return null;

  const images = await ProductImage.find({ product: product._id })
    .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1 })
    .select('url isPrimary altText caption imageType width height')
    .lean();

  const usedAltTexts = new Set<string>();
  const enrichment = buildProductSeoEnrichment(product);

  const populatedCategory =
    product.category && typeof product.category === 'object' && 'name' in product.category
      ? (product.category as unknown as { _id: unknown; name: string; slug: string })
      : undefined;

  return {
    ...product,
    _id: String(product._id),
    category: populatedCategory
      ? {
          name: populatedCategory.name,
          slug: populatedCategory.slug,
          _id: String(populatedCategory._id),
        }
      : undefined,
    images: images.map((img, index) => {
      const storedAlt = img.altText?.trim();
      const isGenericAlt =
        !storedAlt || storedAlt.toLowerCase() === product.name.trim().toLowerCase();
      const candidateAlt = isGenericAlt ? img.caption?.trim() : storedAlt;
      const isDuplicateAlt = candidateAlt && usedAltTexts.has(candidateAlt.toLowerCase());
      const altText =
        candidateAlt && !isDuplicateAlt
          ? candidateAlt
          : `${enrichment.h1} photo ${index + 1} - Bala Enterprise Bhavnagar`;
      usedAltTexts.add(altText.toLowerCase());

      return {
        url: img.url,
        isPrimary: img.isPrimary,
        altText,
        caption: img.caption,
        imageType: img.imageType,
        width: img.width,
        height: img.height,
      };
    }),
  };
}

async function getProductRedirect(slug: string) {
  await connectToDatabase();
  return Product.findOne({
    $or: [
      { slug, redirectToSlug: { $exists: true, $ne: '' } },
      { redirectFromSlugs: slug },
    ],
  })
    .select('slug redirectToSlug')
    .lean();
}

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetails(slug);

  if (!product) {
    const redirectProduct = await getProductRedirect(slug);
    if (redirectProduct) {
      permanentRedirect(`/products/${redirectProduct.redirectToSlug || redirectProduct.slug}`);
    }
    return {
      title: 'Equipment Not Found | Bala Enterprise',
      robots: { index: false, follow: false },
    };
  }

  const seo = buildProductSeoEnrichment(product);
  const title = buildPageSeoTitle(seo.seoTitle);
  const description = buildSafeProductSeoDescription(seo.h1, seo.seoDescription);
  const imageUrls =
    product.images?.map((img, index) => ({
      url: img.url,
      alt:
        img.altText ||
        img.caption ||
        `${seo.h1} image ${index + 1} from Bala Enterprise, Bhavnagar`,
    })) || [];
  const canonicalUrl = `${SITE_URL}/products/${product.slug}`;

  const keywords = Array.from(
    new Set(
      [
        seo.primaryKeyword,
        ...seo.supportingKeywords,
        seo.cleanName,
        product.modelNumber,
        product.category?.name,
        'Bala Enterprise Bhavnagar',
      ].filter((item): item is string => Boolean(item))
    )
  );

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${title} | Bala Enterprise`,
      description,
      images: imageUrls,
      type: 'website',
      url: canonicalUrl,
      siteName: 'Bala Enterprise',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Bala Enterprise`,
      description,
      images: imageUrls[0] ? [{ url: imageUrls[0].url, alt: imageUrls[0].alt }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductDetails(slug);

  if (!product) {
    const redirectProduct = await getProductRedirect(slug);
    if (redirectProduct) {
      permanentRedirect(`/products/${redirectProduct.redirectToSlug || redirectProduct.slug}`);
    }
    notFound();
  }

  const siteInfo = buildPublicSiteInfo(await getSiteSettingsMap());
  const seo = buildProductSeoEnrichment(product);

  const selectedRelatedIds = Array.isArray(product.relatedProductIds)
    ? product.relatedProductIds
    : [];

  const [[rawRelatedProducts, rawComparisonSiblings], allCategories] = await Promise.all([
    product.category?._id
      ? Promise.all([
          Product.find({
            status: 'active',
            _id: selectedRelatedIds.length ? { $in: selectedRelatedIds } : { $ne: product._id },
            ...(selectedRelatedIds.length ? {} : { category: product.category._id }),
          })
            .select('name slug capacity capacityUnit priceDisplay modelNumber')
            .sort({ featured: -1, createdAt: -1 })
            .limit(4)
            .lean(),
          Product.find({
            status: 'active',
            category: product.category._id,
            _id: { $ne: product._id },
          })
            .select('name slug modelNumber capacity capacityUnit priceDisplay powerSource specifications')
            .sort({ featured: -1, createdAt: -1 })
            .limit(24)
            .lean(),
        ])
      : Promise.resolve([[], []] as [any[], any[]]),
    Category.find({ status: 'active' }).sort({ sortOrder: 1 }).select('_id name slug').lean(),
  ]);

  const relatedIds = rawRelatedProducts.map((p) => p._id);
  const relatedImages = relatedIds.length
    ? await ProductImage.find({ product: { $in: relatedIds } })
        .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1 })
        .select('product url altText')
        .lean()
    : [];
  const relatedThumbMap = new Map<string, (typeof relatedImages)[number]>();
  for (const img of relatedImages) {
    const key = String(img.product);
    if (!relatedThumbMap.has(key)) relatedThumbMap.set(key, img);
  }

  const relatedProducts = rawRelatedProducts.map((related) => {
    const thumb = relatedThumbMap.get(String(related._id));
    const relEnrich = buildProductSeoEnrichment({
      ...related,
      category: product.category,
    });
    return {
      ...related,
      _id: String(related._id),
      category: product.category ? { name: product.category.name } : undefined,
      thumbnail: thumb?.url,
      thumbnailAlt:
        thumb?.altText ||
        `${relEnrich.cleanName}${relEnrich.capacityLabel ? ` ${relEnrich.capacityLabel}` : ''} from Bala Enterprise`,
    };
  });

  const comparisonSiblings = rawComparisonSiblings.map((sibling) => {
    const sibEnrich = buildProductSeoEnrichment({
      ...sibling,
      category: product.category,
    });
    return {
      _id: String(sibling._id),
      slug: sibling.slug,
      name: sibEnrich.cleanName,
      modelNumber: sibling.modelNumber,
      capacityLabel: sibEnrich.capacityLabel || 'Standard',
      powerSource: sibEnrich.powerSource,
      priceDisplay: sibling.priceDisplay || 'Price on Request',
    };
  });

  const currentUrl = `${SITE_URL}/products/${product.slug}`;
  const productImages = (product.images || [])
    .map((img) => toAbsoluteUrl(img.url))
    .filter((url): url is string => Boolean(url));

  const availability =
    product.availabilityStatus === 'in_stock'
      ? 'https://schema.org/InStock'
      : product.availabilityStatus === 'out_of_stock'
        ? 'https://schema.org/OutOfStock'
        : undefined;
  const priceMin = typeof product.priceMin === 'number' ? product.priceMin : undefined;
  const priceMax = typeof product.priceMax === 'number' ? product.priceMax : undefined;
  const hasPrice = priceMin !== undefined && priceMin > 0;
  const hasPriceRange = hasPrice && priceMax !== undefined && priceMax > priceMin;

  // Combine streamlined commercial attributes + deduplicated Technical Data Sheet into Schema additionalProperty
  const propertyMap = new Map<string, string>();
  for (const attr of seo.indiaMartAttributes) {
    if (attr.value) propertyMap.set(attr.label, attr.value);
  }
  for (const [key, val] of seo.technicalSpecs) {
    if (val) propertyMap.set(key, val);
  }

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: seo.cleanName,
    description: seo.aeoAnswer || seo.shortIntro,
    ...(productImages.length ? { image: productImages } : {}),
    brand: { '@type': 'Brand', name: product.brand?.trim() || 'Bala Enterprise' },
    ...(product.modelNumber ? { mpn: product.modelNumber } : {}),
    sku: product.modelNumber || product.slug,
    category: product.category?.name,
    additionalProperty: Array.from(propertyMap.entries()).map(([name, value]) => ({
      '@type': 'PropertyValue',
      name,
      value,
    })),
    ...(product.manufacturerType !== 'supplied'
      ? { manufacturer: { '@type': 'Organization', name: 'Bala Enterprise', url: SITE_URL } }
      : {}),
    ...(hasPrice
      ? {
          offers: {
            '@type': hasPriceRange ? 'AggregateOffer' : 'Offer',
            url: currentUrl,
            priceCurrency: 'INR',
            ...(hasPriceRange
              ? { lowPrice: priceMin, highPrice: priceMax }
              : { price: priceMin }),
            ...(availability ? { availability } : {}),
            itemCondition: 'https://schema.org/NewCondition',
            seller: {
              '@type': 'Organization',
              name: 'Bala Enterprise',
              url: SITE_URL,
            },
          },
        }
      : {}),
    mainEntityOfPage: currentUrl,
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: `${SITE_URL}/products`,
      },
      ...(product.category
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: product.category.name,
              item: `${SITE_URL}/products/category/${product.category.slug}`,
            },
          ]
        : []),
      {
        '@type': 'ListItem',
        position: product.category ? 4 : 3,
        name: seo.cleanName,
        item: currentUrl,
      },
    ],
  };

  const faqSchema = seo.faqs.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: seo.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  const youtubeVideo = extractYouTubeEmbedUrl(product.videoUrl);
  const videoSchema = youtubeVideo
    ? {
        '@context': 'https://schema.org',
        '@type': 'VideoObject',
        name: `${seo.h1} Workshop Testing & Demonstration | Bala Enterprise`,
        description: seo.aeoAnswer,
        thumbnailUrl: [youtubeVideo.thumbnailUrl],
        embedUrl: youtubeVideo.embedUrl,
        contentUrl: product.videoUrl,
        uploadDate: new Date(
          (product as { createdAt?: Date | string }).createdAt || '2026-01-01T00:00:00.000Z'
        ).toISOString(),
        publisher: {
          '@type': 'Organization',
          name: 'Bala Enterprise',
          url: SITE_URL,
        },
      }
    : null;

  // Deduplicated technical parameters excluding commercial summary attributes
  const specRows: Array<[string, string]> = seo.technicalSpecs;

  const whatsappDirectUrl = `https://wa.me/${siteInfo.whatsapp}?text=${encodeURIComponent(
    `Hello Bala Enterprise, please share a formal quotation for ${seo.h1} (${currentUrl})`
  )}`;

  return (
    <div className="bg-background min-h-screen text-foreground relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }}
        />
      )}
      {videoSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(videoSchema) }}
        />
      )}

      {/* 01. EDITORIAL HEADER BANNER */}
      <section className="relative bg-[#131312] text-white overflow-hidden py-7 sm:py-10 border-b border-white/10">
        <div
          className="absolute inset-0 opacity-[0.08] pointer-events-none z-10"
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '2.5rem 2.5rem',
          }}
        />
        <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-96 h-96 bg-[#D85A30]/10 blur-[120px] pointer-events-none rounded-full" />

        <div className="section-container relative z-20">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs font-sans font-semibold text-white/65 mb-4"
          >
            <Link href="/" className="hover:text-[#D85A30] transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/products" className="hover:text-[#D85A30] transition-colors">
              Products
            </Link>
            {product.category && (
              <>
                <span>/</span>
                <Link
                  href={`/products/category/${product.category.slug}`}
                  className="hover:text-[#D85A30] transition-colors"
                >
                  {product.category.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-white font-black truncate max-w-[260px] md:max-w-none">
              {seo.cleanName}
            </span>
          </nav>

          <div className="max-w-4xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="label-tech block text-[#D85A30]">
                {product.category?.name || 'Heavy Machinery'} Details
              </span>
              {product.modelNumber && (
                <span className="bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-white/80">
                  Model: {product.modelNumber}
                </span>
              )}
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl leading-tight text-white font-black">{seo.h1}</h1>

            <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-white/80">
              {seo.shortIntro}
            </p>
          </div>
        </div>
      </section>

      <nav aria-label="Product page sections" className="border-b border-black/10 bg-white">
        <div className="section-container flex flex-wrap items-center gap-x-5 gap-y-1 py-2 text-sm font-semibold text-[#131312]">
          <a href="#product-overview" className="py-2 hover:text-[#a33e1e]">Overview</a>
          <a href="#specifications" className="py-2 hover:text-[#a33e1e]">Specifications</a>
          {seo.faqs.length > 0 && <a href="#product-faqs" className="py-2 hover:text-[#a33e1e]">FAQs</a>}
          <a href="#request-quote" className="ml-auto py-2 text-[#a33e1e] hover:underline">Get Price Quote ↓</a>
        </div>
      </nav>

      {/* 02. PRIMARY PRODUCT CARD + INDIAMART TRADE ATTRIBUTES */}
      <section id="product-overview" className="scroll-mt-24 py-6 sm:py-10 bg-[#FAF9F6] relative border-b border-black/10">
        <div
          className="absolute inset-0 opacity-[0.05] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(0,0,0,0.8) 1px, transparent 0)',
            backgroundSize: '2rem 2rem',
          }}
        />

        <div className="section-container relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Gallery */}
            <div className="lg:col-span-6">
              <div className="bg-white p-3 sm:p-4 rounded-lg border border-black/10 shadow-sm">
                <ImageGallery
                  images={product.images || []}
                  title={`${seo.h1} - Bala Enterprise`}
                />
              </div>
            </div>

            {/* Commercial Quote Box & IndiaMART Trade Fields */}
            <div className="lg:col-span-6 space-y-4">
              {/* Pricing & Immediate Enquiry Card */}
              <div className="rounded-lg border border-black/10 bg-white p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-4">
                  <div>
                    <p className="label-tech text-[#D85A30]">Price</p>
                    <p className="font-heading text-2xl sm:text-3xl font-black text-[#131312] mt-1">
                      {product.priceDisplay || 'Price on Request'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      MOQ: <strong className="text-[#131312]">{seo.minOrderQuantity}</strong> · Pan-India Dispatch · 18% GST Invoice
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {seo.capacityLabel && (
                      <span className="label-tech !bg-[#131312] !text-white px-3 py-1.5 border border-white/10">
                        Capacity: {seo.capacityLabel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                  <div className="col-span-2 sm:col-span-1">
                    <ProductQuoteModal
                      productName={seo.cleanName}
                      productId={product._id}
                      slug={product.slug}
                      whatsappNumber={siteInfo.whatsapp}
                    />
                  </div>
                  <TrackedLink
                    href={whatsappDirectUrl}
                    trackingType="whatsapp"
                    trackingSource={`product:${product.slug}`}
                    trackingProductName={seo.cleanName}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-12 inline-flex items-center justify-center bg-green-700 hover:bg-green-800 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors"
                  >
                    WhatsApp Quote
                  </TrackedLink>
                  <TrackedLink
                    href={`tel:${siteInfo.phone}`}
                    trackingType="phone"
                    trackingSource={`product:${product.slug}`}
                    trackingPhone={siteInfo.phone}
                    className="min-h-12 inline-flex items-center justify-center border border-black/20 bg-[#FAF9F6] hover:border-[#D85A30] px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#131312] transition-colors"
                  >
                    Call {siteInfo.phoneDisplay}
                  </TrackedLink>
                </div>
              </div>

              {/* Quick Specification Summary */}
              <div className="border border-black/10 bg-white p-6 shadow-sm">
                <p className="label-tech text-[#D85A30] mb-1">Specification Summary</p>
                <h2 className="font-heading text-lg font-black text-[#131312] uppercase mb-4">
                  Key Specifications
                </h2>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs sm:text-sm">
                  {seo.indiaMartAttributes.map((attr) => (
                    <div
                      key={attr.label}
                      className="border-b border-black/5 pb-2 flex flex-col gap-0.5"
                    >
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {attr.label}
                      </dt>
                      <dd className="font-semibold text-[#131312]">{attr.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>

          {/* 03. AEO DIRECT ANSWER, ENGINEERING OVERVIEW & FULL TECHNICAL DATA SHEET */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* AEO Summary, Overview & Applications */}
            <div className="lg:col-span-6 space-y-6">
              <section className="border border-[#D85A30]/30 bg-[#FFF8F5] p-6 shadow-sm space-y-2">
                <p className="label-tech text-[#D85A30]">Quick Buyer Summary</p>
                <h2 className="font-heading text-base sm:text-lg font-black uppercase text-[#131312]">
                  What is {seo.cleanName}? Price &amp; Key Specs
                </h2>
                <p className="text-sm leading-relaxed text-[#131312]/85">{seo.aeoAnswer}</p>
              </section>

              <div className="border border-black/10 bg-white p-6 shadow-sm space-y-4">
                <p className="label-tech text-[#D85A30]">Detailed Description</p>
                <h2 className="heading-section text-[#131312] font-black uppercase">
                  Product Overview &amp; <span className="text-[#D85A30] italic font-medium">Construction.</span>
                </h2>
                <div className="space-y-3 text-sm sm:text-base leading-relaxed text-[#131312]/80 border-l-2 border-[#D85A30] pl-4">
                  {seo.overviewParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>

              {seo.applications.length > 0 && (
                <section className="border border-black/10 bg-white p-6 shadow-sm space-y-3">
                  <p className="label-tech text-[#D85A30]">Industry Suitability</p>
                  <h2 className="font-heading text-lg font-black uppercase text-[#131312]">
                    Recommended Applications
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#131312]/80">
                    {seo.applications.map((application) => (
                      <li key={application}>{application}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {/* Technical Data Sheet Table, Optional Product Video & Trust Summary */}
            <div className="lg:col-span-6 space-y-6">
              <div id="specifications" className="scroll-mt-24 space-y-4">
                <div>
                  <p className="label-tech text-[#D85A30]">Verified Parameters</p>
                  <h2 className="heading-section text-[#131312] font-black uppercase">
                    Technical <span className="text-[#D85A30] italic font-medium">Data Sheet.</span>
                  </h2>
                </div>
                <div className="border border-black/10 bg-white shadow-sm overflow-hidden">
                  <table className="w-full text-xs sm:text-sm font-sans">
                    <tbody>
                      {specRows.map(([key, val], i) => (
                        <tr key={key} className={i % 2 === 0 ? 'bg-[#FAF9F6]' : 'bg-white'}>
                          <th
                            scope="row"
                            className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs text-[#131312] w-2/5 border-r border-black/5"
                          >
                            {key}
                          </th>
                          <td className="px-4 py-3 text-[#131312]/85 font-medium">
                            {String(val)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {youtubeVideo && (
                <section className="border border-black/10 bg-white p-6 shadow-sm space-y-3">
                  <p className="label-tech text-[#D85A30]">Product Demonstration</p>
                  <h2 className="font-heading text-lg font-black uppercase text-[#131312]">
                    Workshop Testing &amp; Walkthrough
                  </h2>
                  <div className="aspect-video w-full overflow-hidden border border-black/10 bg-black">
                    <iframe
                      src={youtubeVideo.embedUrl}
                      title={`${seo.h1} Demonstration Video`}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                    />
                  </div>
                </section>
              )}

              <section className="border border-black/10 bg-white p-5 shadow-sm space-y-2">
                <p className="label-tech text-[#D85A30]">Supply &amp; Dispatch Assurance</p>
                <p className="text-sm leading-relaxed text-[#131312]/80">
                  Every unit is inspected for load, brake hold, and power operation at our Bhavnagar GIDC workshop prior to dispatch, billed with an official 18% GST tax invoice (GSTIN 24AIVPM3595R2Z1).{' '}
                  <Link href="/about" className="font-bold text-[#D85A30] hover:underline">
                    About Bala Enterprise →
                  </Link>
                </p>
              </section>
            </div>
          </div>

          {/* 04. COMPARE SIMILAR MODELS IN THIS CATEGORY */}
          {comparisonSiblings.length > 0 && (
            <section className="mt-12 border-t border-black/10 pt-10">
              <p className="label-tech text-[#D85A30]">Side-by-Side Comparison</p>
              <h2 className="heading-section font-black uppercase mt-1 mb-5">
                Compare Similar {product.category?.name || 'Equipment'} Models
              </h2>
              <div className="overflow-x-auto border border-black/10 bg-white shadow-sm">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#131312] text-white uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Model / Product</th>
                      <th className="px-4 py-3">Model No.</th>
                      <th className="px-4 py-3">Capacity</th>
                      <th className="px-4 py-3">Power / Drive</th>
                      <th className="px-4 py-3">Price Guidance</th>
                      <th className="px-4 py-3 text-right">Compare</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10">
                    <tr className="bg-[#D85A30]/10 font-semibold">
                      <td className="px-4 py-3">
                        {seo.cleanName}{' '}
                        <span className="ml-1 bg-[#131312] text-white px-1.5 py-0.5 text-[10px] uppercase">
                          Current
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{product.modelNumber || '—'}</td>
                      <td className="px-4 py-3">{seo.capacityLabel || 'Standard'}</td>
                      <td className="px-4 py-3">{seo.powerSource}</td>
                      <td className="px-4 py-3 font-bold">
                        {product.priceDisplay || 'Price on Request'}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-muted-foreground">Viewing</td>
                    </tr>
                    {comparisonSiblings.map((sib, idx) => (
                      <tr key={sib._id} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF9F6]'}>
                        <td className="px-4 py-3 font-medium">
                          <Link
                            href={`/products/${sib.slug}`}
                            className="text-[#131312] hover:text-[#D85A30] hover:underline"
                          >
                            {sib.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {sib.modelNumber || '—'}
                        </td>
                        <td className="px-4 py-3">{sib.capacityLabel}</td>
                        <td className="px-4 py-3 text-muted-foreground">{sib.powerSource}</td>
                        <td className="px-4 py-3 font-bold">{sib.priceDisplay}</td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/products/${sib.slug}`}
                            className="text-xs font-bold uppercase tracking-wider text-[#D85A30] hover:underline"
                          >
                            View Specs
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 05. PRODUCT FAQS */}
          {seo.faqs.length > 0 && (
            <section id="product-faqs" className="scroll-mt-24 mt-12 border-t border-black/10 pt-8">
              <p className="label-tech text-[#D85A30]">Questions &amp; Answers</p>
              <h2 className="heading-section text-[#131312] font-black uppercase mt-1 mb-5">
                Frequently Asked Questions
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {seo.faqs.map((faq) => (
                  <article key={faq.question} className="bg-white border border-black/10 p-5">
                    <h3 className="font-bold text-sm text-[#131312]">{faq.question}</h3>
                    <p className="text-sm text-[#131312]/75 mt-2 leading-relaxed">{faq.answer}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 05B. INLINE REQUEST QUOTATION CARD (Aarfa-Marine style) */}
          <section id="request-quote" className="scroll-mt-24 mt-12 border-t border-black/10 pt-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              <div className="lg:col-span-5 bg-[#131312] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="label-tech text-[#D85A30]">Direct Factory Quote</p>
                  <h2 className="font-heading text-xl sm:text-2xl font-black uppercase">
                    Get Price &amp; Specs for {seo.cleanName}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    Share your name, phone number, and required quantity. Our Bhavnagar sales team replies within 24 hours with ready stock status, transport cost, and full 18% GST billing details.
                  </p>
                </div>

                <div className="space-y-3 border-t border-white/10 pt-5 text-xs text-white/80">
                  <p>
                    <strong className="text-white">Phone:</strong> {siteInfo.phoneDisplay}
                  </p>
                  <p>
                    <strong className="text-white">Email:</strong> {siteInfo.email}
                  </p>
                  <p>
                    <strong className="text-white">GSTIN:</strong> 24AIVPM3595R2Z1
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                <EnquiryForm
                  productId={product._id}
                  productName={seo.cleanName}
                  sourcePage={`product-detail:${product.slug}`}
                  whatsappNumber={siteInfo.whatsapp}
                  title="Request a Quick Price Quote"
                  subtitle="Product name is already filled — just enter your contact details."
                  defaultMessage={`Please share formal quotation and delivery time for ${seo.cleanName}.`}
                />
              </div>
            </div>
          </section>
        </div>
      </section>

      {/* 06. RELATED PRODUCTS WITH THUMBNAILS */}
      {relatedProducts.length > 0 && (
        <section className="section-container py-10 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p className="label-tech text-[#D85A30]">Recommended Equipment</p>
              <h2 className="heading-section font-black">
                Related {product.category?.name || 'Products'}
              </h2>
            </div>
            {product.category && (
              <Link
                href={`/products/category/${product.category.slug}`}
                className="text-xs font-bold uppercase tracking-wider text-[#D85A30] hover:underline"
              >
                View All {product.category.name} →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {relatedProducts.map((related) => (
              <ProductCard key={related._id} product={related} />
            ))}
          </div>
        </section>
      )}

      {/* 07. CROSS-CATEGORY INTERNAL LINKS */}
      {allCategories.length > 0 && (
        <nav
          aria-label="Browse all equipment categories"
          className="section-container pb-12 pt-4 border-t border-black/10"
        >
          <p className="label-tech text-[#D85A30] mb-1">Full Catalog</p>
          <h2 className="font-heading text-lg font-black uppercase mb-4">
            Browse Other Equipment Categories
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {allCategories.map((cat) => (
              <Link
                key={String(cat._id)}
                href={`/products/category/${cat.slug}`}
                className={`border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                  product.category?.slug === cat.slug
                    ? 'bg-[#131312] text-white border-[#131312]'
                    : 'bg-white text-[#131312] border-black/10 hover:border-[#D85A30] hover:text-[#D85A30]'
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

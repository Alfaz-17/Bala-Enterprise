import { connectToDatabase } from '@/lib/mongoose';
import { Product } from '@/models/Product';
import { ProductImage } from '@/models/ProductImage';
import ImageGallery from '@/components/public/ImageGallery';
import ProductQuoteModal from '@/components/public/ProductQuoteModal';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import Image from 'next/image';
import { buildPublicSiteInfo, SITE_URL, toAbsoluteUrl } from '@/lib/site-config';
import { getSiteSettingsMap } from '@/lib/site-data.server';
import { buildPageSeoTitle, buildSafeProductSeoDescription, safeJsonLd } from '@/lib/seo';

interface PageProps {
  params: Promise<{ slug: string }>;
}

function getCapacityLabel(product: { capacity?: string; capacityUnit?: string }) {
  if (!product.capacity) return '';
  if (!product.capacityUnit || product.capacity.toLowerCase().includes(product.capacityUnit.toLowerCase())) return product.capacity;
  return `${product.capacity} ${product.capacityUnit}`;
}

async function getProductDetails(slug: string) {
  await connectToDatabase();

  const product = await Product.findOne({ slug, status: 'active' })
    .populate('category', 'name slug')
    .lean();

  if (!product) return null;

  const images = await ProductImage.find({ product: product._id })
    .sort({ sortOrder: 1 })
    .select('url isPrimary altText caption imageType width height')
    .lean();
  const usedAltTexts = new Set<string>();

  return {
    ...product,
    _id: String(product._id),
    category: product.category
      ? {
          name: (product.category as any).name,
          slug: (product.category as any).slug,
        _id: String((product.category as any)._id),
        }
      : undefined,
    images: images.map((img, index) => {
      const storedAlt = img.altText?.trim();
      const isGenericAlt = !storedAlt || storedAlt.toLowerCase() === product.name.trim().toLowerCase();
      const candidateAlt = isGenericAlt ? img.caption?.trim() : storedAlt;
      const isDuplicateAlt = candidateAlt && usedAltTexts.has(candidateAlt.toLowerCase());
      const altText = candidateAlt && !isDuplicateAlt
        ? candidateAlt
        : `${product.h1 || product.name} product image ${index + 1} from Bala Enterprise, Bhavnagar`;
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
  }).select('slug redirectToSlug').lean();
}

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetails(slug);

  if (!product) {
    const redirectProduct = await getProductRedirect(slug);
    if (redirectProduct) permanentRedirect(`/products/${redirectProduct.redirectToSlug || redirectProduct.slug}`);
  }

  if (!product) {
    return {
      title: 'Equipment Not Found | Bala Enterprise',
    };
  }

  const title = buildPageSeoTitle(product.seoTitle || product.h1 || product.name);
  const description = buildSafeProductSeoDescription(
    product.h1 || product.name,
    product.seoDescription || product.shortIntro || product.shortDescription,
  );
  const imageUrls = product.images?.map((img, index) => ({
    url: img.url,
    alt: img.altText || img.caption || `${product.h1 || product.name} product image ${index + 1} from Bala Enterprise, Bhavnagar`,
  })) || [];
  const canonicalUrl = `${SITE_URL}/products/${product.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      images: imageUrls,
      type: 'website',
      url: canonicalUrl,
      siteName: 'Bala Enterprise',
    },
    twitter: {
      card: 'summary_large_image',
      title,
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
    if (redirectProduct) permanentRedirect(`/products/${redirectProduct.redirectToSlug || redirectProduct.slug}`);
  }

  if (!product) {
    notFound();
  }

  const siteInfo = buildPublicSiteInfo(await getSiteSettingsMap());
  const capacityLabel = getCapacityLabel(product);
  const capacityInfo = capacityLabel ? `${capacityLabel} ` : '';

  const selectedRelatedIds = Array.isArray(product.relatedProductIds) ? product.relatedProductIds : [];
  const relatedProducts = product.category?._id
    ? await Product.find({
        status: 'active',
        _id: selectedRelatedIds.length ? { $in: selectedRelatedIds } : { $ne: product._id },
        ...(selectedRelatedIds.length ? {} : { category: product.category._id }),
      })
        .select('name slug capacity capacityUnit')
        .sort({ featured: -1, createdAt: -1 })
        .limit(4)
        .lean()
    : [];

  const currentUrl = `${SITE_URL}/products/${product.slug}`;
  const productImages = (product.images || [])
    .map((img) => toAbsoluteUrl(img.url))
    .filter((url): url is string => Boolean(url));
  const productDescription = product.shortIntro || product.shortDescription || product.fullDescription ||
    buildSafeProductSeoDescription(product.h1 || product.name, product.seoDescription);
  const availability = product.availabilityStatus === 'in_stock'
    ? 'https://schema.org/InStock'
    : product.availabilityStatus === 'out_of_stock'
      ? 'https://schema.org/OutOfStock'
      : undefined;
  const priceMin = typeof product.priceMin === 'number' ? product.priceMin : undefined;
  const priceMax = typeof product.priceMax === 'number' ? product.priceMax : undefined;
  const hasPrice = priceMin !== undefined && priceMin > 0;
  const hasPriceRange = hasPrice && priceMax !== undefined && priceMax > priceMin;

  // Product schema
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: productDescription,
    ...(productImages.length ? { image: productImages } : {}),
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
    ...(product.modelNumber ? { mpn: product.modelNumber } : {}),
    sku: product.modelNumber || product.slug,
    category: product.category?.name,
    ...(product.specifications && Object.keys(product.specifications).length
      ? {
          additionalProperty: Object.entries(product.specifications).map(([name, value]) => ({
            '@type': 'PropertyValue',
            name,
            value: String(value),
          })),
        }
      : {}),
    ...(product.manufacturerType === 'manufactured'
      ? { manufacturer: { '@type': 'Organization', name: 'Bala Enterprise' } }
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
            seller: { '@type': 'Organization', name: 'Bala Enterprise' },
          },
        }
      : {}),
    mainEntityOfPage: currentUrl,
  };

  // Breadcrumb schema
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
        name: product.name,
        item: currentUrl,
      },
    ],
  };

  const faqSchema = product.faqs?.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: product.faqs.map((faq: { question: string; answer: string }) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  return (
    <div className="bg-background min-h-screen pb-16 text-foreground relative overflow-hidden md:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }}
      />
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }} />}

      {/* 01. EDITORIAL HEADER BANNER */}
      <section className="relative bg-[#131312] text-white overflow-hidden py-16 sm:py-24 border-b border-white/10">
        <div 
          className="absolute inset-0 opacity-[0.08] pointer-events-none z-10" 
          style={{ 
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', 
            backgroundSize: '2.5rem 2.5rem' 
          }} 
        />

        <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-96 h-96 bg-[#D85A30]/10 blur-[120px] pointer-events-none rounded-full" />

        <div className="section-container relative z-20">
          <div className="max-w-3xl space-y-3">
            <span className="label-tech block text-[#D85A30]">
              {product.category?.name || 'Heavy Machinery'} Specifications
            </span>
            <h1 className="heading-display uppercase text-white font-black">
              {product.h1 || `${capacityInfo}${product.name}`}
            </h1>
            <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-white/75">
              {product.shortIntro || product.shortDescription || buildSafeProductSeoDescription(product.h1 || product.name, product.seoDescription)}
            </p>
            {product.modelNumber && (
              <p className="label-tech !text-white/60">Model Reference: {product.modelNumber}</p>
            )}
          </div>
        </div>
      </section>

      {/* 02. DETAILS SECTION */}
      <section className="py-12 sm:py-16 bg-[#FAF9F6] relative z-10 border-b border-black/10">
        <div 
          className="absolute inset-0 opacity-[0.06] pointer-events-none" 
          style={{ 
            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(0,0,0,0.8) 1px, transparent 0)', 
            backgroundSize: '2rem 2rem' 
          }} 
        />

        <div className="section-container relative z-10">
          {/* Breadcrumb Navigation */}
          <nav className="flex flex-wrap items-center gap-2 text-xs font-sans font-bold uppercase tracking-wider text-muted-foreground mb-8">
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
                <Link href={`/products/category/${product.category.slug}`} className="hover:text-[#D85A30] transition-colors">
                  {product.category.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-[#131312] font-black truncate max-w-[200px] md:max-w-none">
              {product.name}
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Gallery */}
            <div className="lg:col-span-6">
              <div className="bg-white p-4 border border-black/10 shadow-sm">
                <ImageGallery
                  images={product.images || []}
                  title={`${product.name}${capacityLabel ? ` - ${capacityLabel}` : ''} - Bala Enterprise`}
                />
              </div>
            </div>

            {/* Product Technical Specs */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <p className="label-tech mb-2">{product.manufacturerType === 'supplied' ? 'Product Overview' : 'Technical Overview'}</p>
                <h2 className="heading-section text-[#131312] font-black uppercase">
                  Engineering <span className="text-[#D85A30] italic font-medium">Specifications.</span>
                </h2>
              </div>

              {(product.availabilityStatus || product.leadTimeDays !== undefined || product.warrantyMonths !== undefined) && (
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  {product.availabilityStatus && <div><dt className="text-xs uppercase text-muted-foreground">Availability</dt><dd className="font-semibold">{{ made_to_order: 'Made to order', on_request: 'Confirm with sales', in_stock: 'In stock', out_of_stock: 'Currently unavailable' }[product.availabilityStatus]}</dd></div>}
                  {product.leadTimeDays !== undefined && <div><dt className="text-xs uppercase text-muted-foreground">Lead time</dt><dd className="font-semibold">{product.leadTimeDays} days</dd></div>}
                  {product.warrantyMonths !== undefined && <div><dt className="text-xs uppercase text-muted-foreground">Warranty</dt><dd className="font-semibold">{product.warrantyMonths} months</dd></div>}
                </dl>
              )}

              <div className="flex flex-wrap gap-3">
                {product.capacity && (
                  <span className="label-tech !bg-[#131312] !text-white px-3 py-1.5 border border-white/10">
                    Capacity: {capacityLabel}
                  </span>
                )}
                {product.span && (
                  <span className="label-tech !bg-[#D85A30] !text-white px-3 py-1.5">
                    Span: {product.span}
                  </span>
                )}
              </div>

              {product.fullDescription && (
                <p className="body-text text-[#131312]/80 leading-relaxed text-sm sm:text-base whitespace-pre-wrap border-l-2 border-[#D85A30] pl-4">
                  {product.fullDescription}
                </p>
              )}

              {product.applications && product.applications.length > 0 && (
                <section className="space-y-3">
                  <h2 className="label-tech border-b border-black/10 pb-2">Applications</h2>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#131312]/80">
                    {product.applications.map((application: string) => <li key={application}>{application}</li>)}
                  </ul>
                </section>
              )}

              {/* Quote CTA box */}
              <div className="border border-black/10 bg-white p-6 shadow-sm flex items-center justify-between flex-wrap gap-4">
                <div>
                  <p className="label-tech">Pricing Guidance</p>
                  <p className="font-heading text-xl font-black text-[#131312] mt-0.5">
                    {product.priceDisplay || 'Price on request'}
                  </p>
                </div>
                <ProductQuoteModal
                  productName={product.name}
                  productId={product._id}
                  slug={product.slug}
                />
              </div>

              {/* Specifications Table */}
              {product.specifications && Object.keys(product.specifications).length > 0 && (
                <div className="space-y-4 pt-2">
                  <p className="label-tech border-b border-black/10 pb-2">Technical Data Sheet</p>
                  <div className="border border-black/10 bg-white shadow-sm overflow-hidden">
                    <table className="w-full text-xs font-sans">
                      <tbody>
                        {Object.entries(product.specifications).map(([key, val], i) => (
                          <tr key={key} className={i % 2 === 0 ? 'bg-[#FAF9F6]' : 'bg-white'}>
                            <td className="px-4 py-3 font-bold uppercase tracking-wider text-[#131312] w-1/3 border-r border-black/5">{key}</td>
                            <td className="px-4 py-3 text-[#131312]/80 font-medium">{String(val)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <section className="border border-black/10 bg-white p-5">
                <h2 className="font-heading text-lg font-bold">Why ask Bala Enterprise?</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#131312]/75">Our Bhavnagar team can review your site and load requirements, confirm suitable product specifications, and prepare a quotation for this {product.category?.name?.toLowerCase() || 'equipment'}.</p>
                <div className="mt-4"><Link href="/about" className="text-xs font-bold uppercase tracking-wider text-[#D85A30] hover:underline">About Bala Enterprise</Link></div>
              </section>

              <div className="border border-black/10 bg-[#131312] p-5 text-white">
                <h2 className="font-heading text-lg font-bold">Request a quotation</h2>
                <p className="mt-1 text-sm text-white/70">Send your capacity and operating requirements to our sales desk.</p>
                <div className="mt-4"><ProductQuoteModal productName={product.name} productId={product._id} slug={product.slug} /></div>
              </div>

              {product.faqs && product.faqs.length > 0 && (
                <section className="mt-12 border-t border-black/10 pt-8">
                  <h2 className="heading-section text-[#131312] font-black uppercase mb-5">Frequently asked questions</h2>
                  <div className="grid gap-4 md:grid-cols-2">
                    {product.faqs.map((faq: { question: string; answer: string }) => (
                      <article key={faq.question} className="bg-white border border-black/10 p-5">
                        <h3 className="font-bold text-sm">{faq.question}</h3>
                        <p className="text-sm text-[#131312]/75 mt-2 leading-relaxed">{faq.answer}</p>
                      </article>
                    ))}
                  </div>
                </section>
              )}

            </div>
          </div>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="section-container py-10 sm:py-14">
          <h2 className="heading-section font-black mb-5">Related {product.category?.name || 'products'}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((related) => (
              <Link key={String(related._id)} href={`/products/${related.slug}`} className="border border-black/10 bg-white p-4 hover:border-[#D85A30] transition-colors">
                <span className="text-xs uppercase tracking-wider text-muted-foreground">{getCapacityLabel(related) || product.category?.name}</span>
                <span className="mt-1 block font-semibold">{related.name}</span>
                <span className="mt-3 block text-xs font-bold uppercase text-[#D85A30]">View specifications</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1fr_auto_auto] gap-2 border-t border-black/10 bg-white/95 p-2 shadow-2xl backdrop-blur md:hidden">
        <ProductQuoteModal productName={product.name} productId={product._id} slug={product.slug} />
        <a href={`tel:${siteInfo.phone}`} aria-label="Call Bala Enterprise" className="flex min-h-12 items-center justify-center bg-[#131312] px-3 text-xs font-bold uppercase tracking-wide text-white">Call</a>
        <a href={`https://wa.me/${siteInfo.whatsapp}?text=${encodeURIComponent(`Please share a quotation for ${product.name} (${currentUrl})`)}`} target="_blank" rel="noopener noreferrer" aria-label="Ask about this product on WhatsApp" className="flex min-h-12 items-center justify-center bg-green-700 px-3 text-xs font-bold uppercase tracking-wide text-white">WhatsApp</a>
      </div>

    </div>
  );
}

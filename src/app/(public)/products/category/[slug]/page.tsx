import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connectToDatabase } from '@/lib/mongoose';
import { SITE_URL, toAbsoluteUrl } from '@/lib/site-config';
import { Category } from '@/models/Category';
import { Product } from '@/models/Product';
import { ProductImage } from '@/models/ProductImage';
import ProductCard from '@/components/public/ProductCard';
import { safeJsonLd, trimMetaText } from '@/lib/seo';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getCategoryPageData(slug: string) {
  await connectToDatabase();
  const category = await Category.findOne({ slug, status: 'active' }).lean();
  if (!category) return null;

  const products = await Product.find({ category: category._id, status: 'active' })
    .select('name slug capacity capacityUnit shortDescription priceDisplay')
    .sort({ featured: -1, createdAt: -1 })
    .lean();
  const productIds = products.map((product) => product._id);
  const images = productIds.length
    ? await ProductImage.find({ product: { $in: productIds }, isPrimary: true }).select('product url altText').lean()
    : [];
  const imageByProduct = new Map(images.map((image) => [String(image.product), image]));

  return {
    category,
    products: products.map((product) => {
      const image = imageByProduct.get(String(product._id));
      return {
        ...product,
        _id: String(product._id),
        category: { name: category.name },
        thumbnail: image?.url,
        thumbnailAlt: image?.altText,
      };
    }),
  };
}

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryPageData(slug);
  if (!data) return { title: 'Category Not Found | Bala Enterprise', robots: { index: false, follow: false } };

  const category = data.category;
  const title = trimMetaText(category.seoTitle || `${category.name} | Industrial Equipment | Bala Enterprise`, 70);
  const description = trimMetaText(category.seoDescription || category.intro || category.description ||
    `Explore ${category.name} from Bala Enterprise, Bhavnagar, Gujarat. Request product specifications and a quotation from our sales team.`, 170);
  const image = category.imageUrl ? toAbsoluteUrl(category.imageUrl) : null;
  const url = `${SITE_URL}/products/category/${category.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: 'Bala Enterprise',
      type: 'website',
      images: image ? [{ url: image, alt: category.imageAltText || `${category.name} equipment from Bala Enterprise` }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [{ url: image, alt: category.imageAltText || `${category.name} equipment from Bala Enterprise` }] : undefined,
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getCategoryPageData(slug);
  if (!data) notFound();

  const { category, products } = data;
  const pageUrl = `${SITE_URL}/products/category/${category.slug}`;
  const imageUrl = category.imageUrl ? toAbsoluteUrl(category.imageUrl) : null;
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
    name: category.h1 || category.name,
    description: category.intro || category.description || '',
    url: pageUrl,
    ...(imageUrl ? { image: imageUrl } : {}),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: products.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${SITE_URL}/products/${product.slug}`,
        name: product.name,
      })),
    },
  };
  const relatedCategories = await Category.find({ status: 'active', _id: { $ne: category._id } })
    .select('name slug')
    .sort({ sortOrder: 1 })
    .limit(6)
    .lean();
  const faqSchema = category.faqs?.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: category.faqs.map((faq: { question: string; answer: string }) => ({
          '@type': 'Question', name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#131312]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionSchema) }} />
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }} />}
      <section className="bg-[#131312] text-white border-b border-white/10">
        <div className="section-container py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs uppercase tracking-wider text-white/60">
            <Link href="/" className="hover:text-white">Home</Link><span className="mx-2">/</span>
            <Link href="/products" className="hover:text-white">Products</Link><span className="mx-2">/</span>
            <span aria-current="page" className="text-white">{category.name}</span>
          </nav>
          <div className="grid gap-8 md:grid-cols-[1fr_320px] items-center">
            <div>
              <p className="label-tech text-[#D85A30]">Bala Enterprise · Bhavnagar, Gujarat</p>
              <h1 className="heading-display mt-2 font-black uppercase">{category.h1 || category.name}</h1>
              {(category.intro || category.description) && <p className="mt-4 max-w-3xl text-sm sm:text-base leading-relaxed text-white/75">{category.intro || category.description}</p>}
            </div>
            {imageUrl && <div className="relative aspect-[4/3] overflow-hidden border border-white/10 bg-white/5"><Image src={imageUrl} alt={category.imageAltText || `${category.name} equipment from Bala Enterprise`} fill priority sizes="(max-width: 768px) 100vw, 320px" className="object-contain" /></div>}
          </div>
        </div>
      </section>
      <section className="section-container py-10 sm:py-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div><p className="label-tech text-[#D85A30]">Product range</p><h2 className="heading-section font-black">{category.name} products</h2></div>
          <p className="text-sm text-muted-foreground">{products.length} {products.length === 1 ? 'product' : 'products'}</p>
        </div>
        {products.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => <ProductCard key={product._id} product={product} />)}
          </div>
        ) : (
          <p className="border border-black/10 bg-white p-6 text-sm text-muted-foreground">Products in this category are being updated. Contact our sales team for current availability.</p>
        )}
        {category.faqs && category.faqs.length > 0 && (
          <section className="mt-12 border-t border-black/10 pt-8">
            <h2 className="heading-section font-black mb-5">{category.name} FAQs</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {category.faqs.map((faq: { question: string; answer: string }) => <article key={faq.question} className="border border-black/10 bg-white p-5"><h3 className="font-bold text-sm">{faq.question}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p></article>)}
            </div>
          </section>
        )}
        {relatedCategories.length > 0 && (
          <nav aria-label="Related product categories" className="mt-10 border-t border-black/10 pt-8">
            <h2 className="heading-section font-black mb-4">Related categories</h2>
            <div className="flex flex-wrap gap-3">{relatedCategories.map((item) => <Link key={String(item._id)} href={`/products/category/${item.slug}`} className="border border-black/10 bg-white px-4 py-2 text-sm hover:border-[#D85A30]">{item.name}</Link>)}</div>
          </nav>
        )}
        <div className="mt-10 border border-black/10 bg-white p-6 sm:p-8">
          <h2 className="font-heading text-xl font-bold">Need help choosing {category.name.toLowerCase()}?</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">Share your load, travel, site, and duty-cycle requirements with our team. We can confirm suitable specifications and prepare a quotation.</p>
          <Link href="/contact" className="mt-5 inline-flex bg-[#D85A30] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c24a24]">Request a quotation</Link>
        </div>
      </section>
    </main>
  );
}

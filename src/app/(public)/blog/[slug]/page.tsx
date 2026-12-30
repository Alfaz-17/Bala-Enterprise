import { connectToDatabase } from '@/lib/mongoose';
import { BlogPost } from '@/models/BlogPost';
import { SEO_GUIDE_BY_SLUG } from '@/lib/seo-guides';
import MarkdownArticle from '@/components/public/MarkdownArticle';
import { OpenQuickEnquiryButton } from '@/components/public/QuickEnquiryProvider';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SITE_URL } from '@/lib/site-config';
import { safeJsonLd } from '@/lib/seo';
import { Product } from '@/models/Product';
import { Category } from '@/models/Category';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getBlogPostDetails(slug: string) {
  await connectToDatabase();

  const dbPost = await BlogPost.findOne({ slug }).lean();
  if (dbPost) {
    if (dbPost.status !== 'published') return null;
    return {
      _id: String(dbPost._id),
      title: dbPost.title,
      slug: dbPost.slug,
      content: dbPost.content,
      featuredImage: dbPost.featuredImage,
      featuredImageAltText: dbPost.featuredImageAltText,
      metaDescription: dbPost.metaDescription,
      publishedAt: dbPost.publishedAt ? dbPost.publishedAt.toISOString() : '',
      updatedAt: dbPost.updatedAt ? dbPost.updatedAt.toISOString() : '',
    };
  }

  const guide = SEO_GUIDE_BY_SLUG.get(slug);
  if (!guide) return null;

  return {
    _id: `guide-${guide.slug}`,
    title: guide.title,
    slug: guide.slug,
    content: guide.content,
    featuredImage: guide.featuredImage,
    featuredImageAltText: guide.featuredImageAltText,
    metaDescription: guide.metaDescription,
    publishedAt: guide.publishedAt.toISOString(),
    updatedAt: guide.publishedAt.toISOString(),
  };
}

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostDetails(slug);

  if (!post) {
    return {
      title: 'Article Not Found | Bala Enterprise',
    };
  }

  const description = post.metaDescription || `Read the complete article: ${post.title}`;

  return {
    title: `${post.title} | Bala Enterprise Resources`,
    description,
    alternates: {
      canonical: `${SITE_URL}/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description,
      url: `${SITE_URL}/blog/${post.slug}`,
      type: 'article',
      publishedTime: post.publishedAt,
      images: post.featuredImage ? [{ url: post.featuredImage, alt: post.featuredImageAltText || post.title }] : undefined,
    },
  };
}

export default async function BlogDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getBlogPostDetails(slug);

  if (!post) {
    notFound();
  }

  const currentUrl = `${SITE_URL}/blog/${post.slug}`;
  const articleText = `${post.title} ${post.content}`.toLowerCase();
  const [productCandidates, categoryCandidates] = await Promise.all([
    Product.find({ status: 'active' }).select('name slug').limit(200).lean(),
    Category.find({ status: 'active' }).select('name slug').limit(100).lean(),
  ]);
  const relatedProducts = productCandidates
    .filter((product) => product.name.length >= 8 && articleText.includes(product.name.toLowerCase()))
    .slice(0, 4);
  const relatedCategories = categoryCandidates
    .filter((category) => category.name.length >= 7 && articleText.includes(category.name.toLowerCase()))
    .slice(0, 4);

  // Article / BlogPosting schema
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription || post.title,
    image: post.featuredImage ? [post.featuredImage] : [],
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      '@type': 'Organization',
      name: 'Bala Enterprise Engineering Team',
      url: `${SITE_URL}/about`,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Bala Enterprise',
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': currentUrl,
    },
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
        name: 'Blog',
        item: `${SITE_URL}/blog`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: currentUrl,
      },
    ],
  };

  return (
    <div className="bg-[#F7EBDD] min-h-screen text-[#131312] relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }}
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

        <div className="absolute top-0 right-0 h-full w-full sm:w-[45%] lg:w-[50%] bg-[#1A1A18] sm:origin-top-right sm:transform sm:skew-x-[-15deg] sm:translate-x-[10%] z-0 overflow-hidden sm:border-l sm:border-white/10">
          <div className="absolute inset-0 sm:transform sm:skew-x-[15deg] sm:-translate-x-[10%] w-full sm:w-[130%] h-full">
            <Image
              src="/Image_from_internet/pexels-pixabay-236709.jpg"
              alt="Industrial lifting equipment and factory workspace"
              fill
              priority
              className="object-cover object-center opacity-25 sm:opacity-70 hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-[#D85A30]/25 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1A1A18] via-[#1A1A18]/75 sm:via-[#1A1A18]/40 to-transparent" />
          </div>
        </div>
        
        <div className="section-container relative z-10 w-full">
          <div className="max-w-full sm:max-w-[55%] lg:max-w-[60%] space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="label-tech text-[#D85A30]">
                {new Date(post.publishedAt).toLocaleDateString()}
              </span>
            </div>
            <h1 className="heading-display uppercase text-white font-black">
              {post.title}
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
        {/* Back Link */}
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-[#131312] mb-8 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blog
        </Link>

        {/* Featured Image */}
        {post.featuredImage && (
          <div className="relative h-[250px] sm:h-[400px] w-full bg-white border border-black/10 overflow-hidden mb-10 shadow-sm">
            <Image
              src={post.featuredImage}
              alt={post.featuredImageAltText || post.title}
              fill
              sizes="(max-width: 768px) 100vw, 900px"
              priority
              className="object-cover"
            />
          </div>
        )}

        {/* Author & Technical Review Attribution (Playbook Part 10 E-E-A-T) */}
        <div className="mb-8 border border-black/10 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#131312]/75">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[#D85A30] shrink-0" />
            <span>
              Prepared &amp; checked by{' '}
              <strong className="text-[#131312]">Bala Enterprise Engineering Team</strong> (Bhavnagar GIDC Workshop)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#D85A30] shrink-0" />
            <span>
              {post.updatedAt
                ? `Updated ${new Date(post.updatedAt).toLocaleDateString('en-IN')}`
                : `Published ${new Date(post.publishedAt).toLocaleDateString('en-IN')}`}
            </span>
          </div>
        </div>

        {/* Content */}
        <article className="bg-white/85 p-6 sm:p-10 border border-black/10 shadow-sm">
          <MarkdownArticle content={post.content} />
        </article>

        {(relatedProducts.length > 0 || relatedCategories.length > 0) && (
          <nav aria-label="Related products and categories" className="mt-8 border border-black/10 bg-white p-6">
            <h2 className="font-heading text-lg font-bold">Explore related equipment</h2>
            {relatedProducts.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{relatedProducts.map((product) => <Link key={String(product._id)} href={`/products/${product.slug}`} className="text-sm font-semibold text-[#D85A30] hover:underline">{product.name}</Link>)}</div>}
            {relatedCategories.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{relatedCategories.map((category) => <Link key={String(category._id)} href={`/products/category/${category.slug}`} className="text-sm text-[#131312]/75 hover:text-[#D85A30] hover:underline">{category.name} range</Link>)}</div>}
          </nav>
        )}

        {/* Quote CTA */}
        <div className="bg-[#131312] text-white border border-white/10 p-8 mt-16 text-center space-y-4 relative overflow-hidden shadow-lg">
          <p className="label-tech text-[#D85A30]">Direct Support</p>
          <h3 className="heading-section text-white font-black uppercase">Need Technical Advice or Today&apos;s Price?</h3>
          <p className="body-text text-white/70 max-w-md mx-auto leading-relaxed">
            Share your load capacity and equipment type with our Bhavnagar engineering team for a fast GST price quote.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <OpenQuickEnquiryButton
              label="Get Instant Quote"
              className="min-h-12 px-8 py-3.5 bg-[#D85A30] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors rounded-none shadow-md cursor-pointer"
            />
            <Link
              href="/contact"
              className="min-h-12 inline-flex items-center px-6 py-3.5 border border-white/25 text-white text-xs font-bold uppercase tracking-wider hover:border-white transition-colors"
            >
              Full Quote Form
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

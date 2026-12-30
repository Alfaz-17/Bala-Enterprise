import { connectToDatabase } from '@/lib/mongoose';
import { BlogPost } from '@/models/BlogPost';
import { Category } from '@/models/Category';
import { SEO_BLOG_GUIDES } from '@/lib/seo-guides';
import { OpenQuickEnquiryButton } from '@/components/public/QuickEnquiryProvider';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cranes, Hoists & Material Handling Guides | Bala Enterprise',
  description:
    'Read industrial buying guides, EOT crane price checklists, wire rope hoist vs winch comparisons, and material handling tips from Bala Enterprise.',
  alternates: {
    canonical: '/blog',
  },
};

export const dynamic = 'force-dynamic';

async function getBlogPosts() {
  await connectToDatabase();

  const dbPosts = await BlogPost.find({})
    .select('title slug featuredImage metaDescription publishedAt status')
    .sort({ publishedAt: -1 })
    .lean();

  const dbSlugSet = new Set(dbPosts.map((p) => p.slug));
  const publishedDbPosts = dbPosts
    .filter((p) => p.status === 'published')
    .map((p) => ({
      _id: String(p._id),
      title: p.title,
      slug: p.slug,
      featuredImage: p.featuredImage,
      metaDescription: p.metaDescription,
      publishedAt: p.publishedAt ? p.publishedAt.toISOString() : '',
    }));

  const builtInGuides = SEO_BLOG_GUIDES.filter((g) => !dbSlugSet.has(g.slug)).map(
    (g) => ({
      _id: `guide-${g.slug}`,
      title: g.title,
      slug: g.slug,
      featuredImage: g.featuredImage,
      metaDescription: g.metaDescription,
      publishedAt: g.publishedAt.toISOString(),
    })
  );

  return [...publishedDbPosts, ...builtInGuides].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

export default async function BlogIndexPage() {
  const [posts, categories] = await Promise.all([
    getBlogPosts(),
    Category.find({ status: 'active' }).sort({ sortOrder: 1 }).select('_id name slug').lean(),
  ]);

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
        name: 'Blog',
        item: 'https://www.balaenterprise.in/blog',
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
      <div className="relative bg-[#1A1A18] text-white overflow-hidden py-10 sm:py-16 md:py-20 border-b border-[#2A2A28]">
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
              alt="Bala Enterprise Blog"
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
              Knowledge & Articles
            </p>
            <h1 className="heading-display uppercase text-white font-black">
              Blog & <span className="text-[#D85A30] italic font-medium">Resources.</span>
            </h1>
            <p className="body-text text-white/80 max-w-xl text-xs sm:text-sm leading-relaxed">
              Read expert articles, crane safety guidelines, and updates from the material handling industry.
            </p>
          </div>
        </div>
      </div>

      <div className="section-container py-12 sm:py-16 relative z-10">
        {posts.length === 0 ? (
          <div className="text-center py-20 bg-white border border-black/10">
            <p className="body-text text-muted-foreground text-sm">No articles published yet.</p>
          </div>
        ) : (
          /* 2-Columns on Mobile for Native Mobile Grid */
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 lg:gap-8 pb-20">
            {posts.map((post) => (
              <div 
                key={post._id} 
                className="group flex flex-col transition-all duration-300 min-h-[260px] sm:min-h-[360px] lg:min-h-[400px] bg-white border border-black/10 p-3 sm:p-4 relative hover:border-[#D85A30]/40 shadow-sm"
              >
                {/* Blog Image Area */}
                <div className="relative h-36 sm:h-48 lg:h-52 bg-[#FCF6ED] overflow-hidden shrink-0">
                  {post.featuredImage ? (
                    <Image
                      src={post.featuredImage}
                      alt={post.title}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[10px] sm:text-xs text-muted-foreground bg-[#FCF6ED]">
                      No Image
                    </div>
                  )}
                </div>
                {/* Blog Info Area */}
                <div className="h-[45%] sm:h-[40%] pt-2.5 sm:pt-4 flex flex-col justify-between">
                  <div className="space-y-1 sm:space-y-2">
                    <div className="flex items-center gap-2 text-[9px] sm:text-[10px] text-muted-foreground uppercase font-sans font-semibold">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-[#D85A30]" />
                        {new Date(post.publishedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-heading text-xs sm:text-sm font-bold text-[#131312] group-hover:text-[#D85A30] transition-colors line-clamp-2 leading-tight sm:leading-snug">
                      {post.title}
                    </h3>
                  </div>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="label-tech !text-[#D85A30] !text-[9px] sm:!text-[10px] flex items-center gap-1 mt-auto group-hover:underline"
                  >
                    Read Guide
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mb-10 bg-[#131312] text-white border border-white/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="label-tech text-[#D85A30]">Need Quick Pricing?</p>
            <h2 className="font-heading text-lg sm:text-xl font-black uppercase">
              Get Instant Quote for EOT Cranes, Hoists &amp; Hand Lifts
            </h2>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <OpenQuickEnquiryButton
              label="Instant Enquiry"
              className="min-h-11 px-5 py-2.5 bg-[#D85A30] hover:bg-[#c24a24] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            />
            <Link
              href="/eot-cranes"
              className="min-h-11 inline-flex items-center px-5 py-2.5 border border-white/25 hover:border-white text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              EOT Cranes →
            </Link>
          </div>
        </div>

        {categories.length > 0 && (
          <nav aria-label="Equipment categories" className="border-t border-black/10 pt-8 pb-4">
            <p className="label-tech text-[#D85A30] mb-1">Machinery Directory</p>
            <h2 className="font-heading text-lg font-black uppercase mb-4">Explore Equipment Categories</h2>
            <div className="flex flex-wrap gap-2.5">
              {categories.map((cat) => (
                <Link
                  key={String(cat._id)}
                  href={`/products/category/${cat.slug}`}
                  className="bg-white border border-black/10 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#131312] hover:border-[#D85A30] hover:text-[#D85A30] transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

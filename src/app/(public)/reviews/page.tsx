import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import {
  ArrowRight,
  ExternalLink,
  MapPin,
  PackageCheck,
  PlayCircle,
  Star,
} from 'lucide-react';
import { connectToDatabase } from '@/lib/mongoose';
import { Testimonial } from '@/models/Testimonial';
import { Project } from '@/models/Project';
import { OpenQuickEnquiryButton } from '@/components/public/QuickEnquiryProvider';
import { extractYouTubeEmbedUrl } from '@/lib/catalog-seo';
import {
  buildLocalBusinessSchema,
  buildPublicSiteInfo,
  SITE_URL,
} from '@/lib/site-config';
import { getSiteSettingsMap } from '@/lib/site-data.server';
import { safeJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Client Reviews, Dispatch Proof & Video Testimonials | Bala Enterprise',
  description:
    'Read verified industrial buyer reviews, factory dispatch photos, and customer testimonial videos from factories and shipyards using Bala Enterprise cranes and hoists.',
  alternates: {
    canonical: '/reviews',
  },
  openGraph: {
    title: 'Client Reviews, Dispatch Proof & Video Testimonials | Bala Enterprise',
    description:
      'Verified factory owner reviews, Instagram client stories, and dispatch feedback for Bala Enterprise cranes, hoists, and winches.',
    url: `${SITE_URL}/reviews`,
    type: 'website',
  },
};

export const dynamic = 'force-dynamic';

const SOURCE_LABELS: Record<string, string> = {
  instagram: 'Instagram Client Story',
  google: 'Google Review',
  indiamart: 'IndiaMART Buyer',
  manual: 'Verified Client',
};

export default async function ReviewsPage() {
  await connectToDatabase();
  const [settingsMap, testimonials, projects] = await Promise.all([
    getSiteSettingsMap(),
    Testimonial.find({ status: 'active' }).sort({ createdAt: -1 }).lean(),
    Project.find({ status: 'active' })
      .sort({ completedDate: -1, createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const siteInfo = buildPublicSiteInfo(settingsMap);
  const videoTestimonials = testimonials.filter(
    (t) => t.mediaType === 'video' && Boolean(t.mediaUrl)
  );
  const totalReviews = testimonials.length;
  const averageRating =
    totalReviews > 0
      ? Number(
          (
            testimonials.reduce((sum, item) => sum + (item.rating || 5), 0) /
            totalReviews
          ).toFixed(1)
        )
      : null;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Client Reviews & Testimonials',
        item: `${SITE_URL}/reviews`,
      },
    ],
  };

  const localBusinessReviewSchema = {
    '@context': 'https://schema.org',
    ...buildLocalBusinessSchema(siteInfo),
    ...(totalReviews > 0 && averageRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: averageRating,
            reviewCount: totalReviews,
            bestRating: 5,
            worstRating: 1,
          },
          review: testimonials.slice(0, 12).map((t) => ({
            '@type': 'Review',
            author: {
              '@type': 'Person',
              name: t.clientName,
            },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: t.rating,
              bestRating: 5,
              worstRating: 1,
            },
            reviewBody: t.reviewText,
          })),
        }
      : {}),
  };

  return (
    <main className="min-h-screen bg-[#F7EBDD] text-[#131312]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(localBusinessReviewSchema) }}
      />

      {/* 01. HEADER */}
      <section className="bg-[#131312] text-white py-12 sm:py-16 border-b border-white/10">
        <div className="section-container">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 text-xs uppercase tracking-wider text-white/60"
          >
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span aria-current="page" className="text-white">
              Client Reviews &amp; Testimonials
            </span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="label-tech text-[#D85A30]">
                Real Factory Feedback · Bhavnagar &amp; Pan-India
              </p>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-black leading-tight">
                Client Reviews &amp; Dispatch Testimonials
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                See why factory owners, shipyards, warehouses, and GIDC contractors trust Bala Enterprise for cranes, hoists, winches, and material handling equipment.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <OpenQuickEnquiryButton
                label="Get Instant Quote"
                className="min-h-11 inline-flex items-center px-5 py-3 bg-[#D85A30] hover:bg-[#c24a24] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              />
              {siteInfo.instagramUrl && (
                <a
                  href={siteInfo.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-11 inline-flex items-center gap-2 border border-white/25 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition-colors"
                >
                  <span>Follow on Instagram</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {totalReviews > 0 && averageRating && (
            <div className="mt-8 inline-flex flex-wrap items-center gap-4 bg-white/5 border border-white/10 px-5 py-3">
              <div className="flex items-center gap-1 text-[#FFB800]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <span className="text-sm font-bold">
                {averageRating} / 5 Average Rating across {totalReviews} Verified Client{' '}
                {totalReviews === 1 ? 'Review' : 'Reviews'}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* 02. VIDEO TESTIMONIALS & WORKSHOP PROOF */}
      <section className="section-container py-12 border-b border-black/10">
        <div className="mb-8">
          <p className="label-tech text-[#D85A30]">Video Proof</p>
          <h2 className="heading-section font-black uppercase mt-1">
            Customer Review Videos &amp; Workshop Testing
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-black/10 shadow-sm overflow-hidden">
            <div className="relative aspect-video bg-[#131312]">
              <video
                src="/Costomer_review.webm"
                muted
                loop
                playsInline
                controls
                preload="none"
                poster="/Images_Factory/front_main.png"
                className="w-full h-full object-cover"
              >
                Your browser does not support playing videos.
              </video>
            </div>
            <div className="p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D85A30]">
                <PlayCircle className="h-4 w-4" />
                <span>Verified Client Review</span>
              </div>
              <h3 className="font-heading text-base font-bold text-[#131312]">
                Customer Feedback on Cranes &amp; Hoists
              </h3>
              <p className="text-xs sm:text-sm text-[#131312]/70">
                Hear directly from industrial buyers on build quality, load performance, and dispatch reliability.
              </p>
            </div>
          </div>

          <div className="bg-white border border-black/10 shadow-sm overflow-hidden">
            <div className="relative aspect-video bg-[#131312]">
              <video
                src="/Factory_visit.webm"
                muted
                loop
                playsInline
                controls
                preload="none"
                poster="/Images_Factory/inside_factory.png"
                className="w-full h-full object-cover"
              >
                Your browser does not support playing videos.
              </video>
            </div>
            <div className="p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D85A30]">
                <PlayCircle className="h-4 w-4" />
                <span>Bhavnagar GIDC Workshop</span>
              </div>
              <h3 className="font-heading text-base font-bold text-[#131312]">
                Inside Fabrication &amp; Load Testing
              </h3>
              <p className="text-xs sm:text-sm text-[#131312]/70">
                Walk inside our workshop to inspect steel fabrication, motor fitting, and pre-dispatch testing.
              </p>
            </div>
          </div>

          {videoTestimonials.map((item) => {
            const yt = extractYouTubeEmbedUrl(item.mediaUrl);
            return (
              <div
                key={String(item._id)}
                className="bg-white border border-black/10 shadow-sm overflow-hidden"
              >
                <div className="relative aspect-video bg-[#131312]">
                  {yt ? (
                    <iframe
                      src={yt.embedUrl}
                      title={`${item.clientName} Testimonial Video`}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                    />
                  ) : (
                    <video
                      src={item.mediaUrl}
                      controls
                      playsInline
                      preload="none"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="p-5 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D85A30]">
                    {SOURCE_LABELS[item.source] || 'Verified Client'}
                  </span>
                  <h3 className="font-heading text-base font-bold text-[#131312]">
                    {item.clientName}
                    {item.companyName ? ` — ${item.companyName}` : ''}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#131312]/75">
                    &ldquo;{item.reviewText}&rdquo;
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 03. ALL WRITTEN & PHOTO TESTIMONIALS */}
      <section className="section-container py-12 border-b border-black/10">
        <div className="mb-8">
          <p className="label-tech text-[#D85A30]">Buyer Stories</p>
          <h2 className="heading-section font-black uppercase mt-1">
            All Verified Client Testimonials
          </h2>
        </div>

        {testimonials.length === 0 ? (
          <div className="bg-white border border-black/10 p-8 text-center text-sm text-[#131312]/70">
            Client reviews are being updated. Contact our team for recent Gujarat &amp; pan-India client references.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <article
                key={String(t._id)}
                className="bg-white border border-black/10 p-6 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-[#D85A30]">
                      {Array.from({ length: t.rating || 5 }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <span className="bg-[#FAF9F6] border border-black/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#131312]/75">
                      {SOURCE_LABELS[t.source] || 'Verified Client'}
                    </span>
                  </div>

                  {t.mediaType === 'image' && t.mediaUrl && (
                    <div className="relative aspect-[4/3] w-full overflow-hidden border border-black/10 bg-[#FAF9F6]">
                      <Image
                        src={t.mediaUrl}
                        alt={`${t.clientName} ${t.equipmentBought || 'equipment'} feedback`}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 400px"
                        className="object-cover"
                      />
                    </div>
                  )}

                  <p className="text-sm text-[#131312]/85 leading-relaxed italic">
                    &ldquo;{t.reviewText}&rdquo;
                  </p>
                </div>

                <div className="border-t border-black/10 pt-4 space-y-1.5">
                  <p className="font-heading text-sm font-black uppercase text-[#131312]">
                    {t.clientName}
                  </p>
                  {t.companyName && (
                    <p className="text-xs font-semibold text-[#131312]/70">
                      {t.companyName}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 text-[11px] text-[#131312]/65 pt-1">
                    {t.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#D85A30]" />
                        {t.location}
                      </span>
                    )}
                    {t.equipmentBought && (
                      <span className="inline-flex items-center gap-1">
                        <PackageCheck className="h-3 w-3 text-[#D85A30]" />
                        {t.equipmentBought}
                      </span>
                    )}
                  </div>
                  {t.instagramPostUrl && (
                    <a
                      href={t.instagramPostUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D85A30] hover:underline pt-1"
                    >
                      View Post on Instagram <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 04. RECENT PROJECT CASE STUDIES LINK */}
      {projects.length > 0 && (
        <section className="section-container py-10 border-b border-black/10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="label-tech text-[#D85A30]">Installed Across India</p>
              <h2 className="font-heading text-xl font-black uppercase">
                Explore Detailed Factory Installation Case Studies
              </h2>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#131312] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#D85A30] transition-colors"
            >
              <span>View Factory Photos &amp; Projects</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* 05. BOTTOM QUOTE CTA */}
      <section className="bg-[#131312] text-white py-14">
        <div className="section-container max-w-3xl text-center space-y-4">
          <p className="label-tech text-[#D85A30]">500+ Cranes &amp; Hoists Supplied</p>
          <h2 className="heading-section font-black uppercase">
            Ready to Order Heavy-Duty Lifting Equipment?
          </h2>
          <p className="text-xs sm:text-sm text-white/75 max-w-xl mx-auto">
            Share your required machine category and load weight in 10 seconds to receive pricing with 18% GST billing.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <OpenQuickEnquiryButton
              label="Open Instant Enquiry"
              className="min-h-12 inline-flex items-center px-6 py-3 bg-[#D85A30] hover:bg-[#c24a24] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            />
            <Link
              href="/products"
              className="min-h-12 inline-flex items-center px-6 py-3 border border-white/25 text-white text-xs font-bold uppercase tracking-wider hover:border-white transition-colors"
            >
              Browse Equipment Catalog
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

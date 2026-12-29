import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import FactoryGallery from '@/components/public/FactoryGallery';
import { PlayCircle, ArrowRight } from 'lucide-react';
import { connectToDatabase } from '@/lib/mongoose';
import { Category } from '@/models/Category';
import { Project } from '@/models/Project';
import { Product } from '@/models/Product';

export const metadata: Metadata = {
  title: 'Workshop & Factory Photos | Bala Enterprise',
  description:
    'Take a virtual tour of our heavy-duty crane manufacturing plant, assembly bays, test rigs, and watch customer feedback in Bhavnagar GIDC.',
  alternates: {
    canonical: '/projects',
  },
};

export const dynamic = 'force-dynamic';

export default async function FactoryTourPage() {
  await connectToDatabase();
  const [categories, projects] = await Promise.all([
    Category.find({ status: 'active' }).sort({ sortOrder: 1 }).select('_id name slug').lean(),
    Project.find({ status: 'active' })
      .populate({ path: 'product', select: 'name slug', model: Product })
      .sort({ completedDate: -1, createdAt: -1 })
      .limit(12)
      .lean(),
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
        name: 'Factory Tour',
        item: 'https://www.balaenterprise.in/projects',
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

      {/* Header section (Dark) */}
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
              src="/Images_Factory/factory_hangar_refined.png"
              alt="Bala Enterprise Factory"
              fill
              priority
              className="object-cover object-center opacity-25 sm:opacity-60 hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-[#D85A30]/25 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1A1A18] via-[#1A1A18]/75 sm:via-[#1A1A18]/40 to-transparent" />
          </div>
        </div>
        
        <div className="section-container relative z-10 w-full">
          <div className="max-w-full sm:max-w-[58%] lg:max-w-[60%] space-y-2 sm:space-y-3">
            <p className="label-tech text-[#D85A30] block">
              Bhavnagar GIDC Plant Unit
            </p>
            <h1 className="heading-display uppercase text-white font-black">
              Factory <span className="text-[#D85A30] italic font-medium">Photos & Videos.</span>
            </h1>
            <p className="body-text text-white/80 max-w-xl text-xs sm:text-sm leading-relaxed">
              Explore our heavy-duty manufacturing plant, watch precision machine assembly lines, and see how we craft industry-standard cranes & hoists.
            </p>
          </div>
        </div>
      </div>

      {/* Videos Section (Light Theme Section) */}
      <section className="py-16 sm:py-24 bg-[#F7EBDD] text-[#131312] relative overflow-hidden border-b border-black/10">
        {/* Blueprint Dot Grid Overlay */}
        <div 
          className="absolute inset-0 opacity-40 pointer-events-none" 
          style={{ 
            backgroundImage: 'radial-gradient(circle at 2px 2px, #E5E4DE 1px, transparent 0)', 
            backgroundSize: '20px 20px' 
          }} 
        />

        <div className="section-container max-w-6xl relative z-10">
          <div className="text-center mb-10 sm:mb-14 space-y-2">
            <p className="label-tech text-[#D85A30]">Video Tour</p>
            <h2 className="heading-section text-[#131312] font-black uppercase">
              Our Facility <span className="text-[#D85A30] italic font-medium">In Action.</span>
            </h2>
            <p className="body-text text-[#131312]/80 max-w-xl mx-auto text-xs sm:text-sm leading-relaxed">
              Watch physical manufacturing videos and verified customer reviews straight from our Bhavnagar GIDC plant.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-10">
            {/* Video 1: Factory Tour */}
            <div className="bg-white border border-black/10 hover:border-[#D85A30]/50 transition-all duration-300 relative overflow-hidden group shadow-sm flex flex-col">
              <div className="relative aspect-video w-full bg-[#131312] border-b border-black/10 overflow-hidden">
                <video 
                  src="/Factory_visit.webm"
                  muted
                  loop
                  playsInline
                  controls 
                  className="w-full h-full object-cover" 
                  preload="none"
                  poster="/Images_Factory/inside_factory.png"
                >
                  Your browser does not support playing videos.
                </video>
              </div>
              <div className="p-5 sm:p-7 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <PlayCircle className="w-4 h-4 text-[#D85A30]" />
                    <span className="label-tech !text-[9px] !text-[#D85A30]">Factory Hangar Walkthrough</span>
                  </div>
                  <h3 className="font-heading text-sm sm:text-base font-bold uppercase tracking-wider text-[#131312]">
                    Factory Operations & Machinery
                  </h3>
                  <p className="body-text text-[#131312]/70 text-xs sm:text-sm leading-relaxed mt-2">
                    Take a walkthrough of our factory hangar. Watch structural welding, lathe component tuning, crane end carriages alignment, and load test processes.
                  </p>
                </div>
              </div>
            </div>

            {/* Video 2: Customer Review */}
            <div className="bg-white border border-black/10 hover:border-[#D85A30]/50 transition-all duration-300 relative overflow-hidden group shadow-sm flex flex-col">
              <div className="relative aspect-video w-full bg-[#131312] border-b border-black/10 overflow-hidden">
                <video 
                  src="/Costomer_review.webm"
                  muted
                  loop
                  playsInline
                  controls 
                  className="w-full h-full object-cover" 
                  preload="none"
                  poster="/Images_Factory/front_main.png"
                >
                  Your browser does not support playing videos.
                </video>
              </div>
              <div className="p-5 sm:p-7 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <PlayCircle className="w-4 h-4 text-[#D85A30]" />
                    <span className="label-tech !text-[9px] !text-[#D85A30]">Verified Client Testimony</span>
                  </div>
                  <h3 className="font-heading text-sm sm:text-base font-bold uppercase tracking-wider text-[#131312]">
                    Customer Review & Feedback
                  </h3>
                  <p className="body-text text-[#131312]/70 text-xs sm:text-sm leading-relaxed mt-2">
                    Watch verified client testimonials. Industrial crane operators and factory purchase managers explain why they buy their lifting gear from Bala Enterprise.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Production Facilities Bento Gallery */}
      <div className="relative z-10">
        <FactoryGallery />
      </div>

      {/* Case Study Installations & Equipment Links */}
      {projects.length > 0 && (
        <section className="section-container py-12 relative z-10 border-t border-black/10">
          <p className="label-tech text-[#D85A30]">Installed Machinery</p>
          <h2 className="heading-section font-black uppercase mt-1 mb-6">
            Client Installations &amp; Projects
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((proj) => {
              const projProd =
                proj.product && typeof proj.product === 'object' && 'slug' in proj.product
                  ? (proj.product as unknown as { name: string; slug: string })
                  : undefined;
              return (
                <article
                  key={String(proj._id)}
                  className="bg-white border border-black/10 p-6 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-2">
                    {proj.location && (
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#D85A30] block">
                        {proj.location}
                      </span>
                    )}
                    <h3 className="font-heading text-base font-bold text-[#131312]">
                      <Link href={`/projects/${proj.slug}`} className="hover:text-[#D85A30] transition-colors">
                        {proj.title}
                      </Link>
                    </h3>
                    {proj.description && (
                      <p className="text-xs text-[#131312]/70 line-clamp-2">{proj.description}</p>
                    )}
                  </div>
                  <div className="pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <Link
                      href={`/projects/${proj.slug}`}
                      className="font-bold uppercase tracking-wider text-[#D85A30] inline-flex items-center gap-1 hover:underline"
                    >
                      View Case Study <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    {projProd && (
                      <Link
                        href={`/products/${projProd.slug}`}
                        className="font-semibold text-[#131312]/80 hover:text-[#D85A30] hover:underline"
                      >
                        {projProd.name}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Equipment Categories Internal Links */}
      {categories.length > 0 && (
        <nav aria-label="Equipment categories" className="section-container pb-14 pt-6 relative z-10 border-t border-black/10">
          <p className="label-tech text-[#D85A30] mb-1">Explore Our Catalog</p>
          <h2 className="font-heading text-lg font-black uppercase mb-4">Browse Machinery by Category</h2>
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
  );
}

import { connectToDatabase } from '@/lib/mongoose';
import { Category } from '@/models/Category';
import { Project } from '@/models/Project';
import { ProjectImage } from '@/models/ProjectImage';
import ImageGallery from '@/components/public/ImageGallery';
import Link from 'next/link';
import { ArrowLeft, Calendar, MapPin, Building, Package2 } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { SITE_URL } from '@/lib/site-config';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getProjectDetails(slug: string) {
  await connectToDatabase();

  const project = await Project.findOne({ slug, status: 'active' })
    .populate({
      path: 'product',
      select: 'name slug category',
      populate: { path: 'category', select: 'name slug', model: Category },
    })
    .lean();

  if (!project) return null;

  const images = await ProjectImage.find({ project: project._id })
    .sort({ sortOrder: 1 })
    .select('url sortOrder')
    .lean();

  const populatedProduct =
    project.product && typeof project.product === 'object' && 'name' in project.product
      ? (project.product as unknown as {
          name: string;
          slug: string;
          category?: { name?: string; slug?: string };
        })
      : undefined;

  return {
    ...project,
    _id: String(project._id),
    product: populatedProduct
      ? {
          name: populatedProduct.name,
          slug: populatedProduct.slug,
          category:
            populatedProduct.category?.slug && populatedProduct.category?.name
              ? { name: populatedProduct.category.name, slug: populatedProduct.category.slug }
              : undefined,
        }
      : undefined,
    images: images.map((img) => ({
      url: img.url,
      sortOrder: img.sortOrder,
    })),
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectDetails(slug);

  if (!project) {
    return {
      title: 'Project Case Study Not Found | Bala Enterprise',
    };
  }

  const industryInfo = project.industryType ? ` for the ${project.industryType} Industry` : '';
  const title = `${project.title} | Bala Enterprise Portfolio`;
  const description =
    project.description ||
    `Case study on our crane commissioning installation located in ${project.location || 'India'}${industryInfo}.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/projects/${project.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/projects/${project.slug}`,
      type: 'article',
    },
  };
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const project = await getProjectDetails(slug);

  if (!project) {
    notFound();
  }

  return (
    <div className="bg-[#FAF9F6] min-h-screen text-[#1A1A18] relative overflow-hidden">
      {/* Engineering blueprint dot grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#E5E4DE_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none" />
      {/* Page Header — Side-by-side text + image on ALL screens */}
      <div className="relative bg-[#1A1A18] text-white overflow-hidden py-8 sm:py-12 md:py-16 lg:py-20 border-b border-[#2A2A28]">
        <div className="absolute top-0 right-0 h-full w-full sm:w-[45%] lg:w-[50%] bg-[#1A1A18] sm:origin-top-right sm:transform sm:skew-x-[-15deg] sm:translate-x-[10%] z-0 overflow-hidden sm:border-l sm:border-white/10">
          <div className="absolute inset-0 sm:transform sm:skew-x-[15deg] sm:-translate-x-[10%] w-full sm:w-[130%] h-full">
            <Image
              src="/Image_from_internet/pexels-cmrcn-29224595.jpg"
              alt={project.title}
              fill
              priority
              className="object-cover object-center opacity-25 sm:opacity-70 hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-[#D85A30]/25 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1A1A18] via-[#1A1A18]/75 sm:via-[#1A1A18]/40 to-transparent" />
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
          <div className="max-w-full sm:max-w-[55%] lg:max-w-[60%] space-y-2 sm:space-y-3">
            <span className="text-[#D85A30] text-[10px] sm:text-xs uppercase tracking-[0.15em] sm:tracking-[0.2em] font-bold block">
              Case Study Installation
            </span>
            <h1 className="font-heading text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tight leading-[1.1] text-white">
              {project.title}
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10">
        {/* Back Link */}
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#888780] hover:text-[#1A1A18] mb-8 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Images Section */}
          <div className="lg:col-span-8 space-y-6">
            <ImageGallery images={project.images || []} title={project.title} />

            {/* Description */}
            {project.description && (
              <div className="space-y-3 pt-4">
                <h2 className="font-heading text-xl font-bold text-[#1A1A18]">Project Overview</h2>
                <div className="text-sm text-[#888780] leading-relaxed whitespace-pre-wrap">
                  {project.description}
                </div>
              </div>
            )}
          </div>

          {/* Details Panel */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white/40 backdrop-blur-sm border border-black/5 p-6 space-y-4 rounded-lg relative overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
              {/* Corner Tag Accent */}
              <div className="absolute top-0 left-0 w-1.5 h-4 bg-[#D85A30]" />
              <h3 className="font-heading text-lg font-bold text-[#1A1A18] border-b border-black/5 pb-2">
                Project Details
              </h3>

              <ul className="space-y-4 text-sm">
                {project.clientName && (
                  <li className="flex items-start gap-3">
                    <Building className="h-4 w-4 text-[#D85A30] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#1A1A18]">Client</p>
                      <p className="text-[#888780] mt-0.5">{project.clientName}</p>
                    </div>
                  </li>
                )}

                {project.industryType && (
                  <li className="flex items-start gap-3">
                    <Building className="h-4 w-4 text-[#D85A30] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#1A1A18]">Industry Type</p>
                      <p className="text-[#888780] mt-0.5">{project.industryType}</p>
                    </div>
                  </li>
                )}

                {project.location && (
                  <li className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-[#D85A30] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#1A1A18]">Installation Site</p>
                      <p className="text-[#888780] mt-0.5">{project.location}</p>
                    </div>
                  </li>
                )}

                {project.completedDate && (
                  <li className="flex items-start gap-3">
                    <Calendar className="h-4 w-4 text-[#D85A30] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#1A1A18]">Commissioned Date</p>
                      <p className="text-[#888780] mt-0.5">
                        {new Date(project.completedDate).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                        })}
                      </p>
                    </div>
                  </li>
                )}

                {project.product && (
                  <li className="flex items-start gap-3">
                    <Package2 className="h-4 w-4 text-[#D85A30] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#1A1A18]">Equipment Used</p>
                      <Link
                        href={`/products/${project.product.slug}`}
                        className="text-[#D85A30] hover:underline font-semibold mt-0.5 block"
                      >
                        {project.product.name}
                      </Link>
                      {project.product.category && (
                        <Link
                          href={`/products/category/${project.product.category.slug}`}
                          className="text-xs text-[#1A1A18]/70 hover:text-[#D85A30] hover:underline mt-1 block"
                        >
                          Category: {project.product.category.name} →
                        </Link>
                      )}
                    </div>
                  </li>
                )}
              </ul>
            </div>

            <div className="bg-[#1A1A18] text-white p-6 space-y-4 rounded-md">
              <h4 className="font-heading text-base font-bold text-white">Need a Similar Setup?</h4>
              <p className="text-sm text-[#888780] leading-relaxed">
                Contact our factory for customized industrial material handling setups to suit your factory specifications.
              </p>
              <Link
                href="/contact"
                className="block w-full text-center py-2.5 bg-[#D85A30] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors rounded-sm"
              >
                Request Quotation
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

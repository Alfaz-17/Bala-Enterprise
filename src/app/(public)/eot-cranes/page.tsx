import { publicProductImageFilter } from '@/lib/product-images';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import {
  CheckCircle2,
  Factory,
  Phone,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { connectToDatabase } from '@/lib/mongoose';
import { Category } from '@/models/Category';
import { Product } from '@/models/Product';
import { ProductImage } from '@/models/ProductImage';
import ProductCard from '@/components/public/ProductCard';
import EnquiryForm from '@/components/public/EnquiryForm';
import TrackedLink from '@/components/analytics/TrackedLink';
import { OpenQuickEnquiryButton } from '@/components/public/QuickEnquiryProvider';
import {
  buildLocalBusinessSchema,
  buildPublicSiteInfo,
  SITE_URL,
} from '@/lib/site-config';
import { getSiteSettingsMap } from '@/lib/site-data.server';
import { buildPageSeoTitle, safeJsonLd } from '@/lib/seo';

const PAGE_TITLE = buildPageSeoTitle('EOT Crane Manufacturer & Crane Price India');
const PAGE_DESCRIPTION =
  'Custom Single & Double Girder EOT cranes (1T–50T), jib cranes, floor cranes & wire rope hoists in Bhavnagar, Gujarat. Factory tested with 18% GST quote.';

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    'EOT crane',
    'EOT crane manufacturer',
    'crane manufacturer',
    'crane equipment',
    'crane price',
    'hand crane',
    'single girder EOT crane',
    'double girder EOT crane',
    'EOT crane Bhavnagar Gujarat',
  ],
  alternates: {
    canonical: '/eot-cranes',
  },
  openGraph: {
    title: `${PAGE_TITLE} | Bala Enterprise`,
    description: PAGE_DESCRIPTION,
    url: `${SITE_URL}/eot-cranes`,
    type: 'website',
    images: [
      {
        url: '/Images_Factory/factory_hangar_refined.png',
        width: 1200,
        height: 630,
        alt: 'EOT Crane Manufacturing Workshop at Bala Enterprise Bhavnagar',
      },
    ],
  },
};

export const dynamic = 'force-dynamic';

const CRANE_TYPES = [
  {
    name: 'Single Girder EOT Crane',
    capacity: '1 Ton to 15 Ton',
    desc: 'Cost-effective overhead bridge crane with underslung CD1 wire rope hoist or electric chain hoist for GIDC sheds, fabrication bays, and machine shops.',
  },
  {
    name: 'Double Girder EOT Crane',
    capacity: '5 Ton to 50 Ton',
    desc: 'Heavy-duty box-girder overhead crane with top-running crab trolley for steel plants, foundries, shipyards, and continuous high-bay lifting.',
  },
  {
    name: 'Underslung & Jib Cranes',
    capacity: '500 kg to 5 Ton',
    desc: 'Space-saving pillar jib cranes and ceiling-hung underslung cranes for CNC loading, localized assembly cells, and low-headroom bays.',
  },
  {
    name: 'Mobile Floor & Hand Cranes',
    capacity: '500 kg to 5 Ton',
    desc: 'Portable hydraulic workshop floor cranes, gantry frames, and manual chain pulley blocks for flexible lifting without fixed overhead girders.',
  },
];

const CRANE_PRICE_FACTORS = [
  {
    parameter: 'Load Capacity (SWL)',
    options: '1 Ton, 2 Ton, 3 Ton, 5 Ton, 10 Ton, 20 Ton, up to 50 Ton',
    impact: 'Determines girder steel section, hoist motor kW, and wire rope size',
  },
  {
    parameter: 'Bridge Span (Bay Width)',
    options: '6m, 8m, 10m, 12m, 15m, 18m+ custom fabricated',
    impact: 'Controls main girder fabrication weight & deflection margin',
  },
  {
    parameter: 'Lifting Height & Duty Class',
    options: '6m to 15m+ lift · Light (M3), Medium (M5), Heavy (M7)',
    impact: 'Sets drum rope capacity, cooling duty, and gearbox grade',
  },
  {
    parameter: 'Hoist & Control Type',
    options: 'CD1 Wire Rope Hoist, Electric Chain Hoist, VFD + Radio Remote',
    impact: 'Adds precision creep speed, soft start/stop & wireless safety',
  },
  {
    parameter: 'Runway Rail & Scope',
    options: 'Crane bridge only vs full gantry rail, DSL busbar & erection',
    impact: 'Tailored to whether your factory shed already has crane rails',
  },
];

const EOT_FAQS = [
  {
    question: 'What information do you need to share an exact EOT crane price?',
    answer:
      'Share four quick specs: required load capacity (in Tons), crane span between rails (in meters or feet), hook lifting height, and your delivery city. Our Bhavnagar engineers send a formal GST quotation within 24 hours.',
  },
  {
    question: 'Should I pick Single Girder or Double Girder EOT crane equipment?',
    answer:
      'Up to 10–15 Tons on standard spans, a Single Girder EOT crane is lighter on building columns and lower in cost. For 15–50 Tons, heavy continuous duty cycles, or maximum hook height, choose a Double Girder EOT crane.',
  },
  {
    question: 'Do you also supply wire rope hoists, geared trolleys, and hand cranes separately?',
    answer:
      'Yes. You can order standalone CD1 wire rope hoists, DHS/HHBB electric chain hoists, manual geared trolleys, or portable hydraulic floor cranes directly from ready stock.',
  },
  {
    question: 'Do Bala Enterprise cranes come with factory load testing and GST invoices?',
    answer:
      'Every crane, hoist, and winch assembly undergoes brake and load verification at our Bhavnagar GIDC workshop and ships with an official 18% GST tax invoice for full Input Tax Credit.',
  },
];

export default async function EotCranesPage() {
  await connectToDatabase();
  const [settingsMap, craneCats, categories] = await Promise.all([
    getSiteSettingsMap(),
    Category.find({
      slug: {
        $in: [
          'eot-crane',
          'wire-rope-hoist',
          'chain-block',
          'hydraulic-floor-crane',
          'manual-geared-trolley',
        ],
      },
      status: 'active',
    })
      .select('_id name slug')
      .lean(),
    Category.find({ status: 'active' })
      .sort({ sortOrder: 1 })
      .select('_id name slug')
      .lean(),
  ]);

  const siteInfo = buildPublicSiteInfo(settingsMap);
  const craneCatIds = craneCats.map((c) => c._id);

  const products = craneCatIds.length
    ? await Product.find({
        category: { $in: craneCatIds },
        status: 'active',
      })
        .populate('category', 'name slug')
        .sort({ featured: -1, createdAt: -1 })
        .limit(8)
        .lean()
    : [];

  const productIds = products.map((p) => p._id);
  const thumbnails = productIds.length
    ? await ProductImage.find({ ...publicProductImageFilter, product: { $in: productIds } })
        .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1 })
        .select('product url altText')
        .lean()
    : [];
  const thumbMap = new Map<string, (typeof thumbnails)[number]>();
  for (const t of thumbnails) {
    const pid = String(t.product);
    if (!thumbMap.has(pid)) thumbMap.set(pid, t);
  }

  const mappedProducts = products.map((p) => ({
    ...p,
    _id: String(p._id),
    category:
      p.category && typeof p.category === 'object'
        ? {
            name: (p.category as { name?: string }).name,
            slug: (p.category as { slug?: string }).slug,
          }
        : String(p.category),
    thumbnail: thumbMap.get(String(p._id))?.url,
    thumbnailAlt:
      thumbMap.get(String(p._id))?.altText || `${p.name} crane & hoist equipment`,
  }));

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'EOT Cranes & Crane Equipment',
        item: `${SITE_URL}/eot-cranes`,
      },
    ],
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: EOT_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };

  const localBusinessSchema = {
    '@context': 'https://schema.org',
    ...buildLocalBusinessSchema(siteInfo, { includeGeo: true }),
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#131312]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(localBusinessSchema) }}
      />

      {/* 01. HERO */}
      <section className="relative bg-[#131312] text-white overflow-hidden py-10 sm:py-16 border-b border-white/10">
        <div className="section-container relative z-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 text-xs uppercase tracking-wider text-white/60"
          >
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span aria-current="page" className="text-white">
              EOT Cranes &amp; Crane Equipment
            </span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="label-tech text-[#D85A30]">
                ISO 9001:2015 Certified Crane Manufacturer · Bhavnagar, Gujarat
              </p>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-black leading-tight">
                EOT Crane Manufacturer &amp; Industrial Crane Equipment
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl">
                Custom-built Single Girder &amp; Double Girder EOT cranes (1 Ton to 50 Ton), jib cranes, portable floor cranes, and heavy-duty wire rope hoists—load tested at our Bhavnagar factory with pan-India dispatch and 18% GST billing.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <OpenQuickEnquiryButton
                  label="Get EOT Crane Price"
                  className="min-h-12 inline-flex items-center px-6 py-3 bg-[#D85A30] hover:bg-[#c24a24] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                />
                <TrackedLink
                  href={`tel:${siteInfo.phone}`}
                  trackingType="phone"
                  trackingSource="eot-cranes-hero"
                  trackingPhone={siteInfo.phone}
                  className="min-h-12 inline-flex items-center gap-2 border border-white/25 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:border-white transition-colors"
                >
                  <Phone className="h-4 w-4 text-[#D85A30]" />
                  Call {siteInfo.phoneDisplay}
                </TrackedLink>
                <a
                  href="#crane-quote"
                  className="min-h-12 inline-flex items-center border border-white/20 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 transition-colors"
                >
                  Send Span &amp; Load Specs ↓
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] border border-white/15 bg-white/5 p-2">
                <Image
                  src="/Images_Factory/factory_hangar_refined.png"
                  alt="Bala Enterprise EOT crane fabrication and testing bay"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02. CRANE TYPES */}
      <section className="section-container py-12 sm:py-16 border-b border-black/10">
        <div className="max-w-2xl mb-8">
          <p className="label-tech text-[#D85A30]">Overhead &amp; Floor Systems</p>
          <h2 className="heading-section font-black uppercase mt-1">
            Industrial Crane Systems We Build &amp; Supply
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CRANE_TYPES.map((crane) => (
            <div
              key={crane.name}
              className="bg-white border border-black/10 p-6 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="space-y-2">
                <span className="inline-block bg-[#D85A30]/10 border border-[#D85A30]/30 text-[#D85A30] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
                  {crane.capacity}
                </span>
                <h3 className="font-heading text-base font-black uppercase text-[#131312]">
                  {crane.name}
                </h3>
                <p className="text-xs sm:text-sm text-[#131312]/75 leading-relaxed">
                  {crane.desc}
                </p>
              </div>
              <a
                href="#crane-quote"
                className="text-xs font-bold uppercase tracking-wider text-[#D85A30] hover:underline"
              >
                Request Price Quote →
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* 03. CRANE PRICE MATRIX */}
      <section className="bg-[#F7EBDD] py-12 sm:py-16 border-b border-black/10">
        <div className="section-container">
          <div className="max-w-2xl mb-6">
            <p className="label-tech text-[#D85A30]">Budgeting &amp; Sizing</p>
            <h2 className="heading-section font-black uppercase mt-1">
              What Determines Your EOT Crane Price?
            </h2>
            <p className="text-xs sm:text-sm text-[#131312]/75 mt-2 leading-relaxed">
              Every factory shed has a different span and duty cycle. Confirming these 5 specs gets you an accurate manufacturer quote without overpaying for oversized steel.
            </p>
          </div>

          <div className="overflow-x-auto border border-black/10 bg-white shadow-sm">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#131312] text-white uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Specification</th>
                  <th className="px-4 py-3">Standard Options</th>
                  <th className="px-4 py-3">How It Affects Crane Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {CRANE_PRICE_FACTORS.map((row, idx) => (
                  <tr
                    key={row.parameter}
                    className={idx % 2 === 0 ? 'bg-[#FAF9F6]' : 'bg-white'}
                  >
                    <th scope="row" className="px-4 py-3 font-bold text-[#131312]">
                      {row.parameter}
                    </th>
                    <td className="px-4 py-3 text-[#131312]/80">{row.options}</td>
                    <td className="px-4 py-3 text-[#131312]/75">{row.impact}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 04. RELATED CRANE & HOIST STOCK */}
      {mappedProducts.length > 0 && (
        <section className="section-container py-12 sm:py-16 border-b border-black/10">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p className="label-tech text-[#D85A30]">Ready Equipment &amp; Hoists</p>
              <h2 className="heading-section font-black uppercase mt-1">
                Hoists, Floor Cranes, Chain Blocks &amp; Trolleys
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs font-bold uppercase tracking-wider text-[#D85A30] hover:underline"
            >
              Browse All Material Handling Products →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {mappedProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 05. FAQS */}
      <section className="section-container py-12 border-b border-black/10">
        <p className="label-tech text-[#D85A30]">Buyer Questions</p>
        <h2 className="heading-section font-black uppercase mt-1 mb-5">
          EOT Crane &amp; Crane Equipment FAQs
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {EOT_FAQS.map((faq) => (
            <article key={faq.question} className="bg-white border border-black/10 p-5">
              <h3 className="font-bold text-sm text-[#131312]">{faq.question}</h3>
              <p className="mt-2 text-sm text-[#131312]/75 leading-relaxed">
                {faq.answer}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 06. QUOTE FORM */}
      <section id="crane-quote" className="scroll-mt-24 py-12 sm:py-16 bg-[#F7EBDD]">
        <div className="section-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-[#131312] text-white p-6 sm:p-8 space-y-5">
              <p className="label-tech text-[#D85A30]">Direct Manufacturer Quote</p>
              <h2 className="font-heading text-xl sm:text-2xl font-black uppercase">
                Get Custom EOT Crane Drawing &amp; Price Quote
              </h2>
              <ul className="space-y-3 text-xs sm:text-sm text-white/80">
                <li className="flex items-start gap-2.5">
                  <Factory className="h-4 w-4 text-[#D85A30] shrink-0 mt-0.5" />
                  <span>Built in Bhavnagar GIDC, Gujarat with tested structural girders.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#D85A30] shrink-0 mt-0.5" />
                  <span>100% overload &amp; brake tested before dispatch.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Wrench className="h-4 w-4 text-[#D85A30] shrink-0 mt-0.5" />
                  <span>Full 18% GST tax invoice + spares &amp; technical support.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#D85A30] shrink-0 mt-0.5" />
                  <span>Serving Bhavnagar, Alang, Rajkot, Ahmedabad, Surat, Vadodara &amp; Pan-India.</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <EnquiryForm
                sourcePage="eot-cranes-page"
                initialEquipment="EOT Crane / Overhead Crane"
                categoryOptions={categories.map((c) => ({
                  _id: String(c._id),
                  name: c.name,
                  slug: c.slug,
                }))}
                title="Request EOT Crane Price Quote"
                subtitle="Mention capacity (Ton), span width, lift height, and delivery city."
                defaultMessage="Please share EOT crane price and specifications."
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

import { Phone, Mail, MapPin, Clock, CheckCircle2, ClipboardList, MessageSquare } from 'lucide-react';
import EnquiryForm from '@/components/public/EnquiryForm';
import TrackedLink from '@/components/analytics/TrackedLink';
import type { Metadata } from 'next';
import Image from 'next/image';
import { connectToDatabase } from '@/lib/mongoose';
import { SiteSettings } from '@/models/SiteSettings';
import { Category } from '@/models/Category';
import { Product } from '@/models/Product';
import { buildPublicSiteInfo, DEFAULT_SITE_INFO, SITE_URL } from '@/lib/site-config';
import { buildProductSeoEnrichment } from '@/lib/catalog-seo';

export const metadata: Metadata = {
  title: 'Request a Quote & Contact Us | Bala Enterprise',
  description:
    'Request a fast price quote for cranes, hoists, winches, stackers, and pallet trucks from Bala Enterprise in Bhavnagar, Gujarat. Reply within 24 hours with GST billing.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Request a Quote & Contact Us | Bala Enterprise',
    description:
      'Request a price quote or contact Bala Enterprise in Bhavnagar, Gujarat for industrial cranes, hoists, and material handling equipment.',
    url: `${SITE_URL}/contact`,
    type: 'website',
  },
};

export const dynamic = 'force-dynamic';

interface ContactPageProps {
  searchParams: Promise<{ product?: string; category?: string }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const resolvedParams = await searchParams;

  await connectToDatabase();
  const [settings, categories, products] = await Promise.all([
    SiteSettings.find().lean(),
    Category.find({ status: 'active' }).sort({ sortOrder: 1 }).select('_id name slug').lean(),
    Product.find({ status: 'active' })
      .populate('category', 'name slug')
      .select('_id name slug capacity capacityUnit category')
      .sort({ featured: -1, name: 1 })
      .limit(150)
      .lean(),
  ]);

  const settingsMap: Record<string, string> = {};
  for (const s of settings) {
    settingsMap[s.settingKey] = s.settingValue;
  }

  const siteInfo = buildPublicSiteInfo(settingsMap);
  const phoneDisplay = siteInfo.phoneDisplay;
  const phoneLink = siteInfo.phone;
  const email = siteInfo.email;
  const address = siteInfo.address;
  const googleMapsUrl = siteInfo.googleMapsUrl;

  const categoryOptions = categories.map((c) => ({
    _id: String(c._id),
    name: c.name,
    slug: c.slug,
  }));

  const equipmentOptions = products.map((p) => {
    const enrichment = buildProductSeoEnrichment(p);
    const cat =
      p.category && typeof p.category === 'object'
        ? (p.category as { name?: string }).name
        : undefined;
    return {
      _id: String(p._id),
      name: enrichment.cleanName,
      slug: p.slug,
      capacityLabel: enrichment.capacityLabel || undefined,
      categoryName: cat,
    };
  });

  // Pre-fill equipment if ?product= or ?category= was passed
  let preselectedEquipment = '';
  if (resolvedParams.product) {
    const qProd = resolvedParams.product.trim().toLowerCase();
    const matched = equipmentOptions.find(
      (item) =>
        item.slug?.toLowerCase() === qProd ||
        item.name.toLowerCase() === qProd
    );
    preselectedEquipment = matched ? (matched._id || matched.name) : resolvedParams.product.trim();
  } else if (resolvedParams.category) {
    const qCat = resolvedParams.category.trim().toLowerCase();
    const matchedCat = categoryOptions.find(
      (cat) => cat.slug.toLowerCase() === qCat || cat.name.toLowerCase() === qCat
    );
    preselectedEquipment = matchedCat ? matchedCat.name : resolvedParams.category.trim();
  }

  const whatsappQuickUrl = `https://wa.me/${siteInfo.whatsapp}?text=${encodeURIComponent(
    'Hello Bala Enterprise, I would like to request a price quote for industrial lifting equipment.'
  )}`;

  const contactDetails = [
    {
      icon: <Phone className="h-5 w-5 text-[#D85A30]" />,
      title: 'Call Our Sales Team',
      details: phoneDisplay,
      sub: 'Mon-Sat, 9:00 AM - 7:00 PM IST',
      href: `tel:${phoneLink}`,
      trackingType: 'phone' as const,
    },
    {
      icon: <MessageSquare className="h-5 w-5 text-green-700" />,
      title: 'WhatsApp Us Directly',
      details: `WhatsApp ${phoneDisplay}`,
      sub: 'Share photos or capacity requirements on WhatsApp',
      href: whatsappQuickUrl,
      trackingType: 'whatsapp' as const,
    },
    {
      icon: <Mail className="h-5 w-5 text-[#D85A30]" />,
      title: 'Email Support',
      details: email,
      sub: 'Replies within 24 business hours',
      href: `mailto:${email}`,
      trackingType: 'email' as const,
    },
    {
      icon: <MapPin className="h-5 w-5 text-[#D85A30]" />,
      title: 'Factory & Office Address',
      details: address,
      sub: 'Open in Google Maps',
      href: googleMapsUrl,
    },
    {
      icon: <Clock className="h-5 w-5 text-[#D85A30]" />,
      title: 'Working Hours',
      details: 'Monday - Saturday: 09:00 AM - 07:00 PM',
      sub: 'Closed on Sundays & public holidays',
    },
  ];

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
        name: 'Request Quote & Contact',
        item: `${SITE_URL}/contact`,
      },
    ],
  };

  const contactPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Request Quote & Contact Bala Enterprise',
    description:
      'Request a price quotation or contact Bala Enterprise in Bhavnagar, Gujarat.',
    url: `${SITE_URL}/contact`,
    mainEntity: {
      '@type': 'LocalBusiness',
      '@id': `${SITE_URL}/#organization`,
      name: 'Bala Enterprise',
      url: SITE_URL,
      telephone: phoneDisplay,
      email: email,
      taxID: DEFAULT_SITE_INFO.gstin,
      areaServed: [
        { '@type': 'City', name: 'Bhavnagar' },
        { '@type': 'AdministrativeArea', name: 'Gujarat' },
      ],
      sameAs: [
        siteInfo.tradeindiaUrl,
        siteInfo.indiamartUrl,
        siteInfo.facebookUrl,
        siteInfo.instagramUrl,
        siteInfo.linkedinUrl,
        siteInfo.youtubeUrl,
      ].filter(Boolean),
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          opens: '09:00',
          closes: '19:00',
        },
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: address,
        addressLocality: 'Bhavnagar',
        addressRegion: 'Gujarat',
        postalCode: '360041',
        addressCountry: 'IN',
      },
    },
  };

  return (
    <div className="bg-[#F7EBDD] min-h-screen text-[#131312] relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactPageSchema).replace(/</g, '\\u003c') }}
      />

      {/* Engineering blueprint dot grid */}
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at 2px 2px, #E5E4DE 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Page Header — Full readable width on mobile, split layout on desktop */}
      <div className="relative bg-[#1A1A18] text-white overflow-hidden py-10 sm:py-14 md:py-16 border-b border-[#2A2A28]">
        <div
          className="absolute inset-0 opacity-15 pointer-events-none z-10"
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />

        <div className="absolute top-0 right-0 h-full w-full sm:w-[45%] lg:w-[50%] bg-[#1A1A18] sm:origin-top-right sm:transform sm:skew-x-[-15deg] sm:translate-x-[10%] z-0 overflow-hidden sm:border-l sm:border-white/10">
          <div className="absolute inset-0 sm:transform sm:skew-x-[15deg] sm:-translate-x-[10%] w-full sm:w-[130%] h-full">
            <Image
              src="/Image_from_internet/pexels-enesbeydilli-30278762.jpg"
              alt="Bala Enterprise Contact Office"
              fill
              priority
              className="object-cover object-center opacity-25 sm:opacity-70"
            />
            <div className="absolute inset-0 bg-[#D85A30]/25 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1A1A18] via-[#1A1A18]/75 sm:via-[#1A1A18]/40 to-transparent" />
          </div>
        </div>

        <div className="section-container relative z-10 w-full">
          <div className="max-w-full sm:max-w-[58%] lg:max-w-[60%] space-y-2.5">
            <p className="label-tech text-[#D85A30] block">
              Request Price Quote &amp; Contact
            </p>
            <h1 className="heading-display uppercase text-white font-black">
              Request a <span className="text-[#D85A30] italic font-medium">Quotation.</span>
            </h1>
            <p className="body-text text-white/85 max-w-xl text-xs sm:text-sm leading-relaxed">
              Tell us what crane, hoist, or lifting equipment you need. Our Bhavnagar team replies within 24 hours with price, delivery time, and GST invoice details.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Layout: Quotation Form First on Mobile */}
      <section className="py-10 sm:py-16 bg-[#F7EBDD] relative overflow-hidden border-b border-black/10">
        <div
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, #E5E4DE 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />

        <div className="section-container relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Quotation Form Column — First on mobile (order-1), Right on desktop (lg:order-2) */}
            <div id="quotation-form" className="order-1 lg:order-2 lg:col-span-7">
              <EnquiryForm
                sourcePage="contactpage"
                initialEquipment={preselectedEquipment}
                equipmentOptions={equipmentOptions}
                categoryOptions={categoryOptions}
                whatsappNumber={siteInfo.whatsapp}
                title="Request a Free Price Quote"
                subtitle="Takes 30 seconds. Pick your machine (or type it below) and enter your phone number."
                submitLabel="Submit Quote Request"
              />
            </div>

            {/* Direct Support + How It Works Column — Second on mobile (order-2), Left on desktop (lg:order-1) */}
            <div className="order-2 lg:order-1 lg:col-span-5 space-y-6">
              {/* Simple 3-Step Guide */}
              <div className="bg-white border border-black/10 p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2.5 border-b border-black/10 pb-3">
                  <ClipboardList className="h-5 w-5 text-[#D85A30] shrink-0" />
                  <h2 className="font-heading text-sm sm:text-base font-black uppercase text-[#131312]">
                    How Quotation Works
                  </h2>
                </div>
                <ol className="space-y-3 text-xs sm:text-sm text-[#131312]/80">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#D85A30] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#131312]">1. Share your requirement:</strong> Choose the machine or mention load capacity (e.g., 2 Ton) and quantity.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#D85A30] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#131312]">2. Quick team callback:</strong> Our Bhavnagar sales team confirms specs, stock, and transport cost.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#D85A30] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#131312]">3. Formal GST quote:</strong> Get clear pricing with 18% GST invoice &amp; pan-India delivery timeline.
                    </span>
                  </li>
                </ol>
              </div>

              {/* Direct Contact Cards */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-black uppercase text-[#131312]">
                  Other Ways to Reach Us
                </h2>
                <div className="grid grid-cols-1 gap-3">
                  {contactDetails.map((detail, idx) => (
                    <div
                      key={idx}
                      className="flex gap-3.5 p-4 bg-white border border-black/10 hover:border-[#D85A30]/40 transition-all duration-300 shadow-sm"
                    >
                      <div className="w-10 h-10 bg-[#FAF9F6] flex items-center justify-center shrink-0 border border-black/10">
                        {detail.icon}
                      </div>
                      <div className="space-y-0.5 font-sans min-w-0">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#131312]/70">
                          {detail.title}
                        </h3>
                        {detail.href ? (
                          detail.trackingType ? (
                            <TrackedLink
                              href={detail.href}
                              trackingType={detail.trackingType}
                              trackingSource="contact-page"
                              trackingPhone={detail.trackingType === 'phone' ? phoneLink : undefined}
                              trackingEmail={detail.trackingType === 'email' ? email : undefined}
                              target={detail.href.startsWith('http') ? '_blank' : undefined}
                              rel={detail.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                              className="block text-sm font-bold text-[#D85A30] hover:underline break-words"
                            >
                              {detail.details}
                            </TrackedLink>
                          ) : (
                            <a
                              href={detail.href}
                              target={detail.href.startsWith('http') ? '_blank' : undefined}
                              rel={detail.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                              className="block text-sm font-bold text-[#D85A30] hover:underline break-words"
                            >
                              {detail.details}
                            </a>
                          )
                        ) : (
                          <p className="text-sm font-bold text-[#131312]">{detail.details}</p>
                        )}
                        <p className="text-xs text-[#131312]/65">{detail.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map Embed Section */}
      <section className="relative w-full h-72 sm:h-96 border-t border-black/10 bg-[#131312]">
        <iframe
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d118943.46914569502!2d72.1009139828458!3d21.751996503923984!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x395f507b53805eb3%3A0xc3cfc2d76587c6b5!2sBhavnagar%2C%20Gujarat!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
          className="absolute inset-0 w-full h-full border-0 filter grayscale contrast-125 opacity-85"
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title="Bala Enterprise Factory Location, Bhavnagar GIDC, Gujarat"
        ></iframe>
      </section>
    </div>
  );
}

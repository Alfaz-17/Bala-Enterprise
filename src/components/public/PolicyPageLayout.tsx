import Link from 'next/link';
import { SITE_URL } from '@/lib/site-config';

export interface PolicySection {
  heading: string;
  body: string[];
}

interface PolicyPageLayoutProps {
  eyebrow: string;
  title: string;
  accentWord: string;
  subtitle: string;
  slug: string;
  breadcrumbLabel: string;
  sections: PolicySection[];
}

export default function PolicyPageLayout({
  eyebrow,
  title,
  accentWord,
  subtitle,
  slug,
  breadcrumbLabel,
  sections,
}: PolicyPageLayoutProps) {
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
        name: breadcrumbLabel,
        item: `${SITE_URL}/${slug}`,
      },
    ],
  };

  return (
    <div className="bg-[#F7EBDD] min-h-screen text-[#131312] relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at 2px 2px, #E5E4DE 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="relative bg-[#1A1A18] text-white overflow-hidden py-12 sm:py-16 border-b border-[#2A2A28]">
        <div
          className="absolute inset-0 opacity-15 pointer-events-none z-10"
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="section-container relative z-10 space-y-2.5">
          <p className="label-tech text-[#D85A30]">{eyebrow}</p>
          <h1 className="heading-display uppercase text-white font-black">
            {title} <span className="text-[#D85A30] italic font-medium">{accentWord}</span>
          </h1>
          <p className="body-text text-white/80 max-w-2xl text-xs sm:text-sm leading-relaxed">
            {subtitle}
          </p>
        </div>
      </div>

      <section className="py-12 sm:py-16 relative z-10">
        <div className="section-container max-w-4xl space-y-6">
          <nav className="flex items-center gap-2 text-xs font-sans font-bold uppercase tracking-wider text-muted-foreground">
            <Link href="/" className="hover:text-[#D85A30] transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#131312]">{breadcrumbLabel}</span>
          </nav>

          <div className="bg-white border border-black/10 p-6 sm:p-10 space-y-8 shadow-sm">
            {sections.map((section) => (
              <div key={section.heading} className="space-y-2.5 border-b border-black/10 pb-6 last:border-b-0 last:pb-0">
                <h2 className="font-heading text-base sm:text-lg font-black uppercase tracking-wide text-[#131312]">
                  {section.heading}
                </h2>
                <div className="space-y-2">
                  {section.body.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className="body-text text-[#131312]/80 text-xs sm:text-sm leading-relaxed"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#131312] text-white border border-white/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="label-tech text-[#D85A30] mb-1">Sales & Compliance Desk</p>
              <p className="font-heading text-sm sm:text-base font-bold uppercase">
                Need quotation terms or dispatch details for your order?
              </p>
            </div>
            <Link
              href="/contact"
              className="px-6 py-3 bg-[#D85A30] text-white text-xs font-sans font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors shrink-0 text-center"
            >
              Contact Sales Desk
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

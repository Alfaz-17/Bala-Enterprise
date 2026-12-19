import type { Metadata } from 'next';
import PolicyPageLayout, { type PolicySection } from '@/components/public/PolicyPageLayout';
import { SITE_URL } from '@/lib/site-config';

const title = 'Warranty & After-Sales Support | Bala Enterprise';
const description =
  'Warranty terms, factory load-testing verification, spare parts availability, and return/service guidance for Bala Enterprise lifting machinery.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/warranty',
  },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/warranty`,
    type: 'website',
  },
};

const sections: PolicySection[] = [
  {
    heading: '1. Product Warranty Coverage',
    body: [
      'Warranty coverage applies strictly as specified on the formal quotation and GST invoice for each equipment model (covering manufacturing defects in structural welds, gearbox assembly, or electrical drive components under normal rated operation).',
      'Consumable wear items such as wire ropes, load chains, brake linings, and switches are subject to routine inspection and maintenance schedules.',
    ],
  },
  {
    heading: '2. Safe Working Load & Operating Exclusions',
    body: [
      'Warranty validity requires operating within the rated Safe Working Load (SWL), proper electrical supply/earthing (220V / 440V as specified), and scheduled lubrication and brake checks.',
      'Damage caused by overloading, unauthorized structural modifications, improper installation, or voltage surges is excluded.',
    ],
  },
  {
    heading: '3. Spare Parts & Service Support',
    body: [
      'Bala Enterprise supports supplied equipment with replacement spare parts and technical guidance directly from our Bhavnagar engineering and sales desk.',
    ],
  },
  {
    heading: '4. Returns & Claims Process',
    body: [
      'For any warranty inspection, spare part requirement, or return authorization, please contact our support team with your invoice number, model reference, and photos/video of the unit.',
    ],
  },
];

export default function WarrantyPage() {
  return (
    <PolicyPageLayout
      eyebrow="Quality Assurance"
      title="Warranty &"
      accentWord="Support."
      subtitle="Clear B2B warranty coverage, spare parts support, and service claim steps for supplied machinery."
      slug="warranty"
      breadcrumbLabel="Warranty & Support"
      sections={sections}
    />
  );
}

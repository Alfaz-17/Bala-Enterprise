import type { Metadata } from 'next';
import PolicyPageLayout, { type PolicySection } from '@/components/public/PolicyPageLayout';
import { SITE_URL } from '@/lib/site-config';

const title = 'Terms of Supply | Bala Enterprise';
const description =
  'Standard B2B terms of supply, GST invoicing, technical specification approval, and quotation validity for Bala Enterprise lifting equipment.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/terms',
  },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/terms`,
    type: 'website',
  },
};

const sections: PolicySection[] = [
  {
    heading: '1. Quotations & Pricing',
    body: [
      'Displayed prices on catalog items are indicative unless confirmed in a formal written quotation from Bala Enterprise. Custom capacity, span, voltage, and wire rope length requirements are quoted individually.',
      'All formal B2B supplies are billed with a valid GST tax invoice (GSTIN: 24AIVPM3595R2Z1) so eligible buyers can claim Input Tax Credit (ITC).',
    ],
  },
  {
    heading: '2. Technical Specifications & Verification',
    body: [
      'Before order confirmation, buyers are responsible for verifying Safe Working Load (SWL), lifting height, power supply (220V / 440V 3-Phase), beam flange width, and operating duty cycle with our sales desk.',
      'Fabricated equipment undergoes factory load and safety verification prior to dispatch as agreed in the order schedule.',
    ],
  },
  {
    heading: '3. Payment & Order Confirmation',
    body: [
      'Production, assembly, or dispatch reservation begins upon receipt of the formal Purchase Order (PO) and agreed advance payment terms stated on your Proforma Invoice.',
    ],
  },
  {
    heading: '4. Governing Jurisdiction',
    body: [
      'All commercial transactions and supply agreements are governed by applicable Indian commercial laws with jurisdiction in Bhavnagar, Gujarat.',
    ],
  },
];

export default function TermsPage() {
  return (
    <PolicyPageLayout
      eyebrow="Commercial Supply Terms"
      title="Terms of"
      accentWord="Supply."
      subtitle="Standard B2B terms governing quotations, specification sign-off, GST billing, and equipment supply."
      slug="terms"
      breadcrumbLabel="Terms of Supply"
      sections={sections}
    />
  );
}

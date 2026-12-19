import type { Metadata } from 'next';
import PolicyPageLayout, { type PolicySection } from '@/components/public/PolicyPageLayout';
import { SITE_URL } from '@/lib/site-config';

const title = 'Shipping & Dispatch Policy | Bala Enterprise';
const description =
  'Pan-India transport, factory pickup in Bhavnagar, packaging, and dispatch timelines for cranes, hoists, winches, and lifting gear from Bala Enterprise.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/shipping',
  },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/shipping`,
    type: 'website',
  },
};

const sections: PolicySection[] = [
  {
    heading: '1. Dispatch From Bhavnagar, Gujarat',
    body: [
      'All machinery, hoists, winches, chain blocks, and material handling equipment are inspected, load-tested where applicable, and dispatched from our facility in Bhavnagar, Gujarat.',
      'We serve industrial plants, workshops, warehouses, and shipyards across Gujarat (including Alang, Ahmedabad, Surat, Vadodara, Rajkot, and Mundra) as well as pan-India industrial corridors.',
    ],
  },
  {
    heading: '2. Lead Times & Stock Availability',
    body: [
      'Ready-stock standard hoists, chain blocks, pallet trucks, and winches are typically dispatched promptly once payment and transport instructions are confirmed.',
      'Custom-built lifting capacities, modified spans, or specialized configurations carry a confirmed manufacturing lead time stated in your formal quotation.',
    ],
  },
  {
    heading: '3. Transport, Packaging & Documentation',
    body: [
      'Heavy machinery is packed securely for road freight via reputable industrial transporters, or buyers may arrange direct ex-works pickup from Bhavnagar.',
      'Every dispatch includes the GST B2B tax invoice, packing/model details, and e-way bill documentation as applicable.',
    ],
  },
  {
    heading: '4. Delivery Inspection',
    body: [
      'Upon arrival, please inspect external packaging and equipment condition before signing the carrier receipt and notify our sales desk immediately if any transit damage is observed.',
    ],
  },
];

export default function ShippingPage() {
  return (
    <PolicyPageLayout
      eyebrow="Logistics & Delivery"
      title="Shipping &"
      accentWord="Dispatch."
      subtitle="Pan-India transport, ex-works Bhavnagar pickup, packaging, and dispatch documentation details."
      slug="shipping"
      breadcrumbLabel="Shipping & Dispatch"
      sections={sections}
    />
  );
}

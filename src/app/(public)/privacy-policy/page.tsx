import type { Metadata } from 'next';
import PolicyPageLayout, { type PolicySection } from '@/components/public/PolicyPageLayout';
import { SITE_URL } from '@/lib/site-config';

const title = 'Privacy Policy | Bala Enterprise';
const description =
  'How Bala Enterprise collects, uses, and protects enquiry contact details submitted through our website RFQ forms.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/privacy-policy',
  },
  openGraph: {
    title,
    description,
    url: `${SITE_URL}/privacy-policy`,
    type: 'website',
  },
};

const sections: PolicySection[] = [
  {
    heading: '1. Information We Collect',
    body: [
      'When you submit a Request for Quote (RFQ) or contact enquiry on Bala Enterprise, we collect the contact name, company name, phone number, optional email address, and project or equipment requirement details you provide.',
      'We may also collect anonymized usage analytics (such as pages visited and button interactions) to improve catalog navigation and enquiry response speed.',
    ],
  },
  {
    heading: '2. How We Use Enquiry Information',
    body: [
      'Your details are used strictly to prepare technical quotations, verify lifting capacity or dimensional requirements, issue GST B2B tax invoices, coordinate dispatch, and provide after-sales support.',
      'We do not sell, rent, or trade your business contact details to third-party marketing lists.',
    ],
  },
  {
    heading: '3. Data Retention & Security',
    body: [
      'Enquiry and quotation records are retained securely in our administrative systems for B2B sales follow-up, warranty tracking, and statutory GST compliance.',
    ],
  },
  {
    heading: '4. Contact & Updates',
    body: [
      'To update or request deletion of enquiry contact information submitted to Bala Enterprise, please reach out to our Bhavnagar sales desk via the Contact page.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PolicyPageLayout
      eyebrow="Legal & Data Protection"
      title="Privacy"
      accentWord="Policy."
      subtitle="Transparency on how Bala Enterprise handles B2B quotation enquiries and business contact details."
      slug="privacy-policy"
      breadcrumbLabel="Privacy Policy"
      sections={sections}
    />
  );
}

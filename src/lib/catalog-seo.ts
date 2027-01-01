import { sanitizeTradeIndiaText } from './tradeindia-utils';
import { getCategoryDescription, getCategoryApplications, getSelectionGuidance } from './product-content';

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface IndiaMartAttribute {
  label: string;
  value: string;
}

export interface CategorySeoProfile {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  h1: string;
  intro: string;
  buyingGuide: string[];
  applications: string[];
  keySpecs: Record<string, string>;
  faqs: FaqEntry[];
}

export interface ProductLikeInput {
  _id?: unknown;
  name: string;
  slug: string;
  modelNumber?: string;
  capacity?: string;
  capacityUnit?: string;
  span?: string;
  specifications?: Record<string, unknown>;
  priceMin?: number;
  priceMax?: number;
  priceDisplay?: string;
  shortDescription?: string;
  fullDescription?: string;
  seoTitle?: string;
  seoDescription?: string;
  primaryKeyword?: string;
  supportingKeywords?: string[];
  h1?: string;
  aeoAnswer?: string;
  shortIntro?: string;
  applications?: string[];
  faqs?: FaqEntry[];
  videoUrl?: string;
  brand?: string;
  manufacturerType?: 'manufactured' | 'supplied' | string;
  availabilityStatus?: 'made_to_order' | 'on_request' | 'in_stock' | 'out_of_stock' | string;
  leadTimeDays?: number;
  warrantyMonths?: number;
  minOrderQuantity?: string;
  originCountry?: string;
  packagingType?: string;
  usageApplication?: string;
  powerSource?: string;
  supplyAbility?: string;
  category?: { name?: string; slug?: string } | unknown;
}

export interface ProductSeoEnrichment {
  cleanName: string;
  capacityLabel: string;
  capacityConflict: boolean;
  categoryConflict: boolean;
  suggestedCategory: string;
  h1: string;
  primaryKeyword: string;
  supportingKeywords: string[];
  seoTitle: string;
  seoDescription: string;
  aeoAnswer: string;
  shortIntro: string;
  overviewParagraphs: string[];
  sanitizedSpecs: Record<string, string>;
  technicalSpecs: Array<[string, string]>;
  indiaMartAttributes: IndiaMartAttribute[];
  applications: string[];
  faqs: FaqEntry[];
  powerSource: string;
  usageApplication: string;
  minOrderQuantity: string;
  deliveryLabel: string;
  availabilityLabel: string;
  selectionQuestions: string[];
}

const COMMERCIAL_DUPLICATE_SPEC_KEYS = new Set([
  'capacity',
  'lifting capacity',
  'load capacity',
  'power source',
  'power supply',
  'operation',
  'minimum order quantity',
  'moq',
  'delivery time',
  'lead time',
  'availability',
  'supply ability',
  'packaging details',
  'packaging type',
  'usage',
  'usage/application',
  'application',
  'model no',
  'model number',
  'place of origin',
  'country of origin',
]);

export function extractYouTubeEmbedUrl(rawUrl?: string): {
  embedUrl: string;
  videoId: string;
  thumbnailUrl: string;
} | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (!match) return null;
  const videoId = match[1];
  return {
    videoId,
    embedUrl: `https://www.youtube.com/embed/${videoId}`,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
  };
}


const categoryNames: Record<string, string> = {
  'wire-rope-hoist': 'Wire Rope Hoists',
  'chain-block': 'Chain Blocks',
  'manual-stacker': 'Manual Stackers',
  'hand-pallet-truck': 'Hand Pallet Trucks',
  'manual-geared-trolley': 'Geared Trolleys',
  'hydraulic-scissor-lift-table': 'Scissor Lift Tables',
  'hydraulic-floor-crane': 'Floor Cranes',
  'electric-winch': 'Electric Winches',
  'hand-winch': 'Hand Winches',
  'magnetic-lifter': 'Magnetic Lifters',
  'motors-and-accessories': 'Motors & Accessories',
  'eot-crane': 'EOT Cranes',
};

export const CATEGORY_SEO_PROFILES: Record<string, CategorySeoProfile> = Object.fromEntries(
  Object.entries(categoryNames).map(([slug, name]) => {
    const description = getCategoryDescription(slug) || '';
    return [slug, {
      slug,
      seoTitle: name + ' Range & Buying Guide',
      seoDescription: 'Compare ' + name.toLowerCase() + ' from Bala Enterprise, Bhavnagar. Review listed specifications and request a quote for your application.',
      h1: name,
      intro: description,
      buyingGuide: getSelectionGuidance(slug),
      applications: getCategoryApplications(slug),
      keySpecs: {},
      faqs: [
        { question: 'How do I choose ' + name.toLowerCase() + '?', answer: getSelectionGuidance(slug).join(' ') },
        { question: 'How can I request a quote?', answer: 'Send an enquiry with the required specifications, quantity and delivery location.' },
      ],
    }];
  })
);

export function getCategorySeoProfile(category: {
  slug: string;
  name: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  h1?: string;
  intro?: string;
  buyingGuide?: string[];
  applications?: string[];
  keySpecs?: Record<string, string>;
  faqs?: FaqEntry[];
}): CategorySeoProfile {
  const key = category.slug.toLowerCase().replace(/\s+/g, '-');
  const fallback = CATEGORY_SEO_PROFILES[key];
  const name = sanitizeTradeIndiaText(category.name);
  return {
    slug: category.slug,
    seoTitle: category.seoTitle?.trim() || fallback?.seoTitle || name + ' Range',
    seoDescription: category.seoDescription?.trim() || fallback?.seoDescription ||
      'Explore ' + name + ' from Bala Enterprise in Bhavnagar. Review product details and request a quote.',
    h1: category.h1?.trim() || fallback?.h1 || name,
    intro: category.intro?.trim() || fallback?.intro || category.description?.trim() || name + ' product range.',
    buyingGuide: category.buyingGuide?.length ? category.buyingGuide : fallback?.buyingGuide || getSelectionGuidance(key),
    applications: category.applications?.length ? category.applications : fallback?.applications || [],
    keySpecs: category.keySpecs || {},
    faqs: category.faqs?.length ? category.faqs : fallback?.faqs || [],
  };
}

export { buildProductSeoEnrichment } from './product-content';

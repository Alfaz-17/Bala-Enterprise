export const SITE_URL = (
  process.env.SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  'https://www.balaenterprise.in'
).replace(/\/+$/, '');

export const DEFAULT_SITE_INFO = {
  companyName: 'Bala Enterprise',
  phone: '+917315122944',
  phoneDisplay: '+91 7315122944',
  whatsapp: '917315122944',
  email: 'info@balaenterprise.in',
  address:
    'Plot No 28 A 5, Opp. Alang House Gali, Moti Talav Road, Bhavnagar - 360041, Gujarat, India',
  googleMapsUrl: 'https://maps.google.com/?q=Bhavnagar+GIDC+Gujarat+India',
  gstin: '24AIVPM3595R2Z1',
  tradeindiaUrl: 'https://www.tradeindia.com/bala-enterprise-24235777/',
  indiamartUrl: 'https://www.indiamart.com/balaenterprises-gujarat/profile.html',
  instagramUrl: '',
  youtubeUrl: '',
  linkedinUrl: '',
  facebookUrl: '',
};

export const SERVICE_AREAS = [
  'Bhavnagar',
  'Alang',
  'Rajkot',
  'Ahmedabad',
  'Surat',
  'Vadodara',
  'Morbi',
  'Jamnagar',
  'Ankleshwar',
  'Vapi',
  'Mundra',
] as const;

export interface PublicSiteInfo {
  phone: string;
  phoneDisplay: string;
  whatsapp: string;
  email: string;
  address: string;
  googleMapsUrl: string;
  tradeindiaUrl: string;
  indiamartUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
  facebookUrl: string;
}

export type PublicLayoutSiteInfo = Omit<PublicSiteInfo, 'whatsapp'>;

export interface PublicCategoryNavItem {
  name: string;
  slug: string;
}

const PLACEHOLDER_SOCIAL_URLS = new Set([
  'https://instagram.com',
  'https://www.instagram.com',
  'https://youtube.com',
  'https://www.youtube.com',
  'https://linkedin.com',
  'https://www.linkedin.com',
  'https://facebook.com',
  'https://www.facebook.com',
]);

/**
 * Returns a clean external URL only if it is a real, non-placeholder profile URL.
 */
export function sanitizeProfileUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    const normalized = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '').toLowerCase();
    if (PLACEHOLDER_SOCIAL_URLS.has(normalized)) {
      return '';
    }
    return trimmed;
  } catch {
    return '';
  }
}

export function buildPublicSiteInfo(settingsMap: Record<string, string>): PublicSiteInfo {
  const phoneDisplay = settingsMap.phone_number?.trim() || DEFAULT_SITE_INFO.phoneDisplay;
  const phone = phoneDisplay.replace(/\s+/g, '');
  const whatsappSource = settingsMap.whatsapp_number?.trim() || phoneDisplay;
  const whatsapp = whatsappSource.replace(/[^0-9]/g, '') || DEFAULT_SITE_INFO.whatsapp;

  return {
    phone,
    phoneDisplay,
    whatsapp,
    email: settingsMap.email?.trim() || DEFAULT_SITE_INFO.email,
    address: settingsMap.address?.trim() || DEFAULT_SITE_INFO.address,
    googleMapsUrl: sanitizeProfileUrl(settingsMap.google_maps_url) || DEFAULT_SITE_INFO.googleMapsUrl,
    tradeindiaUrl: sanitizeProfileUrl(settingsMap.tradeindia_url) || DEFAULT_SITE_INFO.tradeindiaUrl,
    indiamartUrl: sanitizeProfileUrl(settingsMap.indiamart_url) || DEFAULT_SITE_INFO.indiamartUrl,
    instagramUrl: sanitizeProfileUrl(settingsMap.instagram_url),
    youtubeUrl: sanitizeProfileUrl(settingsMap.youtube_url),
    linkedinUrl: sanitizeProfileUrl(settingsMap.linkedin_url),
    facebookUrl: sanitizeProfileUrl(settingsMap.facebook_url),
  };
}

/**
 * Strips private/non-public contact fields (such as WhatsApp) before serializing into public layouts.
 */
export function stripPrivateSiteInfo(siteInfo: PublicSiteInfo): PublicLayoutSiteInfo {
  return {
    phone: siteInfo.phone,
    phoneDisplay: siteInfo.phoneDisplay,
    email: siteInfo.email,
    address: siteInfo.address,
    googleMapsUrl: siteInfo.googleMapsUrl,
    tradeindiaUrl: siteInfo.tradeindiaUrl,
    indiamartUrl: siteInfo.indiamartUrl,
    instagramUrl: siteInfo.instagramUrl,
    youtubeUrl: siteInfo.youtubeUrl,
    linkedinUrl: siteInfo.linkedinUrl,
    facebookUrl: siteInfo.facebookUrl,
  };
}

export function isValidGa4Id(gaId?: string | null): gaId is string {
  return Boolean(gaId && /^G-[A-Z0-9]+$/i.test(gaId.trim()));
}

export function toAbsoluteUrl(pathOrUrl: string): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;
  const candidate =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `${SITE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
  try {
    return new URL(candidate).toString();
  } catch {
    return null;
  }
}

/**
 * Shared LocalBusiness JSON-LD builder used across public pages to avoid schema drift/duplication.
 */
export function buildLocalBusinessSchema(
  siteInfo: Pick<
    PublicSiteInfo,
    | 'phone'
    | 'email'
    | 'address'
    | 'tradeindiaUrl'
    | 'indiamartUrl'
    | 'facebookUrl'
    | 'instagramUrl'
    | 'linkedinUrl'
    | 'youtubeUrl'
  >,
  options?: { type?: 'LocalBusiness' | 'Organization'; includeGeo?: boolean }
) {
  const sameAs = [
    siteInfo.tradeindiaUrl,
    siteInfo.indiamartUrl,
    siteInfo.facebookUrl,
    siteInfo.instagramUrl,
    siteInfo.linkedinUrl,
    siteInfo.youtubeUrl,
  ].filter(Boolean);

  return {
    '@type': options?.type || 'LocalBusiness',
    '@id': `${SITE_URL}/#organization`,
    name: DEFAULT_SITE_INFO.companyName,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    image: `${SITE_URL}/Images_Factory/inside_factory.png`,
    taxID: DEFAULT_SITE_INFO.gstin,
    description:
      'ISO 9001:2015 & GST certified EOT crane manufacturer and supplier of wire rope hoists, electric winches, chain blocks, floor cranes, stackers, and hand pallet trucks in Bhavnagar, Gujarat.',
    telephone: siteInfo.phone,
    email: siteInfo.email,
    knowsAbout: [
      'EOT Cranes',
      'Overhead Cranes',
      'Wire Rope Hoists',
      'Hoist Equipment',
      'Electric Winches',
      'Hand Winches',
      'Material Handling Equipment',
      'Hand Pallet Trucks',
      'Manual Stackers',
      'Hydraulic Floor Cranes',
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: siteInfo.address,
      addressLocality: 'Bhavnagar',
      addressRegion: 'Gujarat',
      postalCode: '360041',
      addressCountry: 'IN',
    },
    areaServed: [
      ...SERVICE_AREAS.map((city) => ({ '@type': 'City', name: city })),
      { '@type': 'AdministrativeArea', name: 'Gujarat' },
      { '@type': 'Country', name: 'India' },
    ],
    ...(options?.includeGeo
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: '21.752',
            longitude: '72.1009',
          },
        }
      : {}),
    sameAs,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:00',
        closes: '19:00',
      },
    ],
  };
}

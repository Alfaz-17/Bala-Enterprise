export interface CoreCategoryDef {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export interface CleanedCapacity {
  capacity?: string;
  capacityUnit?: string;
}

export interface NormalizedTradeIndiaProduct {
  externalId: string;
  name: string;
  slug: string;
  sourceUrl?: string;
  modelNumber: string;
  capacity?: string;
  capacityUnit?: string;
  priceMin?: number;
  priceDisplay: string;
  shortDescription: string;
  fullDescription: string;
  specifications: Record<string, string>;
  images: string[];
  targetCategorySlug: string;
  seoTitle: string;
  seoDescription: string;
}

export const DEFAULT_FALLBACK_IMAGE =
  'https://cpimg.tistatic.com/12456682/b/5/CD1-Electric-Wire-Rope-Hoist.jpg';

export const CORE_CATEGORIES: CoreCategoryDef[] = [
  {
    name: 'Wire Rope Hoist',
    slug: 'wire-rope-hoist',
    description: 'Electric wire rope hoists and utility hoists built for heavy overhead lifting.',
    imageUrl: '/Categories_3d/0a4d7a0d-e724-4c3d-b5e3-d3020ba287bf.webp',
    sortOrder: 1,
  },
  {
    name: 'Chain Block',
    slug: 'chain-block',
    description: 'Manual and electric chain blocks and chain hoists for reliable vertical lifting.',
    imageUrl: '/Categories_3d/Chain_Block.webp',
    sortOrder: 2,
  },
  {
    name: 'Manual Stacker',
    slug: 'manual-stacker',
    description: 'Hydraulic manual stackers for efficient warehouse pallet stacking and loading.',
    imageUrl: '/Categories_3d/Stacker.webp',
    sortOrder: 3,
  },
  {
    name: 'Hand Pallet Truck',
    slug: 'hand-pallet-truck',
    description: 'Heavy-duty hydraulic hand pallet trucks for horizontal material handling.',
    imageUrl: '/Categories_3d/35e73dd5-60db-4891-8715-b6c2ed715917.webp',
    sortOrder: 4,
  },
  {
    name: 'Geared Trolley',
    slug: 'manual-geared-trolley',
    description: 'Geared traveling monorail trolleys for secure beam movement.',
    imageUrl: '/Categories_3d/Geared_Trolley.webp',
    sortOrder: 5,
  },
  {
    name: 'Scissor Lift Table',
    slug: 'hydraulic-scissor-lift-table',
    description: 'Hydraulic scissor lift tables for ergonomic height adjustment.',
    imageUrl: '/Categories_3d/Scissor Lift Table.webp',
    sortOrder: 6,
  },
  {
    name: 'Floor Crane',
    slug: 'hydraulic-floor-crane',
    description: 'Mobile hydraulic floor cranes for versatile shop floor hoisting.',
    imageUrl: '/Categories_3d/Floor crane.webp',
    sortOrder: 7,
  },
  {
    name: 'Electric Winch',
    slug: 'electric-winch',
    description: 'Electric winches, drum winches, and builder winches for heavy pulling.',
    imageUrl: '/Categories_3d/837efcf2-bdd8-4892-8868-267e6b22ca49.webp',
    sortOrder: 8,
  },
  {
    name: 'Hand Winch',
    slug: 'hand-winch',
    description: 'Self-locking and worm-gear manual hand winches for pulling and rigging.',
    imageUrl: '/Categories_3d/Hand_winch.webp',
    sortOrder: 9,
  },
  {
    name: 'Motors & Accessories',
    slug: 'motors-and-accessories',
    description: 'Motors, fans, and special heavy industrial machinery components by Bala Enterprise.',
    imageUrl: 'https://tiimg.tistatic.com/fp/10/010/213/crane-motor-989.jpg',
    sortOrder: 10,
  },
];

export function slugify(text: string): string {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&ndash;|&mdash;/gi, '-')
    .replace(/&times;/gi, 'x')
    .replace(/&#(\d+);/g, (_, code) => {
      const n = parseInt(code, 10);
      return Number.isFinite(n) ? String.fromCharCode(n) : '';
    });
}

/**
 * Normalizes TradeIndia copy by cleaning HTML markup, HTML entities,
 * Windows-1252/UTF-8 mojibake artifacts (like `aEUR""`), and excessive whitespace.
 */
export function sanitizeTradeIndiaText(
  raw: string | undefined | null,
  preserveNewlines = false
): string {
  if (!raw) return '';
  let text = String(raw);

  if (preserveNewlines) {
    text = text.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr)>/gi, '\n');
  } else {
    text = text.replace(/<br\s*\/?>/gi, ' ').replace(/<\/(p|div|li|tr)>/gi, ' ');
  }

  text = text.replace(/<[^>]+>/g, ' ');
  text = decodeHtmlEntities(text);

  // Common UTF-8 -> Latin1/CP1252 mojibake sequences found in TradeIndia data
  text = text
    .replace(/\u00e2\u20ac\u201d|\u00e2\u20ac\u201c/g, '-')
    .replace(/â€”|â€“/g, '-')
    .replace(/aEUR""|aEUR"|aEUR”/g, '-')
    .replace(/\u00e2\u20ac\u2122|\u00e2\u20ac\u02dc|â€™|â€˜|aEUR\(tm\)|aEUR™/g, "'")
    .replace(/\u00e2\u20ac\u0153|\u00e2\u20ac\u009d|â€œ|â€\u009d|aEURoe|aEUR“/g, '"')
    .replace(/\u00e2\u201a\u00b9|â‚¹/g, '₹')
    .replace(/Ã—/g, 'x')
    .replace(/Â(?=\s|$|\d|°)/g, '')
    .replace(/\uFFFD/g, '-')
    .replace(/[–—]/g, '-');

  if (preserveNewlines) {
    return text
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
      .join('\n')
      .trim();
  }

  return text.replace(/\s+/g, ' ').trim();
}

export function extractTradeIndiaId(input: string | number | undefined | null): string | null {
  if (input === undefined || input === null) return null;
  const raw = String(input).trim();
  if (!raw) return null;
  if (/^\d{5,15}$/.test(raw)) return raw;

  const htmlMatch = raw.match(/-(\d{5,15})(?:\.html?)?(?:[/?#]|$)/i);
  if (htmlMatch) return htmlMatch[1];

  const anyDigits = raw.match(/\b(\d{6,15})\b/);
  return anyDigits ? anyDigits[1] : null;
}

export function normalizeCapacityUnit(unit: string | undefined): string | undefined {
  if (!unit) return undefined;
  const lower = unit.toLowerCase().trim();
  if (/^(ton|tons|tonne|tonnes|mt)$/.test(lower)) return 'Ton';
  if (/^(kg|kgs|kilogram|kilograms)$/.test(lower)) return 'kg';
  if (/^(lb|lbs|pound|pounds)$/.test(lower)) return 'lbs';
  if (/^(kn)$/.test(lower)) return 'kN';
  return undefined;
}

export function extractCapacityFromTitle(title: string): CleanedCapacity {
  const cleanTitle = sanitizeTradeIndiaText(title);
  // Handle dual numbers like "500/1000 kg" or range "300-1000 kg" or decimals "1.5 Ton"
  const match = cleanTitle.match(
    /(\d+(?:\.\d+)?(?:\s*(?:\/|-|to)\s*\d+(?:\.\d+)?)?)\s*(tonnes?|tons?|mt|kgs?|kilograms?|lbs?|pounds?)\b/i
  );
  if (!match) return {};

  const numPart = match[1].replace(/\s*\/\s*/g, '/').replace(/\s*(?:-|to)\s*/gi, ' - ').trim();
  const unit = normalizeCapacityUnit(match[2]);
  if (!unit) return {};

  return {
    capacity: `${numPart} ${unit}`,
    capacityUnit: unit,
  };
}

/**
 * Cleans corrupted TradeIndia capacities such as:
 * - "1 ton Tonne" -> "1 Ton"
 * - "1 ton Tons/year" -> "1 Ton"
 * - "500 kg Kg" -> "500 kg"
 * - "300 kg aEUR\"\" 1000 kg Kg" -> "300 kg - 1000 kg"
 * Also cross-checks against an explicit capacity present in the product title
 * (e.g., title "Chain Block 2 Ton D/F" overrides conflicting spec "1 ton Tonne").
 */
export function cleanCapacityValue(
  rawCapacity: string | undefined | null,
  productTitle?: string
): CleanedCapacity {
  const fromTitle = productTitle ? extractCapacityFromTitle(productTitle) : {};
  let cleaned = sanitizeTradeIndiaText(rawCapacity || '');

  if (!cleaned) {
    return fromTitle;
  }

  // Remove rate suffixes mistakenly attached from TradeIndia supply-ability dropdowns
  cleaned = cleaned
    .replace(/\b(tons?|tonnes?|kgs?|lbs?|pounds?|kn|pieces?|pcs)\s*\/\s*(?:year|annum|month|week|day|unit|piece|pcs)\b/gi, '$1')
    .replace(/\b(?:per)\s+(?:year|annum|month|week|day|unit|piece|pcs)\b/gi, '')
    .replace(/\s*(?:-|to)\s*/gi, (m) => (m.toLowerCase().includes('to') ? ' to ' : ' - '))
    .replace(/\s+/g, ' ')
    .trim();

  // Canonicalize all unit tokens and collapse consecutive duplicate unit tokens
  const tokens = cleaned.split(/\s+/);
  const deduped: string[] = [];
  for (const token of tokens) {
    const cleanTok = token.replace(/[,;]+$/, '');
    const normalizedUnit = normalizeCapacityUnit(cleanTok);
    const outTok = normalizedUnit || cleanTok;
    const prev = deduped[deduped.length - 1];
    if (prev && prev.toLowerCase() === outTok.toLowerCase()) {
      continue;
    }
    deduped.push(outTok);
  }
  cleaned = deduped.join(' ').trim();

  // Normalize ranges like "300 kg - 1000 kg" or "300 - 1000 kg"
  const rangeMatch = cleaned.match(
    /^(\d+(?:\.\d+)?)\s*(Ton|kg|lbs|kN)?\s*(?:-|to|\/)\s*(\d+(?:\.\d+)?)\s*(Ton|kg|lbs|kN)?$/i
  );
  let resolved: CleanedCapacity = {};

  if (rangeMatch) {
    const unit1 = normalizeCapacityUnit(rangeMatch[2]);
    const unit2 = normalizeCapacityUnit(rangeMatch[4]);
    const unit = unit2 || unit1;
    if (unit) {
      const cap =
        unit1 && unit2 && unit1 === unit2
          ? `${rangeMatch[1]} ${unit1} - ${rangeMatch[3]} ${unit2}`
          : `${rangeMatch[1]} - ${rangeMatch[3]} ${unit}`;
      resolved = { capacity: cap, capacityUnit: unit };
    }
  } else {
    const singleMatch = cleaned.match(
      /^(\d+(?:\.\d+)?)\s*(Ton|kg|lbs|kN)(?:\s+(?:Ton|kg|lbs|kN))*$/i
    );
    if (singleMatch) {
      const unit = normalizeCapacityUnit(singleMatch[2]) || singleMatch[2];
      resolved = { capacity: `${singleMatch[1]} ${unit}`, capacityUnit: unit };
    } else {
      const trailingUnitMatch = cleaned.match(/\b(Ton|kg|lbs|kN)\b/i);
      resolved = {
        capacity: cleaned,
        capacityUnit: trailingUnitMatch
          ? normalizeCapacityUnit(trailingUnitMatch[1])
          : undefined,
      };
    }
  }

  // If title has an explicit single capacity (e.g. "2 Ton") and the parsed spec has a
  // single number that contradicts it ("1 Ton"), trust the product title.
  if (fromTitle.capacity && resolved.capacity) {
    const isResolvedSingle = /^\d+(?:\.\d+)?\s*(Ton|kg|lbs|kN)$/i.test(resolved.capacity);
    const isTitleSingle = /^\d+(?:\.\d+)?\s*(Ton|kg|lbs|kN)$/i.test(fromTitle.capacity);
    if (
      isResolvedSingle &&
      isTitleSingle &&
      resolved.capacity.toLowerCase() !== fromTitle.capacity.toLowerCase()
    ) {
      return fromTitle;
    }
  }

  return resolved.capacity ? resolved : fromTitle;
}

export function sanitizeSpecifications(
  rawSpecs: Record<string, unknown>,
  productTitle?: string
): Record<string, string> {
  const cleaned: Record<string, string> = {};
  const seenLowerKeys = new Map<string, string>();

  for (const [rawKey, rawVal] of Object.entries(rawSpecs || {})) {
    const key = sanitizeTradeIndiaText(rawKey).replace(/[:\-–\s]+$/, '').trim();
    if (!key) continue;

    let value = sanitizeTradeIndiaText(rawVal === undefined || rawVal === null ? '' : String(rawVal));
    if (!value || /^(n\/?a|na|-+|none|null)$/i.test(value)) continue;

    if (/^(lifting\s*capacity|capacity|load\s*capacity)$/i.test(key)) {
      const cap = cleanCapacityValue(value, productTitle);
      if (cap.capacity) value = cap.capacity;
    }

    const keyLower = key.toLowerCase();
    const existingKey = seenLowerKeys.get(keyLower);
    if (existingKey) {
      if (value.length > (cleaned[existingKey]?.length || 0)) {
        cleaned[existingKey] = value;
      }
      continue;
    }

    seenLowerKeys.set(keyLower, key);
    cleaned[key] = value;
  }

  return cleaned;
}

export function parsePriceNumber(priceStr: string | number | undefined): number | undefined {
  if (priceStr === undefined || priceStr === null || priceStr === '') return undefined;
  if (typeof priceStr === 'number') {
    return Number.isFinite(priceStr) && priceStr > 0 ? priceStr : undefined;
  }
  const clean = sanitizeTradeIndiaText(String(priceStr)).replace(/,/g, '');
  const match = clean.match(/\d+(?:\.\d+)?/);
  if (!match) return undefined;
  const parsed = parseFloat(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function formatPriceDisplay(priceNum?: number, rawPrice?: string): string {
  if (priceNum && !isNaN(priceNum) && priceNum > 0) {
    return `₹ ${priceNum.toLocaleString('en-IN')}`;
  }
  const cleanedRaw = sanitizeTradeIndiaText(rawPrice || '');
  if (cleanedRaw) {
    const formatted = cleanedRaw.replace(/\s*INR.*$/i, '').replace(/INR/i, '₹').trim();
    if (formatted && !/^0+$/.test(formatted)) {
      return formatted;
    }
  }
  return 'Price on Request';
}

export function getTargetCategorySlug(productName: string, tiCatName?: string): string {
  const nameLower = sanitizeTradeIndiaText(productName).toLowerCase();
  const tiCatLower = sanitizeTradeIndiaText(tiCatName || '').toLowerCase();

  // 1. Hand Winch
  if (
    nameLower.includes('hand winch') ||
    nameLower.includes('manual hand winch') ||
    nameLower.includes('jsw hand winch') ||
    nameLower.includes('1800 lbs') ||
    nameLower.includes('2600 lbs') ||
    tiCatLower === 'hand winch'
  ) {
    return 'hand-winch';
  }

  // 2. Electric Winch
  if (
    nameLower.includes('electric winch') ||
    nameLower.includes('kcd') ||
    nameLower.includes('k.c.d') ||
    nameLower.includes('jeep winch') ||
    nameLower.includes('clutch winch') ||
    nameLower.includes('construction winch') ||
    tiCatLower === 'electric winch'
  ) {
    return 'electric-winch';
  }

  // 3. Chain Block (must precede generic "electric hoist" check)
  if (
    nameLower.includes('chain block') ||
    nameLower.includes('chain hoist') ||
    nameLower.includes('electric chain') ||
    nameLower.includes('dhs') ||
    nameLower.includes('hhbb') ||
    nameLower.includes('v/t') ||
    nameLower.includes('lever hoist') ||
    tiCatLower.includes('chain block')
  ) {
    return 'chain-block';
  }

  // 4. Wire Rope Hoist (includes PA mini hoists, multi-function hoists & generic electric hoists)
  if (
    nameLower.includes('wire rope') ||
    nameLower.includes('cd1') ||
    nameLower.includes('md1') ||
    nameLower.includes('mini hoist') ||
    nameLower.includes('multi function hoist') ||
    nameLower.includes('multi-function hoist') ||
    nameLower.includes('pa-') ||
    nameLower.includes('pa -') ||
    /\bpa\s*\d{3,4}\b/.test(nameLower) ||
    nameLower.includes('electric hoist') ||
    tiCatLower.includes('mini electric hoist') ||
    tiCatLower.includes('wire rope')
  ) {
    return 'wire-rope-hoist';
  }

  // 5. Manual Stacker
  if (nameLower.includes('stacker') || tiCatLower.includes('manual stacker')) {
    return 'manual-stacker';
  }

  // 6. Hand Pallet Truck
  if (nameLower.includes('pallet truck') || tiCatLower.includes('pallet truck')) {
    return 'hand-pallet-truck';
  }

  // 7. Geared Trolley
  if (
    nameLower.includes('geared trolley') ||
    nameLower.includes('trolley') ||
    tiCatLower.includes('trolley')
  ) {
    return 'manual-geared-trolley';
  }

  // 8. Scissor Lift Table
  if (nameLower.includes('scissor lift') || tiCatLower.includes('scissor lift')) {
    return 'hydraulic-scissor-lift-table';
  }

  // 9. Floor Crane
  if (nameLower.includes('floor crane') || tiCatLower.includes('floor crane')) {
    return 'hydraulic-floor-crane';
  }

  // 10. Motors, Fans & Accessories (explicitly covers Ventilation Fan, Crane Motor, etc.)
  return 'motors-and-accessories';
}

export function normalizeImageUrls(candidates: Array<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of candidates) {
    if (!raw) continue;
    let url = String(raw).trim();
    if (!url) continue;
    if (url.startsWith('//')) url = `https:${url}`;
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) continue;
    if (/default|no-image|placeholder|spacer\.gif|logo_ti|tradeindia-logo/i.test(url)) continue;

    // Deduplicate protocol/size-query duplicates while keeping original clean URL
    const dedupKey = url.replace(/^http:\/\//i, 'https://').split('?')[0];
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    out.push(url.replace(/^http:\/\//i, 'https://'));
  }

  return out;
}

export function buildDefaultSeoMetadata(params: {
  name: string;
  capacity?: string;
  priceDisplay?: string;
}): { seoTitle: string; seoDescription: string } {
  const cleanName = sanitizeTradeIndiaText(params.name);
  const seoTitle = `${cleanName} | Bala Enterprise India`.slice(0, 68);
  const capText = params.capacity ? ` (${params.capacity})` : '';
  const priceText =
    params.priceDisplay && params.priceDisplay !== 'Price on Request'
      ? ` Starting around ${params.priceDisplay}.`
      : '';
  const seoDescription = `Buy heavy-duty ${cleanName}${capText} from Bala Enterprise, Bhavnagar.${priceText} Pan-India industrial dispatch and verified lifting specifications.`
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);

  return { seoTitle, seoDescription };
}

export function buildTradeIndiaProductUrl(rawUrl: string | undefined, title: string, id: string): string {
  if (rawUrl) {
    const trimmed = rawUrl.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.startsWith('/')) return `https://www.tradeindia.com${trimmed}`;
    return `https://www.tradeindia.com/${trimmed.replace(/^\/+/, '')}`;
  }
  return `https://www.tradeindia.com/products/${slugify(title)}-${id}.html`;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

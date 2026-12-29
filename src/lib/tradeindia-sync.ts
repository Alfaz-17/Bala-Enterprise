import * as cheerio from 'cheerio';
import mongoose from 'mongoose';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { ProductImage } from '../models/ProductImage';
import { SiteSettings } from '../models/SiteSettings';
import {
  CORE_CATEGORIES,
  DEFAULT_FALLBACK_IMAGE,
  NormalizedTradeIndiaProduct,
  buildTradeIndiaProductUrl,
  cleanCapacityValue,
  escapeRegex,
  extractTradeIndiaId,
  formatPriceDisplay,
  getTargetCategorySlug,
  normalizeImageUrls,
  parsePriceNumber,
  sanitizeSpecifications,
  sanitizeTradeIndiaText,
  slugify,
} from './tradeindia-utils';
import {
  buildProductSeoEnrichment,
  getCategorySeoProfile,
} from './catalog-seo';

export * from './tradeindia-utils';

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

export interface TradeIndiaSellerInfo {
  companyName?: string;
  address?: string;
  phone?: string;
  email?: string;
  gstNumber?: string;
  yearEstablished?: string;
  tradeIndiaUrl: string;
}

export interface TradeIndiaProfilePayload {
  rawProducts: any[];
  sellerInfo: TradeIndiaSellerInfo;
}

export interface SyncProductOutcome {
  action: 'added' | 'updated' | 'skipped';
  productId?: string;
  slug?: string;
  reason?: string;
}

export interface BulkSyncSummary {
  importedTotal: number;
  enrichedCount: number;
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  syncedSettingsKeys: string[];
  errors: string[];
}

function isCleanContactString(value: string | undefined, kind: 'phone' | 'email' | 'text'): boolean {
  if (!value) return false;
  const trimmed = sanitizeTradeIndiaText(value);
  if (!trimmed || /x{3,}|\*{2,}/i.test(trimmed)) return false;

  if (kind === 'email') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  }
  if (kind === 'phone') {
    const digits = trimmed.replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15;
  }
  return trimmed.length >= 3;
}

function extractSpecsFromCustomFields(node: any): Record<string, string> {
  const specs: Record<string, string> = {};
  const cf = node?.custom_field_data_meta_info?.custom_fields || node?.custom_fields;
  if (!cf || typeof cf !== 'object') return specs;

  for (const sectionKey of ['Product_Specifications', 'Trade_Information', 'Additional_Information']) {
    const arr = cf[sectionKey];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (item?.label_name && item?.value !== undefined && item?.value !== null) {
          specs[String(item.label_name)] = String(item.value);
        }
      }
    }
  }
  return specs;
}

function extractImagesFromStateObject(node: any): string[] {
  const candidates: Array<string | undefined | null> = [];
  if (!node || typeof node !== 'object') return [];

  candidates.push(node.product_image, node.image_path, node.large_image, node.main_image);

  for (const arrayKey of [
    'product_images',
    'multi_images',
    'extra_images',
    'additional_images',
    'gallery_images',
    'images',
  ]) {
    const arr = node[arrayKey];
    if (Array.isArray(arr)) {
      for (const entry of arr) {
        if (typeof entry === 'string') {
          candidates.push(entry);
        } else if (entry && typeof entry === 'object') {
          candidates.push(
            entry.large_image,
            entry.image_url,
            entry.img_url,
            entry.url,
            entry.image_path,
            entry.medium_image
          );
        }
      }
    }
  }

  return normalizeImageUrls(candidates);
}

/**
 * Ensures the canonical 10 active categories exist without deleting existing category IDs.
 */
export async function ensureCoreCategories(): Promise<Map<string, any>> {
  const existing = await Category.find().lean();
  const bySlug = new Map<string, any>(existing.map((c: any) => [c.slug, c]));

  for (const def of CORE_CATEGORIES) {
    const found = bySlug.get(def.slug);
    const seoProfile = getCategorySeoProfile(def);
    if (found) {
      await Category.updateOne(
        { _id: found._id },
        {
          $set: {
            name: def.name,
            description: found.description || def.description,
            imageUrl: found.imageUrl || def.imageUrl,
            imageAltText:
              found.imageAltText || `${seoProfile.h1} supplied by Bala Enterprise, Bhavnagar`,
            seoTitle: found.seoTitle || seoProfile.seoTitle,
            seoDescription: found.seoDescription || seoProfile.seoDescription,
            h1: found.h1 || seoProfile.h1,
            intro: found.intro || seoProfile.intro,
            buyingGuide:
              Array.isArray(found.buyingGuide) && found.buyingGuide.length > 0
                ? found.buyingGuide
                : seoProfile.buyingGuide,
            applications:
              Array.isArray(found.applications) && found.applications.length > 0
                ? found.applications
                : seoProfile.applications,
            keySpecs:
              found.keySpecs && Object.keys(found.keySpecs).length > 0
                ? found.keySpecs
                : seoProfile.keySpecs,
            faqs:
              Array.isArray(found.faqs) && found.faqs.length > 0
                ? found.faqs
                : seoProfile.faqs,
            sortOrder: def.sortOrder,
            status: 'active',
          },
        }
      );
      bySlug.set(def.slug, { ...found, name: def.name, status: 'active' });
    } else {
      const created = await Category.create({
        name: def.name,
        slug: def.slug,
        description: def.description,
        imageUrl: def.imageUrl,
        imageAltText: `${seoProfile.h1} supplied by Bala Enterprise, Bhavnagar`,
        seoTitle: seoProfile.seoTitle,
        seoDescription: seoProfile.seoDescription,
        h1: seoProfile.h1,
        intro: seoProfile.intro,
        buyingGuide: seoProfile.buyingGuide,
        applications: seoProfile.applications,
        keySpecs: seoProfile.keySpecs,
        faqs: seoProfile.faqs,
        sortOrder: def.sortOrder,
        status: 'active',
      });
      bySlug.set(def.slug, created.toObject ? created.toObject() : created);
    }
  }

  return bySlug;
}

/**
 * Parses TradeIndia seller profile HTML (__NEXT_DATA__) into deduplicated products + seller info.
 */
export async function fetchTradeIndiaProfilePayload(
  profileUrl: string
): Promise<TradeIndiaProfilePayload> {
  const res = await fetch(profileUrl, {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch TradeIndia profile page (${res.status} ${res.statusText})`);
  }

  const html = await res.text();
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/);
  if (!match) {
    throw new Error('Could not find __NEXT_DATA__ JSON payload in TradeIndia profile page.');
  }

  const nextData = JSON.parse(match[1]);
  const sellerProfile = nextData.props?.pageProps?.initialState?.sellerProfile;
  const sellerRes = sellerProfile?.seller_profile?.seller_profile_res;
  if (!sellerRes) {
    throw new Error('Seller catalog details (seller_profile_res) not found in TradeIndia response.');
  }

  const rawProducts: any[] = [];
  const seenIds = new Set<string>();

  const pushProduct = (p: any, catName?: string) => {
    const id = extractTradeIndiaId(p?.product_id ?? p?.id ?? p?.product_url ?? p?.prod_url);
    const dedupKey = id || slugify(p?.product_name || p?.name || '');
    if (!dedupKey || seenIds.has(dedupKey)) return;
    seenIds.add(dedupKey);
    rawProducts.push(catName ? { ...p, tradeIndiaCategoryName: catName } : p);
  };

  if (Array.isArray(sellerRes.buy_online_data)) {
    sellerRes.buy_online_data.forEach((p: any) => pushProduct(p));
  }
  if (Array.isArray(sellerRes.product_services_data)) {
    sellerRes.product_services_data.forEach((cat: any) => {
      if (Array.isArray(cat?.products)) {
        cat.products.forEach((p: any) => pushProduct(p, cat.cat_name));
      }
    });
  }
  if (Array.isArray(sellerRes.view_more_products)) {
    sellerRes.view_more_products.forEach((p: any) => pushProduct(p));
  }

  // Extract company contact/business details defensively across common TradeIndia keys
  const co =
    sellerProfile?.seller_profile?.co_info ||
    sellerRes.company_details ||
    sellerRes.seller_details ||
    sellerRes;

  const addressParts = [co?.address, co?.street_address, co?.city, co?.state, co?.pin_code || co?.pincode]
    .map((part) => sanitizeTradeIndiaText(part))
    .filter(Boolean);
  const uniqueAddressParts = Array.from(new Set(addressParts));

  const sellerInfo: TradeIndiaSellerInfo = {
    companyName: sanitizeTradeIndiaText(co?.co_name || co?.company_name || co?.seller_name) || undefined,
    address: uniqueAddressParts.length > 0 ? uniqueAddressParts.join(', ') : undefined,
    phone: sanitizeTradeIndiaText(co?.mobile || co?.phone || co?.telephone || co?.contact_no) || undefined,
    email: sanitizeTradeIndiaText(co?.email || co?.email_id) || undefined,
    gstNumber: sanitizeTradeIndiaText(co?.gst_no || co?.gstin || co?.gst_number) || undefined,
    yearEstablished: sanitizeTradeIndiaText(co?.estd_year || co?.year_of_establishment) || undefined,
    tradeIndiaUrl: profileUrl.trim(),
  };

  return { rawProducts, sellerInfo };
}

/**
 * Fetches full details (gallery images, full description, specs, price, cleaned capacity)
 * from a single TradeIndia product page.
 */
export async function fetchTradeIndiaProductDetails(
  productUrl: string,
  fallbackRaw?: any
): Promise<NormalizedTradeIndiaProduct> {
  const res = await fetch(productUrl, {
    headers: BROWSER_HEADERS,
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch TradeIndia product page (${res.status} ${res.statusText})`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  let stateProd: any = null;
  const nextMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/);
  if (nextMatch) {
    try {
      const nextData = JSON.parse(nextMatch[1]);
      stateProd =
        nextData.props?.pageProps?.initialState?.productDetail?.product_details ||
        nextData.props?.pageProps?.productDetail?.product_details ||
        nextData.props?.pageProps?.productDetail ||
        nextData.props?.pageProps?.initialState?.productDetail ||
        null;
    } catch {
      stateProd = null;
    }
  }

  const fallbackTitle =
    fallbackRaw?.product_name || fallbackRaw?.long_tail_prod_name || fallbackRaw?.name || '';
  const rawName =
    stateProd?.product_name ||
    stateProd?.name ||
    $('h1').first().text().trim() ||
    $('meta[property="og:title"]').attr('content') ||
    fallbackTitle ||
    'Industrial Material Handling Equipment';

  const name = sanitizeTradeIndiaText(rawName).replace(/\s*\|\s*TradeIndia.*$/i, '').trim();
  const externalId =
    extractTradeIndiaId(stateProd?.product_id ?? stateProd?.id ?? productUrl) ||
    extractTradeIndiaId(fallbackRaw?.product_id ?? fallbackRaw?.id) ||
    String(Math.floor(10000000 + Math.random() * 89999999));

  const rawSpecs: Record<string, unknown> = {
    ...extractSpecsFromCustomFields(fallbackRaw),
    ...extractSpecsFromCustomFields(stateProd),
  };

  $('table tr, .product-specs tr, .specification-table tr').each((_, el) => {
    const cells = $(el).find('td, th');
    if (cells.length >= 2) {
      const k = $(cells[0]).text();
      const v = $(cells[1]).text();
      if (k && v) {
        const cleanK = sanitizeTradeIndiaText(k).replace(/:$/, '');
        if (cleanK && !rawSpecs[cleanK]) rawSpecs[cleanK] = v;
      }
    }
  });

  const specifications = sanitizeSpecifications(rawSpecs, name);

  const rawDescShort =
    stateProd?.short_description ||
    stateProd?.product_description ||
    fallbackRaw?.product_description ||
    $('meta[property="og:description"]').attr('content') ||
    `${name} supplied by Bala Enterprise for industrial lifting and material handling.`;

  const domFullDesc = $(
    '.product-description, .product-desc, [itemprop="description"], #product-description'
  )
    .first()
    .text();

  const rawDescFull =
    stateProd?.product_description ||
    stateProd?.description ||
    domFullDesc ||
    rawDescShort;

  const shortDescription = sanitizeTradeIndiaText(rawDescShort).slice(0, 320);
  const fullDescription =
    sanitizeTradeIndiaText(rawDescFull, true) ||
    `${name} manufactured and supplied by Bala Enterprise with heavy-duty industrial build quality.`;

  const rawCap =
    specifications['Lifting Capacity'] ||
    specifications['Capacity'] ||
    specifications['Load Capacity'] ||
    '';
  const cleanedCap = cleanCapacityValue(rawCap, name);

  const priceNum = parsePriceNumber(
    stateProd?.total_price ??
      stateProd?.price ??
      stateProd?.hstore_price_n_quantity_data?.Price ??
      fallbackRaw?.total_price ??
      fallbackRaw?.price ??
      fallbackRaw?.hstore_price_n_quantity_data?.Price
  );
  const priceDisplay = formatPriceDisplay(
    priceNum,
    String(stateProd?.price || fallbackRaw?.price || '')
  );

  const domImages: string[] = [];
  $(
    'meta[property="og:image"], .product-gallery img, .slider-img img, img[src*="tistatic.com"]'
  ).each((_, el) => {
    const src =
      $(el).attr('content') ||
      $(el).attr('data-large') ||
      $(el).attr('data-src') ||
      $(el).attr('src');
    if (src && !/30x30|50x50|icon|avatar/i.test(src)) {
      domImages.push(src);
    }
  });

  const images = normalizeImageUrls([
    ...extractImagesFromStateObject(stateProd),
    ...extractImagesFromStateObject(fallbackRaw),
    ...domImages,
  ]);

  const modelNumber =
    specifications['Model No'] ||
    specifications['Model Number'] ||
    sanitizeTradeIndiaText(stateProd?.model_no || '') ||
    `BE-${externalId}`;

  const targetCategorySlug = getTargetCategorySlug(
    name,
    fallbackRaw?.tradeIndiaCategoryName || stateProd?.cat_name
  );
  const slug = `${slugify(name)}-${externalId}`;
  const seo = buildDefaultSeoMetadata({ name, capacity: cleanedCap.capacity, priceDisplay });

  return {
    externalId,
    name,
    slug,
    sourceUrl: productUrl,
    modelNumber,
    capacity: cleanedCap.capacity,
    capacityUnit: cleanedCap.capacityUnit,
    priceMin: priceNum,
    priceDisplay,
    shortDescription,
    fullDescription,
    specifications,
    images: images.length > 0 ? images : [DEFAULT_FALLBACK_IMAGE],
    targetCategorySlug,
    seoTitle: seo.seoTitle,
    seoDescription: seo.seoDescription,
  };
}

/**
 * Converts a raw product item from TradeIndia profile JSON into our sanitized normalized model.
 */
export function normalizeProfileRawProduct(rawProduct: any): NormalizedTradeIndiaProduct {
  const rawName =
    rawProduct?.product_name ||
    rawProduct?.long_tail_prod_name ||
    rawProduct?.name ||
    'Industrial Material Handling Equipment';
  const name = sanitizeTradeIndiaText(rawName);
  const externalId =
    extractTradeIndiaId(rawProduct?.product_id ?? rawProduct?.id ?? rawProduct?.product_url) ||
    String(Math.floor(10000000 + Math.random() * 89999999));

  const specifications = sanitizeSpecifications(extractSpecsFromCustomFields(rawProduct), name);
  const rawCap =
    specifications['Lifting Capacity'] ||
    specifications['Capacity'] ||
    specifications['Load Capacity'] ||
    '';
  const cleanedCap = cleanCapacityValue(rawCap, name);

  const priceNum = parsePriceNumber(
    rawProduct?.total_price ??
      rawProduct?.price ??
      rawProduct?.hstore_price_n_quantity_data?.Price
  );
  const priceDisplay = formatPriceDisplay(priceNum, String(rawProduct?.price || ''));
  const modelNumber =
    specifications['Model No'] || specifications['Model Number'] || `BE-${externalId}`;

  const rawShort =
    rawProduct?.product_description ||
    rawProduct?.long_tail_prod_name ||
    `${name} engineered for heavy-duty industrial lifting.`;
  const shortDescription = sanitizeTradeIndiaText(rawShort).slice(0, 320);
  const fullDescription = `${name} supplied by Bala Enterprise. Features heavy-duty industrial construction, tested load safety, and pan-India dispatch.`;

  const images = extractImagesFromStateObject(rawProduct);
  const sourceUrl = buildTradeIndiaProductUrl(
    rawProduct?.product_url || rawProduct?.prod_url,
    name,
    externalId
  );
  const targetCategorySlug = getTargetCategorySlug(name, rawProduct?.tradeIndiaCategoryName);
  const slug = `${slugify(name)}-${externalId}`;
  const seo = buildDefaultSeoMetadata({ name, capacity: cleanedCap.capacity, priceDisplay });

  return {
    externalId,
    name,
    slug,
    sourceUrl,
    modelNumber,
    capacity: cleanedCap.capacity,
    capacityUnit: cleanedCap.capacityUnit,
    priceMin: priceNum,
    priceDisplay,
    shortDescription,
    fullDescription,
    specifications,
    images: images.length > 0 ? images : [DEFAULT_FALLBACK_IMAGE],
    targetCategorySlug,
    seoTitle: seo.seoTitle,
    seoDescription: seo.seoDescription,
  };
}

/**
 * Finds the authoritative product document matching a TradeIndia item without
 * accidentally duplicating records or reviving merged redirect-loser records.
 */
async function findExistingProductForSync(normalized: NormalizedTradeIndiaProduct): Promise<any | null> {
  const idSuffixRegex = new RegExp(`-${escapeRegex(normalized.externalId)}$`, 'i');
  const candidates = await Product.find({
    $or: [
      { slug: normalized.slug },
      { slug: idSuffixRegex },
      { redirectFromSlugs: normalized.slug },
      { redirectFromSlugs: idSuffixRegex },
    ],
  }).exec();

  if (candidates.length > 0) {
    // Prefer active canonical non-redirected product first
    candidates.sort((a: any, b: any) => {
      const score = (doc: any) =>
        (doc.status === 'active' ? 4 : 0) +
        (!doc.redirectToSlug ? 2 : 0) +
        (doc.slug === normalized.slug ? 1 : 0);
      return score(b) - score(a);
    });

    const chosen = candidates[0];
    if (chosen.redirectToSlug) {
      const winner = await Product.findOne({ slug: chosen.redirectToSlug }).exec();
      if (winner) return winner;
    }
    return chosen;
  }

  return Product.findOne({
    name: new RegExp(`^${escapeRegex(normalized.name)}$`, 'i'),
    status: 'active',
  }).exec();
}

/**
 * Non-destructively upserts a single TradeIndia product while preserving
 * curated SEO metadata, status, featured flags, and migrated Cloudinary images.
 */
export async function upsertTradeIndiaProduct(
  normalized: NormalizedTradeIndiaProduct,
  categoryMap: Map<string, any>
): Promise<SyncProductOutcome> {
  const targetCategory =
    categoryMap.get(normalized.targetCategorySlug) || categoryMap.get('motors-and-accessories');

  if (!targetCategory?._id) {
    return {
      action: 'skipped',
      slug: normalized.slug,
      reason: `Missing target category ${normalized.targetCategorySlug}`,
    };
  }

  const existing = await findExistingProductForSync(normalized);
  const enriched = buildProductSeoEnrichment({
    name: normalized.name,
    slug: normalized.slug,
    modelNumber: normalized.modelNumber,
    capacity: normalized.capacity,
    capacityUnit: normalized.capacityUnit,
    specifications: normalized.specifications,
    priceMin: normalized.priceMin,
    priceDisplay: normalized.priceDisplay,
    shortDescription: normalized.shortDescription,
    fullDescription: normalized.fullDescription,
    category: { name: targetCategory.name, slug: targetCategory.slug },
  });

  if (!existing) {
    const created = await Product.create({
      name: normalized.name,
      slug: normalized.slug,
      category: new mongoose.Types.ObjectId(String(targetCategory._id)),
      modelNumber: normalized.modelNumber,
      capacity: normalized.capacity,
      capacityUnit: normalized.capacityUnit,
      priceMin: normalized.priceMin,
      priceDisplay: normalized.priceDisplay,
      shortDescription: normalized.shortDescription,
      fullDescription: enriched.overviewParagraphs.join('\n\n'),
      specifications: enriched.sanitizedSpecs,
      seoTitle: enriched.seoTitle,
      seoDescription: enriched.seoDescription,
      h1: enriched.h1,
      shortIntro: enriched.shortIntro,
      applications: enriched.applications,
      faqs: enriched.faqs,
      brand: 'Bala Enterprise',
      minOrderQuantity: enriched.minOrderQuantity,
      powerSource: enriched.powerSource,
      usageApplication: enriched.usageApplication,
      packagingType: enriched.packagingType,
      supplyAbility: enriched.sanitizedSpecs['Supply Ability'],
      originCountry:
        enriched.sanitizedSpecs['Country of Origin'] || enriched.sanitizedSpecs['Place of Origin'],
      featured: false,
      status: 'active',
    });

    if (normalized.images.length > 0) {
      await ProductImage.insertMany(
        normalized.images.map((url, idx) => ({
          product: created._id,
          url,
          altText: `${enriched.h1} - ${idx === 0 ? 'Main View' : `View ${idx + 1}`} | Bala Enterprise Bhavnagar`,
          caption: `${enriched.h1} (${enriched.powerSource}) supplied by Bala Enterprise, Bhavnagar`,
          imageType: idx === 0 ? 'main' : 'detail',
          isPrimary: idx === 0,
          sortOrder: idx + 1,
        }))
      );
    }

    return { action: 'added', productId: String(created._id), slug: created.slug };
  }

  // Update existing non-destructively
  const existingSpecsRaw =
    existing.specifications instanceof Map
      ? Object.fromEntries(existing.specifications.entries())
      : existing.specifications && typeof existing.specifications === 'object'
        ? (existing.specifications as Record<string, unknown>)
        : {};
  const existingCleanSpecs = sanitizeSpecifications(existingSpecsRaw, existing.name || normalized.name);
  existing.specifications = {
    ...normalized.specifications,
    ...existingCleanSpecs,
  };

  // Re-apply cleaned capacity if current capacity is missing or corrupted (contains mojibake / duplicate units)
  const currentCapacityStr = existing.capacity ? String(existing.capacity) : '';
  const hasCorruptedCapacity =
    /aEUR|â€”|tonne|tons\/|kg\s+kg|ton\s+ton/i.test(currentCapacityStr) || !currentCapacityStr;
  if (hasCorruptedCapacity && normalized.capacity) {
    existing.capacity = normalized.capacity;
    existing.capacityUnit = normalized.capacityUnit;
  } else if (existing.capacity && !existing.capacityUnit) {
    const cleanedExistingCap = cleanCapacityValue(existing.capacity, existing.name);
    if (cleanedExistingCap.capacityUnit) {
      existing.capacity = cleanedExistingCap.capacity;
      existing.capacityUnit = cleanedExistingCap.capacityUnit;
    }
  }

  if (!existing.modelNumber || /^BE-\d+$/i.test(existing.modelNumber)) {
    existing.modelNumber = normalized.modelNumber;
  }

  if (normalized.priceMin && normalized.priceMin > 0) {
    existing.priceMin = normalized.priceMin;
    existing.priceDisplay = normalized.priceDisplay;
  } else if (!existing.priceDisplay) {
    existing.priceDisplay = normalized.priceDisplay;
  }

  // Replace description only when missing, generic boilerplate, or containing encoding mojibake
  if (!existing.shortDescription || /aEUR|â€”|â€“/.test(existing.shortDescription)) {
    existing.shortDescription = normalized.shortDescription;
  }
  const hasGenericFull =
    !existing.fullDescription ||
    existing.fullDescription.length < 180 ||
    /aEUR|â€”|â€“|manufactured by Bala Enterprise\.\s*(?:Features high durability|Heavy-duty build quality)/i.test(
      existing.fullDescription
    );
  if (hasGenericFull) {
    existing.fullDescription = enriched.overviewParagraphs.join('\n\n');
  }

  // Fill SEO & IndiaMART trade fields only when empty so curated edits are preserved
  if (!existing.seoTitle) existing.seoTitle = enriched.seoTitle;
  if (!existing.seoDescription) existing.seoDescription = enriched.seoDescription;
  if (!existing.h1) existing.h1 = enriched.h1;
  if (!existing.shortIntro) existing.shortIntro = enriched.shortIntro;
  if (!existing.applications?.length) existing.applications = enriched.applications;
  if (!existing.faqs?.length) existing.faqs = enriched.faqs;
  if (!existing.brand) existing.brand = 'Bala Enterprise';
  if (!existing.minOrderQuantity) existing.minOrderQuantity = enriched.minOrderQuantity;
  if (!existing.powerSource) existing.powerSource = enriched.powerSource;
  if (!existing.usageApplication) existing.usageApplication = enriched.usageApplication;
  if (!existing.packagingType) existing.packagingType = enriched.packagingType;
  if (!existing.supplyAbility && existing.specifications['Supply Ability']) {
    existing.supplyAbility = String(existing.specifications['Supply Ability']);
  }
  if (
    !existing.originCountry &&
    (existing.specifications['Country of Origin'] || existing.specifications['Place of Origin'])
  ) {
    existing.originCountry = String(
      existing.specifications['Country of Origin'] || existing.specifications['Place of Origin']
    );
  }

  // Repair category if currently unassigned
  if (!existing.category) {
    existing.category = targetCategory._id;
  }

  await existing.save();

  // Preserve Cloudinary / local curated images; only populate missing images or add gallery URLs
  const existingImages = await ProductImage.find({ product: existing._id }).sort({ sortOrder: 1 }).lean();
  const hasCuratedOrCloudinary = existingImages.some(
    (img: any) =>
      typeof img.url === 'string' &&
      (img.url.includes('res.cloudinary.com') || img.url.startsWith('/'))
  );

  if (existingImages.length === 0) {
    await ProductImage.insertMany(
      normalized.images.map((url, idx) => ({
        product: existing._id,
        url,
        altText: `${existing.name}${existing.capacity ? ` ${existing.capacity}` : ''}`,
        imageType: idx === 0 ? 'main' : 'detail',
        isPrimary: idx === 0,
        sortOrder: idx + 1,
      }))
    );
  } else if (!hasCuratedOrCloudinary && normalized.images.length > existingImages.length) {
    const existingKeys = new Set(
      existingImages.map((img: any) => String(img.url || '').split('?')[0])
    );
    const toAppend = normalized.images.filter((url) => !existingKeys.has(url.split('?')[0]));
    if (toAppend.length > 0) {
      await ProductImage.insertMany(
        toAppend.map((url, idx) => ({
          product: existing._id,
          url,
          altText: `${existing.name}${existing.capacity ? ` ${existing.capacity}` : ''}`,
          imageType: 'detail',
          isPrimary: false,
          sortOrder: existingImages.length + idx + 1,
        }))
      );
    }
  }

  return { action: 'updated', productId: String(existing._id), slug: existing.slug };
}

/**
 * Syncs seller company contact and business profile details into SiteSettings safely
 * without overriding valid admin values with masked strings.
 */
export async function syncSellerSiteSettings(sellerInfo: TradeIndiaSellerInfo): Promise<string[]> {
  const updates: Array<{ key: string; value: string; onlyIfEmpty?: boolean }> = [
    { key: 'tradeindia_url', value: sellerInfo.tradeIndiaUrl },
  ];

  if (isCleanContactString(sellerInfo.address, 'text')) {
    updates.push({ key: 'address', value: sellerInfo.address!, onlyIfEmpty: true });
    updates.push({ key: 'tradeindia_address', value: sellerInfo.address! });
  }
  if (isCleanContactString(sellerInfo.phone, 'phone')) {
    updates.push({ key: 'phone_number', value: sellerInfo.phone!, onlyIfEmpty: true });
  }
  if (isCleanContactString(sellerInfo.email, 'email')) {
    updates.push({ key: 'email', value: sellerInfo.email!, onlyIfEmpty: true });
  }
  if (isCleanContactString(sellerInfo.companyName, 'text')) {
    updates.push({ key: 'tradeindia_company_name', value: sellerInfo.companyName! });
  }
  if (sellerInfo.gstNumber && /^[0-9A-Z]{10,15}$/i.test(sellerInfo.gstNumber)) {
    updates.push({ key: 'tradeindia_gst', value: sellerInfo.gstNumber.toUpperCase() });
  }
  if (sellerInfo.yearEstablished && /^\d{4}$/.test(sellerInfo.yearEstablished)) {
    updates.push({ key: 'tradeindia_established', value: sellerInfo.yearEstablished });
  }

  const existingDocs = await SiteSettings.find({
    settingKey: { $in: updates.map((u) => u.key) },
  }).lean();
  const existingMap = new Map(existingDocs.map((d: any) => [d.settingKey, d.settingValue]));

  const writtenKeys: string[] = [];
  for (const item of updates) {
    if (item.onlyIfEmpty && existingMap.get(item.key)) {
      continue;
    }
    await SiteSettings.findOneAndUpdate(
      { settingKey: item.key },
      { settingValue: item.value },
      { upsert: true, new: true }
    );
    writtenKeys.push(item.key);
  }

  await SiteSettings.findOneAndUpdate(
    { settingKey: 'tradeindia_last_synced_at' },
    { settingValue: new Date().toISOString() },
    { upsert: true, new: true }
  );
  writtenKeys.push('tradeindia_last_synced_at');

  return writtenKeys;
}

/**
 * Full non-destructive TradeIndia profile sync pipeline shared by Admin API & CLI seed script.
 */
export async function syncTradeIndiaCatalog(options: {
  profileUrl: string;
  enrichDetails?: boolean;
  concurrency?: number;
}): Promise<BulkSyncSummary> {
  const { profileUrl, enrichDetails = true, concurrency = 4 } = options;

  const { rawProducts, sellerInfo } = await fetchTradeIndiaProfilePayload(profileUrl);
  const categoryMap = await ensureCoreCategories();

  let enrichedCount = 0;
  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const errors: string[] = [];

  // Process products in bounded concurrent batches so detail page enrichment never overwhelms Node
  const safeConcurrency = Math.max(1, Math.min(8, concurrency));

  for (let i = 0; i < rawProducts.length; i += safeConcurrency) {
    const batch = rawProducts.slice(i, i + safeConcurrency);
    const normalizedBatch = await Promise.all(
      batch.map(async (raw) => {
        const baseNormalized = normalizeProfileRawProduct(raw);
        if (!enrichDetails || !baseNormalized.sourceUrl) {
          return baseNormalized;
        }
        try {
          const detailed = await fetchTradeIndiaProductDetails(baseNormalized.sourceUrl, raw);
          enrichedCount++;
          return {
            ...detailed,
            targetCategorySlug: baseNormalized.targetCategorySlug || detailed.targetCategorySlug,
          };
        } catch (err: any) {
          errors.push(`Detail fetch skipped for "${baseNormalized.name}": ${err?.message || 'unknown error'}`);
          return baseNormalized;
        }
      })
    );

    for (const item of normalizedBatch) {
      const outcome = await upsertTradeIndiaProduct(item, categoryMap);
      if (outcome.action === 'added') addedCount++;
      else if (outcome.action === 'updated') updatedCount++;
      else skippedCount++;
    }
  }

  const syncedSettingsKeys = await syncSellerSiteSettings(sellerInfo);

  return {
    importedTotal: rawProducts.length,
    enrichedCount,
    addedCount,
    updatedCount,
    skippedCount,
    syncedSettingsKeys,
    errors,
  };
}

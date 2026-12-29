import fs from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { ProductImage } from '../models/ProductImage';
import {
  buildProductSeoEnrichment,
  getCategorySeoProfile,
} from '../lib/catalog-seo';
import { trimMetaText } from '../lib/seo';
import {
  cleanCapacityValue,
  sanitizeSpecifications,
  sanitizeTradeIndiaText,
} from '../lib/tradeindia-utils';

// Load .env.local variables for stand-alone execution without clobbering existing env vars
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, 'utf8');
  for (const line of envConfig.split(/\r?\n/)) {
    const match = line.match(/^\s*([^#=]+?)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1].trim();
      let value = match[2] ? match[2].trim() : '';
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.substring(1, value.length - 1);
      }
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is missing in environment or .env.local.');
}

function makeUniqueSeoValue(
  baseValue: string,
  usedSet: Set<string>,
  disambiguator: string,
  maxLen: number
): string {
  const candidate = trimMetaText(baseValue, maxLen).replace(/…$/, '').replace(/[,:\-–&|]+$/, '').trim();
  const key = candidate.toLowerCase();
  if (!usedSet.has(key)) {
    usedSet.add(key);
    return candidate;
  }

  const tag = disambiguator.trim();
  const room = Math.max(12, maxLen - tag.length - 3);
  const adjusted = `${trimMetaText(candidate, room).replace(/…$/, '').replace(/[,:\-–&|]+$/, '').trim()} (${tag})`;
  const finalVal = trimMetaText(adjusted, maxLen);
  usedSet.add(finalVal.toLowerCase());
  return finalVal;
}

async function run() {
  const applyChanges = process.argv.includes('--apply');
  const overwriteSeo = process.argv.includes('--overwrite');

  console.log(`Connecting to MongoDB (${applyChanges ? 'APPLY MODE' : 'DRY RUN'})...`);
  await mongoose.connect(MONGODB_URI as string, { serverSelectionTimeoutMS: 10000 });

  try {
    const categories = await Category.find({ status: 'active' }).lean();
    const categoryById = new Map(categories.map((c: any) => [String(c._id), c]));

    const categoryPlanned: Array<{ id: any; slug: string; patch: Record<string, any>; before: any }> = [];

    for (const cat of categories) {
      const profile = getCategorySeoProfile(cat);
      const patch: Record<string, any> = {};

      if (overwriteSeo || !cat.seoTitle?.trim()) patch.seoTitle = profile.seoTitle;
      if (overwriteSeo || !cat.seoDescription?.trim() || cat.seoDescription.length < 120) {
        patch.seoDescription = profile.seoDescription;
      }
      if (overwriteSeo || !cat.h1?.trim()) patch.h1 = profile.h1;
      if (overwriteSeo || !cat.intro?.trim() || cat.intro.trim().length < 120) patch.intro = profile.intro;
      if (overwriteSeo || !cat.buyingGuide?.length) patch.buyingGuide = profile.buyingGuide;
      if (overwriteSeo || !cat.applications?.length) patch.applications = profile.applications;
      if (overwriteSeo || !cat.keySpecs || !Object.keys(cat.keySpecs).length) {
        patch.keySpecs = profile.keySpecs;
      }
      if (overwriteSeo || !cat.faqs?.length) patch.faqs = profile.faqs;
      if (!cat.imageAltText?.trim()) {
        patch.imageAltText = `${profile.h1} supplied by Bala Enterprise, Bhavnagar, Gujarat`;
      }

      if (Object.keys(patch).length > 0) {
        categoryPlanned.push({ id: cat._id, slug: cat.slug, patch, before: cat });
      }
    }

    const products = await Product.find({ status: 'active' }).sort({ createdAt: 1 }).lean();
    const productIds = products.map((p: any) => p._id);
    const images = await ProductImage.find({ product: { $in: productIds } })
      .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1 })
      .lean();

    const imagesByProduct = new Map<string, any[]>();
    for (const img of images) {
      const key = String(img.product);
      imagesByProduct.set(key, [...(imagesByProduct.get(key) || []), img]);
    }

    const usedTitles = new Set<string>();
    const usedDescriptions = new Set<string>();

    const productPlanned: Array<{ id: any; slug: string; patch: Record<string, any>; before: any }> = [];
    const imagePlanned: Array<{ id: any; altText: string; caption?: string; beforeAlt?: string }> = [];

    for (const product of products) {
      const cat = categoryById.get(String(product.category));
      const enriched = buildProductSeoEnrichment({
        ...product,
        category: cat ? { name: cat.name, slug: cat.slug } : undefined,
      });

      const patch: Record<string, any> = {};
      const cleanedName = sanitizeTradeIndiaText(product.name);
      if (cleanedName && cleanedName !== product.name) {
        patch.name = cleanedName;
      }

      // Clean capacity & specs if missing or corrupted
      const cleanedCap = cleanCapacityValue(product.capacity, cleanedName);
      if (cleanedCap.capacity && cleanedCap.capacity !== product.capacity) {
        patch.capacity = cleanedCap.capacity;
      }
      if (cleanedCap.capacityUnit && cleanedCap.capacityUnit !== product.capacityUnit) {
        patch.capacityUnit = cleanedCap.capacityUnit;
      }

      const rawSpecs =
        product.specifications && typeof product.specifications === 'object'
          ? (product.specifications as Record<string, unknown>)
          : {};
      const cleanSpecs = sanitizeSpecifications(rawSpecs, cleanedName);
      if (JSON.stringify(cleanSpecs) !== JSON.stringify(rawSpecs)) {
        patch.specifications = cleanSpecs;
      }

      // Unique SEO Title (<=42 char core -> <=60 chars with " | Bala Enterprise" template)
      const disambiguator = product.modelNumber || String(product.slug).split('-').pop() || 'BE';
      if (overwriteSeo || !product.seoTitle?.trim() || product.seoTitle.length > 42) {
        patch.seoTitle = makeUniqueSeoValue(enriched.seoTitle, usedTitles, disambiguator, 42);
      } else {
        usedTitles.add(product.seoTitle.trim().toLowerCase());
      }

      // Unique SEO Description (120-155 chars)
      const existingDescLen = product.seoDescription?.trim().length || 0;
      if (overwriteSeo || existingDescLen < 120 || existingDescLen > 155) {
        patch.seoDescription = makeUniqueSeoValue(
          enriched.seoDescription,
          usedDescriptions,
          disambiguator,
          155
        );
      } else {
        usedDescriptions.add(product.seoDescription!.trim().toLowerCase());
      }

      if (overwriteSeo || !product.h1?.trim()) patch.h1 = enriched.h1;
      if (overwriteSeo || !product.shortIntro?.trim() || /aEUR|â€”/.test(product.shortIntro)) {
        patch.shortIntro = enriched.shortIntro;
      }

      const isGenericFullDesc =
        !product.fullDescription?.trim() ||
        product.fullDescription.trim().length < 180 ||
        /aEUR|â€”/.test(product.fullDescription) ||
        /manufactured by Bala Enterprise\.\s*(?:Features high durability|Heavy-duty build quality)/i.test(
          product.fullDescription
        );
      if (overwriteSeo || isGenericFullDesc) {
        patch.fullDescription = enriched.overviewParagraphs.join('\n\n');
      }

      if (overwriteSeo || !product.shortDescription?.trim() || /aEUR|â€”/.test(product.shortDescription)) {
        patch.shortDescription = trimMetaText(enriched.shortIntro, 240);
      }

      if (overwriteSeo || !product.applications?.length) patch.applications = enriched.applications;
      if (overwriteSeo || !product.faqs?.length) patch.faqs = enriched.faqs;
      if (!product.brand?.trim()) patch.brand = 'Bala Enterprise';
      if (!product.minOrderQuantity?.trim()) patch.minOrderQuantity = enriched.minOrderQuantity;
      if (!product.powerSource?.trim()) patch.powerSource = enriched.powerSource;
      if (!product.usageApplication?.trim()) patch.usageApplication = enriched.usageApplication;
      if (!product.packagingType?.trim()) patch.packagingType = enriched.packagingType;
      if (!product.supplyAbility?.trim() && cleanSpecs['Supply Ability']) {
        patch.supplyAbility = cleanSpecs['Supply Ability'];
      }
      if (!product.originCountry?.trim() && (cleanSpecs['Country of Origin'] || cleanSpecs['Place of Origin'])) {
        patch.originCountry = cleanSpecs['Country of Origin'] || cleanSpecs['Place of Origin'];
      }

      if (Object.keys(patch).length > 0) {
        productPlanned.push({ id: product._id, slug: product.slug, patch, before: product });
      }

      const prodImgs = imagesByProduct.get(String(product._id)) || [];
      prodImgs.forEach((img, index) => {
        const currentAlt = img.altText?.trim() || '';
        const isWeakAlt =
          !currentAlt ||
          currentAlt.toLowerCase() === cleanedName.toLowerCase() ||
          /aEUR|â€”/.test(currentAlt);
        if (overwriteSeo || isWeakAlt) {
          const angleLabel = index === 0 ? 'Main Industrial View' : `View ${index + 1}`;
          imagePlanned.push({
            id: img._id,
            altText: `${enriched.h1} - ${angleLabel} | Bala Enterprise Bhavnagar`,
            caption: `${enriched.h1} (${enriched.powerSource}) supplied by Bala Enterprise, Bhavnagar`,
            beforeAlt: img.altText,
          });
        }
      });
    }

    console.log(`\nSummary (${applyChanges ? 'Applying' : 'Dry Run'}):`);
    console.log(`- Categories to update: ${categoryPlanned.length} / ${categories.length}`);
    console.log(`- Active products to update: ${productPlanned.length} / ${products.length}`);
    console.log(`- Product image alt/captions to update: ${imagePlanned.length}`);

    if (!applyChanges) {
      console.log('\nSample product changes (first 3):');
      productPlanned.slice(0, 3).forEach((item) => {
        console.log(`  * ${item.slug}: ${Object.keys(item.patch).join(', ')}`);
      });
      console.log('\nDry run complete. Re-run with `-- --apply` to write changes (backup is created automatically).');
      return;
    }

    // Create rollback backup snapshot before writing
    const backupDir = path.resolve(process.cwd(), 'backups');
    await mkdir(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, `catalog-seo-backup-${stamp}.json`);
    await writeFile(
      backupPath,
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          categories: categoryPlanned.map((c) => c.before),
          products: productPlanned.map((p) => p.before),
          images: imagePlanned.map((i) => ({ _id: i.id, altText: i.beforeAlt })),
        },
        null,
        2
      ),
      'utf8'
    );
    console.log(`Saved rollback backup: ${backupPath}`);

    for (const item of categoryPlanned) {
      await Category.updateOne({ _id: item.id }, { $set: item.patch });
    }
    for (const item of productPlanned) {
      await Product.updateOne({ _id: item.id }, { $set: item.patch });
    }
    for (const imgItem of imagePlanned) {
      await ProductImage.updateOne(
        { _id: imgItem.id },
        { $set: { altText: imgItem.altText, caption: imgItem.caption } }
      );
    }

    console.log(
      `Applied updates to ${categoryPlanned.length} categories, ${productPlanned.length} products, and ${imagePlanned.length} product images.`
    );
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('SEO backfill failed:', err);
  process.exit(1);
});

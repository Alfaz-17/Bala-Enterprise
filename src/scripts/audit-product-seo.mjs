import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = await readFile(path.join(projectRoot, '.env.local'), 'utf8').catch(() => '');
for (const line of envFile.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)=(.*)\s*$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
}

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing.');

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const [products, inactiveRedirected, categories, imageRows] = await Promise.all([
    db.collection('products').find({ status: 'active' }).toArray(),
    db.collection('products').find({ status: 'inactive', redirectToSlug: { $exists: true, $ne: '' } }).toArray(),
    db.collection('categories').find({ status: 'active' }).toArray(),
    db.collection('productimages').find({}).toArray(),
  ]);

  const imagesByProduct = new Map();
  for (const image of imageRows) {
    const key = String(image.product);
    imagesByProduct.set(key, [...(imagesByProduct.get(key) || []), image]);
  }

  const duplicateValues = (field, fallback) => {
    const seen = new Map();
    for (const product of products) {
      const value = (product[field] || fallback(product) || '').trim().toLowerCase();
      if (!value) continue;
      seen.set(value, [...(seen.get(value) || []), product.slug]);
    }
    return [...seen.values()].filter((slugs) => slugs.length > 1);
  };

  const duplicateSlugs = duplicateValues('slug', () => '');
  const duplicateTitles = duplicateValues('seoTitle', (product) => product.name);
  const duplicateDescriptions = duplicateValues('seoDescription', (product) => product.shortDescription || '');
  const duplicateH1s = duplicateValues('h1', (product) => product.name);
  const duplicatePrimaryKeywords = duplicateValues('primaryKeyword', () => '');

  // Check malformed slugs (spaces, uppercase, trailing hyphens, line breaks)
  const malformedSlugs = products
    .filter((p) => !p.slug || /[A-Z\s\r\n]|-$|^-/.test(p.slug))
    .map((p) => p.slug || String(p._id));

  // Check redirect integrity (Playbook Part 4/5: never chain redirects or point to non-existent targets)
  const activeSlugSet = new Set(products.map((p) => p.slug));
  const brokenRedirects = inactiveRedirected
    .filter((p) => !activeSlugSet.has(p.redirectToSlug))
    .map((p) => `${p.slug} -> ${p.redirectToSlug}`);

  // Check orphan products & empty categories (internal linking hygiene)
  const activeCategoryIds = new Set(categories.map((c) => String(c._id)));
  const productCountByCategory = new Map();
  for (const product of products) {
    const catKey = product.category ? String(product.category) : '';
    if (catKey) {
      productCountByCategory.set(catKey, (productCountByCategory.get(catKey) || 0) + 1);
    }
  }
  const orphanProducts = products
    .filter((p) => !p.category || !activeCategoryIds.has(String(p.category)))
    .map((p) => p.slug);
  const emptyCategories = categories
    .filter((c) => !productCountByCategory.get(String(c._id)))
    .map((c) => c.slug);

  const activeProductIdSet = new Set(products.map((p) => String(p._id)));
  const brokenRelatedLinks = [];
  for (const p of products) {
    if (Array.isArray(p.relatedProductIds)) {
      for (const relId of p.relatedProductIds) {
        if (!activeProductIdSet.has(String(relId))) {
          brokenRelatedLinks.push(`${p.slug} -> ${String(relId)}`);
        }
      }
    }
  }

  // Check Category SEO completeness
  const categoryIssues = categories
    .map((cat) => {
      const missing = [];
      if (!cat.seoTitle?.trim()) missing.push('seoTitle');
      if (!cat.seoDescription?.trim()) missing.push('seoDescription');
      if (!cat.h1?.trim()) missing.push('h1');
      if (!cat.intro?.trim()) missing.push('intro');
      if (!cat.faqs?.length) missing.push('faqs');
      return { cat, missing };
    })
    .filter((item) => item.missing.length);

  const issues = products.map((product) => {
    const images = imagesByProduct.get(String(product._id)) || [];
    const missing = [];
    const seoTitle = product.seoTitle?.trim() || '';
    const seoDescription = product.seoDescription?.trim() || '';
    if (!seoTitle) missing.push('custom SEO title (generated fallback used)');
    else if (seoTitle.length > 60) missing.push(`SEO title too long (${seoTitle.length}/60)`);
    if (!seoDescription) missing.push('custom SEO description (generated fallback used)');
    else if (seoDescription.length < 120 || seoDescription.length > 155) {
      missing.push(`SEO description length (${seoDescription.length}; target 120-155)`);
    }
    if (!(product.h1 || product.name)?.trim()) missing.push('H1');
    if (!product.primaryKeyword?.trim()) missing.push('primaryKeyword');
    if (!product.supportingKeywords?.length) missing.push('supportingKeywords');
    if (!product.aeoAnswer?.trim()) missing.push('aeoAnswer');
    if (!product.shortIntro?.trim()) missing.push('intro');
    if (!product.specifications || !Object.keys(product.specifications).length) missing.push('specifications');
    if (images.length === 0) missing.push('NO IMAGES');
    else if (images.length < 3) missing.push(`images (${images.length}/3)`);
    if (images.some((image) => !image.altText?.trim() || image.altText.trim().toLowerCase() === product.name.trim().toLowerCase())) missing.push('image alt text');
    if (!product.faqs?.length) missing.push('FAQs');
    return { product, missing };
  }).filter((item) => item.missing.length);

  console.log(`SEO content audit: ${products.length} active products, ${categories.length} active categories`);
  console.log(`${issues.length} products have warnings; ${categoryIssues.length} categories have missing SEO fields.`);
  for (const { cat, missing } of categoryIssues) {
    console.log(`- [Category] ${cat.name} (${cat.slug}): ${missing.join(', ')}`);
  }
  for (const { product, missing } of issues) {
    console.log(`- [Product] ${product.name} (${product.slug}): ${missing.join(', ')}`);
  }
  console.log(
    `Duplicates -> slugs: ${duplicateSlugs.length}, titles: ${duplicateTitles.length}, descriptions: ${duplicateDescriptions.length}, H1s: ${duplicateH1s.length}, primaryKeywords: ${duplicatePrimaryKeywords.length}`
  );
  console.log(
    `Technical hygiene -> malformed slugs: ${malformedSlugs.length}, broken redirects: ${brokenRedirects.length}, orphan products: ${orphanProducts.length}, empty categories: ${emptyCategories.length}, broken related IDs: ${brokenRelatedLinks.length}`
  );
  for (const [label, groups] of [
    ['titles', duplicateTitles],
    ['descriptions', duplicateDescriptions],
    ['H1s', duplicateH1s],
    ['primaryKeywords', duplicatePrimaryKeywords],
    ['slugs', duplicateSlugs],
  ]) {
    for (const slugs of groups) console.log(`  duplicate ${label}: ${slugs.join(', ')}`);
  }
  for (const s of malformedSlugs) console.log(`  malformed slug: ${s}`);
  for (const r of brokenRedirects) console.log(`  broken redirect: ${r}`);
  for (const o of orphanProducts) console.log(`  orphan product (no active category): ${o}`);
  for (const c of emptyCategories) console.log(`  empty category (0 active products): ${c}`);
  for (const rel of brokenRelatedLinks) console.log(`  broken related link: ${rel}`);
} finally {
  await mongoose.disconnect();
}

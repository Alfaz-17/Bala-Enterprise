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
  const [products, imageRows] = await Promise.all([
    db.collection('products').find({ status: 'active' }).toArray(),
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
    if (!product.shortIntro?.trim()) missing.push('intro');
    if (!product.specifications || !Object.keys(product.specifications).length) missing.push('specifications');
    if (images.length < 3) missing.push(`images (${images.length}/3)`);
    if (images.some((image) => !image.altText?.trim() || image.altText.trim().toLowerCase() === product.name.trim().toLowerCase())) missing.push('image alt text');
    if (!product.faqs?.length) missing.push('FAQs');
    return { product, missing };
  }).filter((item) => item.missing.length);

  console.log(`SEO content audit: ${products.length} active products`);
  console.log(`${issues.length} products need content updates.`);
  for (const { product, missing } of issues) {
    console.log(`- ${product.name} (${product.slug}): ${missing.join(', ')}`);
  }
  console.log(`Duplicate slugs: ${duplicateSlugs.length}; duplicate titles: ${duplicateTitles.length}; duplicate descriptions: ${duplicateDescriptions.length}`);
  for (const [label, groups] of [['titles', duplicateTitles], ['descriptions', duplicateDescriptions], ['slugs', duplicateSlugs]]) {
    for (const slugs of groups) console.log(`  duplicate ${label}: ${slugs.join(', ')}`);
  }
} finally {
  await mongoose.disconnect();
}

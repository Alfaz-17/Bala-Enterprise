import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = await readFile(path.join(root, '.env.local'), 'utf8').catch(() => '');
for (const line of envFile.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)=(.*)\s*$/);
  if (match && !process.env[match[1]]) {
    process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

const submitMode = process.argv.includes('--submit');
const SITE_URL = (
  process.env.SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  'https://www.balaenterprise.in'
).replace(/\/+$/, '');
const HOST = new URL(SITE_URL).host;
const INDEXNOW_KEY = (process.env.INDEXNOW_KEY || '').trim();
const KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`;

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is missing.');
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;

  const [products, categories, blogs, projects] = await Promise.all([
    db.collection('products').find({ status: 'active' }).project({ slug: 1 }).toArray(),
    db.collection('categories').find({ status: 'active' }).project({ slug: 1 }).toArray(),
    db.collection('blogposts').find({ status: 'published' }).project({ slug: 1 }).toArray(),
    db.collection('projects').find({ status: 'active' }).project({ slug: 1 }).toArray(),
  ]);

  const urlList = [
    SITE_URL,
    `${SITE_URL}/about`,
    `${SITE_URL}/products`,
    `${SITE_URL}/projects`,
    `${SITE_URL}/blog`,
    `${SITE_URL}/contact`,
    ...categories
      .filter((c) => c.slug && !/\s/.test(c.slug))
      .map((c) => `${SITE_URL}/products/category/${encodeURIComponent(c.slug)}`),
    ...products
      .filter((p) => p.slug && !/\s/.test(p.slug))
      .map((p) => `${SITE_URL}/products/${encodeURIComponent(p.slug)}`),
    ...blogs
      .filter((b) => b.slug && !/\s/.test(b.slug))
      .map((b) => `${SITE_URL}/blog/${encodeURIComponent(b.slug)}`),
    ...projects
      .filter((pr) => pr.slug && !/\s/.test(pr.slug))
      .map((pr) => `${SITE_URL}/projects/${encodeURIComponent(pr.slug)}`),
  ];

  console.log(`IndexNow payload prepared: ${urlList.length} canonical URLs for host ${HOST}`);

  if (!submitMode) {
    console.log('Dry run mode. Re-run with `-- --submit` (after setting INDEXNOW_KEY and placing `<INDEXNOW_KEY>.txt` under /public) to push URLs to Bing/IndexNow.');
  } else {
    if (!INDEXNOW_KEY) {
      throw new Error('INDEXNOW_KEY environment variable is required when running with --submit.');
    }

    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: HOST,
        key: INDEXNOW_KEY,
        keyLocation: KEY_LOCATION,
        urlList: urlList.slice(0, 10000),
      }),
    });

    console.log(`IndexNow API response: HTTP ${res.status} ${res.statusText}`);
    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new Error(`IndexNow submission failed: ${res.status} ${bodyText}`);
    }
  }
} finally {
  await mongoose.disconnect();
}

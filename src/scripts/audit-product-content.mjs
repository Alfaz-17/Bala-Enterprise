import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const modules = new Map();
function loadSource(file) {
  const full = path.resolve(file);
  if (modules.has(full)) return modules.get(full).exports;
  const module = { exports: {} };
  modules.set(full, module);
  const source = fsSync.readFileSync(full, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const localRequire = (name) => name.startsWith('.')
    ? loadSource(path.resolve(path.dirname(full), name + '.ts')) : require(name);
  new Function('require', 'module', 'exports', compiled)(localRequire, module, module.exports);
  return module.exports;
}

const { buildProductSeoEnrichment } = loadSource('src/lib/product-content.ts');
const { buildPageSeoTitle, buildSafeProductSeoDescription } = loadSource('src/lib/seo.ts');
await mongoose.connect(process.env.MONGODB_URI);
try {
  const db = mongoose.connection.db;
  const categories = await db.collection('categories').find({}).project({ name: 1, slug: 1 }).toArray();
  const categoryMap = new Map(categories.map((category) => [String(category._id), category]));
  const products = await db.collection('products').find({ status: 'active' }).toArray();
  const rows = products.map((product) => {
    const seo = buildProductSeoEnrichment({ ...product, category: categoryMap.get(String(product.category)) });
    return [
      '/products/' + product.slug, product.name, seo.h1,
      buildPageSeoTitle(seo.seoTitle) + ' | Bala Enterprise',
      buildSafeProductSeoDescription(seo.h1, seo.seoDescription),
      seo.shortIntro, seo.overviewParagraphs.join('\n'), seo.capacityLabel,
      seo.selectionQuestions.join('\n'), product.capacity || '', seo.capacityConflict ? 'Conflicting capacity values' : '',
      categoryMap.get(String(product.category))?.name || '',
      seo.categoryConflict ? 'Review category' : '', seo.suggestedCategory,
    ];
  });
  const directory = path.resolve('backups', 'image-review');
  await fs.mkdir(directory, { recursive: true });
  const header = ['Product URL', 'Stored name', 'Page H1', 'Page title', 'Meta description',
    'Introduction', 'Overview', 'Displayed capacity', 'Buying questions', 'Stored capacity', 'Review note',
    'Current category', 'Category review', 'Suggested category slug'];
  const quote = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"';
  const output = path.join(directory, 'product-content-review.csv');
  await fs.writeFile(output, [header, ...rows].map((row) => row.map(quote).join(',')).join('\n'));
  console.log(JSON.stringify({
    products: rows.length,
    uniqueTitles: new Set(rows.map((row) => row[3])).size,
    uniqueDescriptions: new Set(rows.map((row) => row[4])).size,
    output,
  }));
} finally {
  await mongoose.disconnect();
}

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = await readFile(path.join(root, '.env.local'), 'utf8').catch(() => '');
for (const line of envFile.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)=(.*)\s*$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
}

const applyChanges = process.argv.includes('--apply');
const moves = [
  { legacyId: '12456688', targetCategory: 'Wire Rope Hoist', reason: 'Wire rope hoist listed in Electric Winch' },
  { legacyId: '10212642', targetCategory: 'Wire Rope Hoist', reason: 'Electric hoist listed in Magnetic Lifter' },
  { legacyId: '10212644', targetCategory: 'Wire Rope Hoist', reason: 'Electric hoist listed in Magnetic Lifter' },
];

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing.');

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const planned = [];

  for (const move of moves) {
    const product = await db.collection('products').findOne({ slug: new RegExp(`-${move.legacyId}$`) });
    const target = await db.collection('categories').findOne({ name: move.targetCategory, status: 'active' });
    if (!product) throw new Error(`Could not find product ending in TradeIndia ID ${move.legacyId}.`);
    if (!target) throw new Error(`Could not find active category ${move.targetCategory}.`);
    if (String(product.category) === String(target._id)) continue;
    planned.push({ product, target, reason: move.reason });
  }

  console.log(`${applyChanges ? 'Apply mode' : 'Dry run'}: ${planned.length} category corrections.`);
  for (const { product, target, reason } of planned) {
    const previousCategory = await db.collection('categories').findOne({ _id: product.category });
    console.log(`- ${product.name}: ${previousCategory?.name || 'unknown'} -> ${target.name} (${reason})`);
  }

  if (applyChanges && planned.length) {
    const backupDir = path.join(root, 'backups');
    await mkdir(backupDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, `product-category-corrections-${timestamp}.json`);
    await writeFile(backupPath, JSON.stringify({
      createdAt: new Date().toISOString(),
      records: planned.map(({ product }) => ({ _id: String(product._id), category: String(product.category) })),
    }, null, 2), 'utf8');
    console.log(`Created rollback snapshot: ${backupPath}`);

    for (const { product, target } of planned) {
      await db.collection('products').updateOne(
        { _id: product._id, category: product.category },
        { $set: { category: target._id, updatedAt: new Date() } },
      );
    }
    console.log(`Updated ${planned.length} product categories.`);
  } else if (!applyChanges) {
    console.log('No changes made. Re-run with --apply to apply these corrections.');
  }
} finally {
  await mongoose.disconnect();
}

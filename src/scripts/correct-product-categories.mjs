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
  { legacyId: '12456688', targetCategory: 'Wire Rope Hoist', targetSlug: 'wire-rope-hoist', reason: 'Wire rope hoist listed in Electric Winch' },
  { legacyId: '10212642', targetCategory: 'Wire Rope Hoist', targetSlug: 'wire-rope-hoist', reason: 'Electric hoist listed in Magnetic Lifter' },
  { legacyId: '10212644', targetCategory: 'Wire Rope Hoist', targetSlug: 'wire-rope-hoist', reason: 'Electric hoist listed in Magnetic Lifter' },
  { legacyId: '10213989', targetCategory: 'Motors & Accessories', targetSlug: 'motors-and-accessories', reason: 'Crane motor misclassified in Magnetic Lifter' },
  { legacyId: '10210478', targetCategory: 'Wire Rope Hoist', targetSlug: 'wire-rope-hoist', reason: 'Multi Function Hoist misclassified in Magnetic Lifter' },
  { legacyId: '10213997', targetCategory: 'Motors & Accessories', targetSlug: 'motors-and-accessories', reason: 'Ventilation Fan misclassified in Magnetic Lifter' },
];

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing.');

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const planned = [];

  for (const move of moves) {
    const product =
      (await db.collection('products').findOne({ slug: new RegExp(`-${move.legacyId}$`), status: 'active' })) ||
      (await db.collection('products').findOne({ slug: new RegExp(`-${move.legacyId}$`) }));
    if (!product) {
      console.warn(`Skipping TradeIndia ID ${move.legacyId}: product not found.`);
      continue;
    }

    let target = await db.collection('categories').findOne({
      $or: [{ slug: move.targetSlug }, { name: move.targetCategory }],
      status: 'active',
    });

    if (!target && move.targetSlug === 'motors-and-accessories') {
      if (applyChanges) {
        const now = new Date();
        const inserted = await db.collection('categories').insertOne({
          name: 'Motors & Accessories',
          slug: 'motors-and-accessories',
          description: 'Motors, fans, and special heavy industrial machinery components by Bala Enterprise.',
          imageUrl: 'https://tiimg.tistatic.com/fp/10/010/213/crane-motor-989.jpg',
          sortOrder: 10,
          status: 'active',
          createdAt: now,
          updatedAt: now,
        });
        target = await db.collection('categories').findOne({ _id: inserted.insertedId });
      } else {
        target = { _id: 'pending-motors-and-accessories', name: 'Motors & Accessories' };
      }
    }

    if (!target) {
      throw new Error(`Could not find active category ${move.targetCategory} (${move.targetSlug}).`);
    }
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

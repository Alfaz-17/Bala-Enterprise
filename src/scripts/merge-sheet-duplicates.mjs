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
const merges = [
  {
    winner: 'cd1-electric-wire-rope-hoist-12456682',
    loser: 'cd1-electric-wire-rope-hoist-10209568',
    label: 'Duplicate CD1 wire rope hoist',
  },
  {
    winner: '12v-jeep-winch-steel-wire-rope-8mm-x-50m-500kg-load-remote-control-12m-min-speed-12456691',
    loser: '12v-jeep-winch-12456691',
    label: 'Duplicate 12V Jeep Winch listing',
  },
  {
    winner: 'manual-geared-trolley-mild-steel-3-ton-capacity-75-125-mm-beam-width-gear-operated-hand-push-speed-control-painted-finish-12456731',
    loser: 'manual-geared-trolley-12456731',
    label: 'Duplicate geared trolley listing',
  },
  {
    winner: 'chain-block-v-t-2-ton-12519356',
    loser: 'vt-model-chain-block-12456702',
    label: 'Duplicate V/T 2 ton chain block listing',
  },
  {
    winner: 'chain-block-v-t-5-ton-12519395',
    loser: 'heavy-duty-chain-block-10211225',
    label: 'Duplicate V/T 5 ton chain block listing',
  },
  {
    winner: 'jsw-hand-winch-2-ton-12621756',
    loser: 'hand-winch-12456690',
    label: 'Duplicate 2 ton hand winch listing',
  },
  {
    winner: 'hhbb-electric-chain-hoist-1ton-12524855',
    loser: 'hhbb-eectric-chain-hoist-1ton-12524784',
    label: 'HHBB 1 ton chain hoist typo duplicate',
  },
];

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing.');

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const planned = [];
  for (const merge of merges) {
    const [winner, loser] = await Promise.all([
      db.collection('products').findOne({ slug: merge.winner }),
      db.collection('products').findOne({ slug: merge.loser }),
    ]);
    if (!winner || !loser) throw new Error(`Could not resolve both records for ${merge.label}.`);
    planned.push({ ...merge, winner, loser });
  }

  console.log(`${applyChanges ? 'Apply mode' : 'Dry run'}: ${planned.length} duplicate merges.`);
  for (const merge of planned) {
    console.log(`- ${merge.label}: ${merge.loser.slug} -> ${merge.winner.slug}`);
  }

  if (applyChanges) {
    const loserIds = planned.map(({ loser }) => loser._id);
    const imageRows = await db.collection('productimages').find({ product: { $in: loserIds } }).toArray();
    const backupDir = path.join(root, 'backups');
    await mkdir(backupDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, `product-duplicate-merges-${timestamp}.json`);
    await writeFile(backupPath, JSON.stringify({
      createdAt: new Date().toISOString(),
      products: planned.flatMap(({ winner, loser }) => [winner, loser]),
      productImages: imageRows,
    }, null, 2), 'utf8');
    console.log(`Created rollback snapshot: ${backupPath}`);

    for (const { winner, loser } of planned) {
      const existingImages = await db.collection('productimages').find({ product: winner._id }).toArray();
      const seenUrls = new Set(existingImages.map((image) => image.url));
      let nextSortOrder = existingImages.reduce((max, image) => Math.max(max, Number(image.sortOrder || 0)), -1) + 1;
      const loserImages = await db.collection('productimages').find({ product: loser._id }).toArray();
      for (const image of loserImages) {
        if (seenUrls.has(image.url)) continue;
        await db.collection('productimages').updateOne(
          { _id: image._id, product: loser._id },
          { $set: { product: winner._id, sortOrder: nextSortOrder++, updatedAt: new Date() } },
        );
        seenUrls.add(image.url);
      }
      await db.collection('products').updateOne(
        { _id: loser._id, slug: loser.slug },
        { $set: { status: 'inactive', redirectToSlug: winner.slug, updatedAt: new Date() } },
      );
      await db.collection('products').updateOne(
        { _id: winner._id },
        { $set: { updatedAt: new Date() } },
      );
    }
    console.log(`Merged ${planned.length} duplicate listings. Losing URLs now permanently redirect to their active product pages.`);
  } else {
    console.log('No changes made. Re-run with --apply to apply these merges.');
  }
} finally {
  await mongoose.disconnect();
}

import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';

// Visually reviewed against the existing product photograph. The photograph
// shows an electric hoist, while the listing is for a floor crane.
const knownMismatch = {
  imageId: '6a68a426e2e15253679b0049',
  productId: '6a68a426e2e15253679b0048',
  urlFragment: '/floor-crane-color-yellow-10203391-image-2-679b0049.webp',
};

// These covers are visually identical or near-identical across listings with
// different capacities. Keep both sides for review without guessing which fits.
const ambiguousCovers = [
  '6a68a442e2e15253679b0077', '6a7473aacb60f4d4f7459f5c',
  '6a68a445e2e15253679b007b', '6a68a44ae2e15253679b00a5',
  '6a74732dcb60f4d4f7459f5b', '6a7472d8cb60f4d4f7459f59',
  '6b33a6ff904fb10e553daabe', '6b33a70d904fb10e553daad8',
];

await mongoose.connect(process.env.MONGODB_URI);
try {
  const db = mongoose.connection.db;
  const collection = db.collection('productimages');
  const record = await collection.findOne({
    _id: new mongoose.Types.ObjectId(knownMismatch.imageId),
    product: new mongoose.Types.ObjectId(knownMismatch.productId),
  });
  const matches = record?.url?.endsWith(knownMismatch.urlFragment);
  const directory = path.resolve('backups', 'image-review');
  await fs.mkdir(directory, { recursive: true });

  if (process.argv.includes('--apply-known')) {
    if (!matches) throw new Error('The reviewed image no longer matches the catalog.');
    if (!record.reviewStatus) {
      const backup = path.join(directory, 'image-' + Date.now() + '.json');
      await fs.writeFile(backup, JSON.stringify(record, null, 2));
      await collection.updateOne(
        { _id: record._id, product: record.product, url: record.url, reviewStatus: { $exists: false } },
        { $set: { reviewStatus: 'rejected' } }
      );
      console.log('Marked the reviewed mismatch as rejected. Backup: ' + backup);
    } else {
      console.log('Existing review decision preserved: ' + record.reviewStatus);
    }
    const candidates = await collection.find({
      _id: { $in: ambiguousCovers.map((id) => new mongoose.Types.ObjectId(id)) },
      reviewStatus: { $exists: false },
    }).toArray();
    if (candidates.length) {
      const backup = path.join(directory, 'ambiguous-covers-' + Date.now() + '.json');
      await fs.writeFile(backup, JSON.stringify(candidates, null, 2));
      await collection.updateMany(
        { _id: { $in: candidates.map((image) => image._id) }, reviewStatus: { $exists: false } },
        { $set: { reviewStatus: 'pending' } }
      );
      console.log('Marked ' + candidates.length + ' ambiguous covers for review. Backup: ' + backup);
    }
  } else {
    console.log('Known mismatch matches current catalog: ' + Boolean(matches));
  }

  const products = await db.collection('products').find({ status: 'active' })
    .project({ name: 1, slug: 1 }).toArray();
  const productMap = new Map(products.map((product) => [String(product._id), product]));
  const images = await collection.find({ product: { $in: products.map((product) => product._id) } })
    .sort({ product: 1, isPrimary: -1, sortOrder: 1 }).toArray();
  const quote = (value) => '"' + String(value ?? '').replaceAll('"', '""') + '"';
  const rows = [
    ['Product', 'Product URL path', 'Image ID', 'Image URL', 'Alt text', 'Caption', 'Cover', 'Review status', 'Review reason'],
    ...images.map((image) => {
      const product = productMap.get(String(image.product));
      return [product?.name, '/products/' + product?.slug, image._id, image.url, image.altText,
        image.caption, Boolean(image.isPrimary), image.reviewStatus || 'Unreviewed legacy',
        ambiguousCovers.includes(String(image._id)) ? 'Similar cover used for different capacities' :
          String(image._id) === knownMismatch.imageId ? 'Photo shows a hoist on a floor crane listing' : ''];
    }),
  ];
  const output = path.join(directory, 'product-image-review.csv');
  await fs.writeFile(output, rows.map((row) => row.map(quote).join(',')).join('\n'));
  console.log('Review sheet: ' + output + ' (' + images.length + ' image entries)');
} finally {
  await mongoose.disconnect();
}

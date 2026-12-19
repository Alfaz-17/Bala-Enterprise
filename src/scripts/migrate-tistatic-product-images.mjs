import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = await readFile(path.join(projectRoot, '.env.local'), 'utf8').catch(() => '');
for (const line of envFile.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)=(.*)\s*$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
}

const applyChanges = process.argv.includes('--apply');
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing.');
if (applyChanges && !(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)) {
  throw new Error('Cloudinary credentials are required when --apply is used.');
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const images = await db.collection('productimages').find({ url: /tistatic\.com/i }).toArray();
  console.log(`${applyChanges ? 'Apply mode' : 'Dry run'}: found ${images.length} product image URLs hosted on tistatic.com.`);
  if (!applyChanges) {
    console.log('No files or database records were changed. Re-run with --apply to upload images and update the URLs.');
    process.exitCode = 0;
  } else if (images.length) {
    const backupDir = path.join(projectRoot, 'backups');
    await mkdir(backupDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, `productimages-tistatic-${timestamp}.json`);
    const backupRows = images.map((image) => ({
      _id: String(image._id),
      product: String(image.product),
      url: image.url,
      altText: image.altText,
      caption: image.caption,
      imageType: image.imageType,
      width: image.width,
      height: image.height,
      sortOrder: image.sortOrder,
      isPrimary: image.isPrimary,
      createdAt: image.createdAt,
      updatedAt: image.updatedAt,
    }));
    await writeFile(backupPath, JSON.stringify({ createdAt: new Date().toISOString(), records: backupRows }, null, 2), 'utf8');
    console.log(`Created a rollback snapshot for all records this migration can change: ${backupPath}`);

    const productIds = [...new Set(images.map((image) => String(image.product)))].map((id) => new mongoose.Types.ObjectId(id));
    const products = await db.collection('products').find({ _id: { $in: productIds } }).project({ slug: 1 }).toArray();
    const productSlugById = new Map(products.map((product) => [String(product._id), product.slug]));
    let migrated = 0;
    let failed = 0;

    for (const image of images) {
      try {
        const response = await fetch(image.url, { redirect: 'follow' });
        if (!response.ok) throw new Error(`Image request returned HTTP ${response.status}`);
        const mimeType = response.headers.get('content-type')?.split(';')[0] || 'image/jpeg';
        if (!mimeType.startsWith('image/')) throw new Error(`Unexpected content type: ${mimeType}`);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!bytes.length || bytes.length > 20 * 1024 * 1024) throw new Error(`Image size is outside the allowed range (${bytes.length} bytes)`);

        const productSlug = productSlugById.get(String(image.product)) || `product-${String(image.product)}`;
        const safeName = `${productSlug}-image-${Number(image.sortOrder || 0) + 1}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').slice(0, 85);
        const uploaded = await cloudinary.uploader.upload(`data:${mimeType};base64,${bytes.toString('base64')}`, {
          folder: 'bala-enterprise-products',
          public_id: `${safeName}-${String(image._id).slice(-8)}`,
          resource_type: 'image',
          format: 'webp',
          transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto:good' }],
          overwrite: false,
        });
        const update = await db.collection('productimages').updateOne(
          { _id: image._id, url: image.url },
          { $set: { url: uploaded.secure_url, updatedAt: new Date() } },
        );
        if (update.modifiedCount !== 1) throw new Error('Image record changed during migration; URL was not replaced.');
        migrated += 1;
        console.log(`Migrated ${String(image._id)} (${safeName})`);
      } catch (error) {
        failed += 1;
        console.error(`Could not migrate ${String(image._id)}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    console.log(`Migration finished: ${migrated} updated, ${failed} failed. Rollback snapshot: ${backupPath}`);
    if (failed) process.exitCode = 1;
  }
} finally {
  await mongoose.disconnect();
}

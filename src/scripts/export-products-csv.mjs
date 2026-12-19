import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'products-export.csv'));
const envFile = await readFile(path.join(root, '.env.local'), 'utf8').catch(() => '');
for (const line of envFile.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)=(.*)\s*$/);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
}
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing.');

const csv = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const rows = await mongoose.connection.db.collection('products').aggregate([
    { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'categoryRecord' } },
    { $unwind: { path: '$categoryRecord', preserveNullAndEmptyArrays: true } },
    { $sort: { name: 1, slug: 1 } },
    { $project: { _id: 1, slug: 1, name: 1, category: '$categoryRecord.name', capacity: 1, status: 1 } },
  ]).toArray();
  const lines = [
    ['id', 'slug', 'name', 'category', 'capacity', 'status'].map(csv).join(','),
    ...rows.map((row) => [row._id, row.slug, row.name, row.category, row.capacity, row.status].map(csv).join(',')),
  ];
  await writeFile(outputPath, `${lines.join('\r\n')}\r\n`, 'utf8');
  console.log(`Exported ${rows.length} products to ${outputPath}`);
} finally {
  await mongoose.disconnect();
}

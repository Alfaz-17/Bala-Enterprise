/**
 * Seed script: populates realistic blog posts for Bala Enterprise.
 * It checks for existing blog posts by slug to avoid overwriting or altering any existing data.
 *
 * Usage:
 *   npx tsx src/scripts/seed-blogs.ts
 */

import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { SEO_BLOG_GUIDES } from '../lib/seo-guides';

// Load .env.local variables for stand-alone execution
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, 'utf8');
  for (const line of envConfig.split('\n')) {
    const match = line.match(/^\s*([^#=]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1].trim();
      let value = match[2] ? match[2].trim() : '';
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.substring(1, value.length - 1);
      }
      process.env[key] = value;
    }
  }
}

const MONGODB_URI = process.env.MONGODB_URI || '';

async function seedBlogs() {
  if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI is not set. Add it to .env.local');
    process.exit(1);
  }

  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  const { BlogPost } = await import('../models/BlogPost');

  for (const blog of SEO_BLOG_GUIDES) {
    const exists = await BlogPost.findOne({ slug: blog.slug });
    if (!exists) {
      await BlogPost.create(blog);
      console.log(`✅ Seeded blog: "${blog.title}"`);
    } else {
      console.log(`ℹ️ Blog already exists, skipping: "${blog.title}"`);
    }
  }

  console.log('🎉 Seeding completed successfully!');
  await mongoose.disconnect();
}

seedBlogs().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});

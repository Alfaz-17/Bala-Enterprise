import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { syncTradeIndiaCatalog } from '../lib/tradeindia-sync';

// Load .env.local variables for stand-alone execution without clobbering existing env vars
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, 'utf8');
  for (const line of envConfig.split(/\r?\n/)) {
    const match = line.match(/^\s*([^#=]+?)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1].trim();
      let value = match[2] ? match[2].trim() : '';
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.substring(1, value.length - 1);
      }
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bala-enterprise';
const PROFILE_URL =
  process.env.TRADEINDIA_PROFILE_URL || 'https://www.tradeindia.com/bala-enterprise-24235777/';

async function seedTradeIndiaProducts() {
  const fastMode = process.argv.includes('--fast');
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log('Connected to MongoDB');

  try {
    console.log(
      `Syncing live catalog from TradeIndia (${fastMode ? 'fast profile-only' : 'with detail-page enrichment'})...`
    );

    const summary = await syncTradeIndiaCatalog({
      profileUrl: PROFILE_URL,
      enrichDetails: !fastMode,
      concurrency: 4,
    });

    console.log('\nTradeIndia non-destructive sync complete:');
    console.log(`  - Retrieved from TradeIndia: ${summary.importedTotal}`);
    console.log(`  - Enriched from detail pages: ${summary.enrichedCount}`);
    console.log(`  - Added new products: ${summary.addedCount}`);
    console.log(`  - Updated existing products: ${summary.updatedCount}`);
    console.log(`  - Skipped: ${summary.skippedCount}`);
    console.log(`  - Synced settings keys: ${summary.syncedSettingsKeys.join(', ') || 'none'}`);

    if (summary.errors.length > 0) {
      console.warn(`\nWarnings (${summary.errors.length}):`);
      summary.errors.forEach((msg) => console.warn(`  - ${msg}`));
    }

    const categoryCounts = await Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    console.log('\nActive Category Distribution:');
    for (const item of categoryCounts) {
      const cat = await Category.findById(item._id).lean();
      console.log(
        `  - "${cat?.name || 'Uncategorized'}" (${cat?.slug || 'none'}): ${item.count} products`
      );
    }
  } finally {
    await mongoose.disconnect();
  }
}

seedTradeIndiaProducts().catch((err) => {
  console.error('Error syncing TradeIndia products:', err);
  process.exit(1);
});

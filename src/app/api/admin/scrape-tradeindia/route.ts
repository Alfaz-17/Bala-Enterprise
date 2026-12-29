import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { revalidatePath } from 'next/cache';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { connectToDatabase } from '@/lib/mongoose';
import { Category } from '@/models/Category';
import {
  successResponse,
  errorResponse,
  unauthorizedError,
} from '@/lib/api-response';
import {
  ensureCoreCategories,
  fetchTradeIndiaProductDetails,
  syncTradeIndiaCatalog,
} from '@/lib/tradeindia-sync';
import { buildProductSeoEnrichment } from '@/lib/catalog-seo';

function isAllowedTradeIndiaUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      /(^|\.)tradeindia\.com$/i.test(parsed.hostname)
    );
  } catch {
    return false;
  }
}

/**
 * POST /api/admin/scrape-tradeindia
 * Body: { type: 'profile' | 'product', url: string, enrichDetails?: boolean }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return unauthorizedError('You must be logged in as an administrator');
    }

    const body = await request.json().catch(() => ({}));
    const type = typeof body?.type === 'string' ? body.type : '';
    const url = typeof body?.url === 'string' ? body.url.trim() : '';

    if (!url || !isAllowedTradeIndiaUrl(url)) {
      return errorResponse(
        'Please provide a valid https://www.tradeindia.com/... URL',
        'BAD_REQUEST',
        400
      );
    }

    await connectToDatabase();

    // MODE A: NON-DESTRUCTIVE BULK PROFILE SYNC (Products + Company Settings)
    if (type === 'profile') {
      const summary = await syncTradeIndiaCatalog({
        profileUrl: url,
        enrichDetails: body?.enrichDetails !== false,
        concurrency: 4,
      });

      try {
        revalidatePath('/');
        revalidatePath('/products');
        revalidatePath('/contact');
        revalidatePath('/about');
        revalidatePath('/admin');
        revalidatePath('/admin/products');
        revalidatePath('/admin/settings');
      } catch (revalError) {
        console.error('Revalidation error after TradeIndia profile sync:', revalError);
      }

      return successResponse({
        message: `Synced ${summary.importedTotal} TradeIndia products (${summary.addedCount} added, ${summary.updatedCount} updated, ${summary.enrichedCount} enriched)`,
        ...summary,
      });
    }

    // MODE B: SINGLE PRODUCT PAGE AUTOFILL (Flat data payload matching client expectation)
    if (type === 'product') {
      const details = await fetchTradeIndiaProductDetails(url);

      let categoryDoc: any = await Category.findOne({
        slug: details.targetCategorySlug,
        status: 'active',
      }).lean();

      if (!categoryDoc) {
        const coreMap = await ensureCoreCategories();
        categoryDoc =
          coreMap.get(details.targetCategorySlug) ||
          coreMap.get('motors-and-accessories') ||
          null;
      }

      const enriched = buildProductSeoEnrichment({
        name: details.name,
        slug: details.slug,
        modelNumber: details.modelNumber,
        capacity: details.capacity,
        capacityUnit: details.capacityUnit,
        specifications: details.specifications,
        priceMin: details.priceMin,
        priceDisplay: details.priceDisplay,
        shortDescription: details.shortDescription,
        fullDescription: details.fullDescription,
        category: categoryDoc ? { name: categoryDoc.name, slug: categoryDoc.slug } : undefined,
      });

      return successResponse({
        name: details.name,
        slug: details.slug,
        modelNumber: details.modelNumber,
        capacity: enriched.capacityLabel || details.capacity || '',
        capacityUnit: details.capacityUnit || '',
        priceMin: details.priceMin,
        priceDisplay: details.priceDisplay,
        shortDescription: details.shortDescription,
        fullDescription: enriched.overviewParagraphs.join('\n\n'),
        specifications: enriched.sanitizedSpecs,
        categoryId: categoryDoc ? String(categoryDoc._id) : '',
        image: details.images[0] || '',
        images: details.images,
        seoTitle: enriched.seoTitle,
        seoDescription: enriched.seoDescription,
        h1: enriched.h1,
        shortIntro: enriched.shortIntro,
        applications: enriched.applications,
        faqs: enriched.faqs,
        minOrderQuantity: enriched.minOrderQuantity,
        powerSource: enriched.powerSource,
        usageApplication: enriched.usageApplication,
        packagingType: enriched.packagingType,
        originCountry:
          enriched.sanitizedSpecs['Country of Origin'] ||
          enriched.sanitizedSpecs['Place of Origin'] ||
          '',
        supplyAbility: enriched.sanitizedSpecs['Supply Ability'] || '',
      });
    }

    return errorResponse('Invalid scrape type specified', 'BAD_REQUEST', 400);
  } catch (err: any) {
    console.error('Error during TradeIndia scraping operation:', err);
    return errorResponse(err?.message || 'TradeIndia sync operation failed', 'SCRAPE_FAILED', 500);
  }
}

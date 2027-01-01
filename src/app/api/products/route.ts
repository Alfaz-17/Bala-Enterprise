import { publicProductImageFilter } from '@/lib/product-images';
import { hasApprovedImageWithoutAlt, parseImageReviewStatus } from '@/lib/product-images';
import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongoose';
import { Product } from '@/models/Product';
import { Category } from '@/models/Category';
import { ProductImage } from '@/models/ProductImage';
import { createProductSchema } from '@/lib/validations';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { revalidatePath } from 'next/cache';
import { buildNormalizedProductSearchConditions } from '@/lib/search-utils';
import {
  successResponse,
  createdResponse,
  validationError,
  errorResponse,
  unauthorizedError,
} from '@/lib/api-response';

/**
 * GET /api/products
 * Query params: category, featured, page, limit, all
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);

    const categorySlug = searchParams.get('category');
    const featured = searchParams.get('featured');
    const search = searchParams.get('search');
    const all = searchParams.get('all') === 'true';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)));

    // Build filter
    const filter: Record<string, unknown> = {};

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matchingCategories = await Category.find({
        status: 'active',
        name: { $regex: escaped, $options: 'i' },
      })
        .select('_id')
        .lean();
      const matchingCategoryIds = matchingCategories.map((c) => c._id);

      filter.$or = buildNormalizedProductSearchConditions(search, matchingCategoryIds);
    }

    let includeInactive = false;
    if (all) {
      const session = await getServerSession(authOptions);
      if (!session) {
        return unauthorizedError('Authentication required to view all products');
      }
      includeInactive = true;
    }

    if (!includeInactive) {
      filter.status = 'active';
    }

    if (categorySlug) {
      const category = await Category.findOne({ slug: categorySlug }).lean();
      if (category) filter.category = category._id;
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .select('name slug modelNumber capacity capacityUnit priceDisplay shortDescription featured status redirectToSlug category')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    // Attach best available thumbnail (primary first, fallback to lowest sortOrder)
    const productIds = products.map((p) => p._id);
    const thumbnails = await ProductImage.find({
      ...publicProductImageFilter,
      product: { $in: productIds },
    })
      .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1 })
      .select('product url altText')
      .lean();

    const thumbMap = new Map<string, (typeof thumbnails)[number]>();
    for (const thumb of thumbnails) {
      const productIdKey = String(thumb.product);
      if (!thumbMap.has(productIdKey)) {
        thumbMap.set(productIdKey, thumb);
      }
    }

    const data = products.map((p) => ({
      ...p,
      thumbnail: thumbMap.get(String(p._id))?.url || null,
      thumbnailAlt: thumbMap.get(String(p._id))?.altText || `${p.name}${p.capacity ? ` ${p.capacity}${p.capacityUnit && !p.capacity.toLowerCase().includes(p.capacityUnit.toLowerCase()) ? ` ${p.capacityUnit}` : ''}` : ''} industrial equipment`,
    }));

    return successResponse({ total, page, limit, data });
  } catch (error) {
    console.error('GET /api/products error:', error);
    return errorResponse('Failed to fetch products');
  }
}

/**
 * POST /api/products
 * Create a new product (admin).
 */
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();
    const body = await request.json();
    if (hasApprovedImageWithoutAlt(body.images)) {
      return validationError('Add descriptive alt text to each approved photo.');
    }
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return validationError(parsed.error.issues[0].message);
    }

    const { categoryId, relatedProductIds, ...rest } = parsed.data;

    const product = await Product.create({
      ...rest,
      relatedProductIds: relatedProductIds?.map((id) => new mongoose.Types.ObjectId(id)),
      category: categoryId,
    });

    if (body.images && Array.isArray(body.images)) {
      const imageRecords = body.images.flatMap((image: unknown, index: number) => {
        const record = typeof image === 'string' ? { url: image } : image as { url?: unknown; altText?: unknown; caption?: unknown; imageType?: unknown; width?: unknown; height?: unknown; reviewStatus?: unknown };
        if (typeof record?.url !== 'string' || !record.url.trim()) return [];
        return [{
          url: record.url.trim(),
          reviewStatus: parseImageReviewStatus(record.reviewStatus) || 'pending',
          altText: typeof record.altText === 'string' && record.altText.trim()
            ? record.altText.trim()
            : `${product.name}${product.capacity ? ` ${product.capacity}${product.capacityUnit && !product.capacity.toLowerCase().includes(product.capacityUnit.toLowerCase()) ? ` ${product.capacityUnit}` : ''}` : ''} industrial lifting equipment`,
          caption: typeof record.caption === 'string' ? record.caption.trim() : undefined,
          imageType: typeof record.imageType === 'string' && ['main', 'in-use', 'detail', 'test', 'dimensions', 'packing'].includes(record.imageType) ? record.imageType as 'main' | 'in-use' | 'detail' | 'test' | 'dimensions' | 'packing' : undefined,
          width: typeof record.width === 'number' ? record.width : undefined,
          height: typeof record.height === 'number' ? record.height : undefined,
          isPrimary: index === 0,
          sortOrder: index,
          product: product._id,
        }];
      });
      await ProductImage.create(
        imageRecords
      );
    }

    // Trigger on-demand revalidation of catalog and detail page
    try {
      revalidatePath('/');
      revalidatePath('/products');
      revalidatePath(`/products/${product.slug}`);
    } catch (revalError) {
      console.error('Revalidation error after product creation:', revalError);
    }

    return createdResponse(product);
  } catch (error) {
    console.error('POST /api/products error:', error);
    return errorResponse('Failed to create product');
  }
}

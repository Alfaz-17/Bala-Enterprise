import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongoose';
import { Product } from '@/models/Product';
import { ProductImage } from '@/models/ProductImage';
import { hasApprovedImageWithoutAlt, parseImageReviewStatus, publicProductImageFilter } from '@/lib/product-images';
import { updateProductSchema } from '@/lib/validations';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { revalidatePath } from 'next/cache';
import {
  successResponse,
  notFoundError,
  validationError,
  errorResponse,
} from '@/lib/api-response';

interface RouteParams {
  params: Promise<{ slug: string }>;
}

/**
 * GET /api/products/:slug
 * Full product detail with images and category (by slug or _id).
 */
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();
    const { slug } = await params;

    const isId = mongoose.Types.ObjectId.isValid(slug);
    const query: Record<string, any> = isId ? { _id: slug } : { slug };

    const session = await getServerSession(authOptions);
    if (!session) {
      query.status = 'active';
    }

    const product = await Product.findOne(query)
      .populate('category', 'name slug')
      .lean();

    if (!product) {
      return notFoundError('Product not found');
    }

    const images = await ProductImage.find({
      product: product._id,
      ...(session ? {} : publicProductImageFilter),
    })
      .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1 })
      .select('url altText caption imageType width height isPrimary sortOrder reviewStatus')
      .lean();

    return successResponse({ ...product, images });
  } catch (error) {
    console.error('GET /api/products/[slug] error:', error);
    return errorResponse('Failed to fetch product');
  }
}

/**
 * PUT /api/products/:slug
 * Update a product (admin).
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();
    const { slug } = await params;
    const body = await request.json();
    if (hasApprovedImageWithoutAlt(body.images)) {
      return validationError('Add descriptive alt text to each approved photo.');
    }
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return validationError(parsed.error.issues[0].message);
    }

    const { categoryId, relatedProductIds, ...rest } = parsed.data;
    const updateData: Record<string, unknown> = { ...rest };
    if (categoryId) updateData.category = categoryId;
    if (relatedProductIds) updateData.relatedProductIds = relatedProductIds.map((id) => new mongoose.Types.ObjectId(id));

    const isId = mongoose.Types.ObjectId.isValid(slug);
    const query: Record<string, any> = isId ? { _id: slug } : { slug };

    const product = await Product.findOneAndUpdate(
      query,
      updateData,
      { new: true }
    ).lean();

    if (!product) {
      return notFoundError('Product not found');
    }

    if (body.images && Array.isArray(body.images)) {
      // Preserve review decisions for unchanged URLs when saving the product.
      const previousImages = await ProductImage.find({ product: product._id }).select('url reviewStatus isPrimary').lean();
      const previousReviews = new Map(previousImages.map((image) => [image.url, image]));
      await ProductImage.deleteMany({ product: product._id });
      const imageRecords = body.images.flatMap((image: unknown, index: number) => {
        const record = typeof image === 'string' ? { url: image } : image as { url?: unknown; altText?: unknown; caption?: unknown; imageType?: unknown; width?: unknown; height?: unknown; reviewStatus?: unknown };
        if (typeof record?.url !== 'string' || !record.url.trim()) return [];
        return [{
          url: record.url.trim(),
          reviewStatus: parseImageReviewStatus(record.reviewStatus) || (() => {
            const previous = previousReviews.get(record.url.trim());
            if (!previous || (!previous.isPrimary && index === 0 && !previous.reviewStatus)) return 'pending';
            return previous.reviewStatus;
          })(),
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
      console.error('Revalidation error after product update:', revalError);
    }

    return successResponse(product);
  } catch (error) {
    console.error('PUT /api/products/[slug] error:', error);
    return errorResponse('Failed to update product');
  }
}

/**
 * DELETE /api/products/:slug
 * Soft-delete a product (admin).
 */
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();
    const { slug } = await params;

    const isId = mongoose.Types.ObjectId.isValid(slug);
    const query: Record<string, any> = isId ? { _id: slug } : { slug };

    const product = await Product.findOneAndDelete(query).lean();

    if (!product) {
      return notFoundError('Product not found');
    }

    // Delete associated images
    await ProductImage.deleteMany({ product: product._id });

    // Trigger on-demand revalidation of catalog and detail page
    try {
      revalidatePath('/');
      revalidatePath('/products');
      revalidatePath(`/products/${product.slug}`);
    } catch (revalError) {
      console.error('Revalidation error after product deletion:', revalError);
    }

    return successResponse({ message: 'Product deleted' });
  } catch (error) {
    console.error('DELETE /api/products/[slug] error:', error);
    return errorResponse('Failed to delete product');
  }
}

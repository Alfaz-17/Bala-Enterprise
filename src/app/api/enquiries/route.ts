import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongoose';
import { Enquiry } from '@/models/Enquiry';
import { Product } from '@/models/Product';
import { createEnquirySchema, updateEnquiryStatusSchema } from '@/lib/validations';
import {
  successResponse,
  createdResponse,
  validationError,
  errorResponse,
} from '@/lib/api-response';

// In-memory sliding-window rate limiter per client IP (max 10 submissions per 10 min)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 10;
const enquiryRateStore = new Map<string, number[]>();

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const timestamps = (enquiryRateStore.get(ipKey) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    enquiryRateStore.set(ipKey, timestamps);
    return true;
  }
  timestamps.push(now);
  enquiryRateStore.set(ipKey, timestamps);

  // Prevent unbounded memory growth across long-lived server instances
  if (enquiryRateStore.size > 1000) {
    for (const [key, list] of enquiryRateStore.entries()) {
      if (list.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        enquiryRateStore.delete(key);
      }
    }
  }
  return false;
}

/**
 * GET /api/enquiries
 * List all enquiries with optional status filter (admin).
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));

    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;

    const total = await Enquiry.countDocuments(filter);
    const enquiries = await Enquiry.find(filter)
      .populate({ path: 'product', select: 'name slug', model: Product })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return successResponse({ total, page, limit, data: enquiries });
  } catch (error) {
    console.error('GET /api/enquiries error:', error);
    return errorResponse('Failed to fetch enquiries');
  }
}

/**
 * POST /api/enquiries
 * Public endpoint — contact form / "Request Quote" submissions.
 * Protected with honeypot detection + IP rate limiting.
 */
export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    if (clientIp !== 'unknown' && isRateLimited(clientIp)) {
      return errorResponse(
        'Too many enquiry attempts. Please wait a few minutes or call our sales team directly.',
        'RATE_LIMITED',
        429
      );
    }

    const body = await request.json();

    // Silent honeypot reject so automated bots think submission succeeded without storing spam
    if (typeof body?._hp === 'string' && body._hp.trim().length > 0) {
      return createdResponse({
        message: 'Enquiry submitted successfully',
        enquiryId: 'accepted',
      });
    }

    await connectToDatabase();
    const parsed = createEnquirySchema.safeParse(body);

    if (!parsed.success) {
      return validationError(parsed.error.issues[0].message);
    }

    const { productId, _hp, ...rest } = parsed.data;
    void _hp;
    const validProductId =
      productId && mongoose.Types.ObjectId.isValid(productId)
        ? new mongoose.Types.ObjectId(productId)
        : undefined;

    const enquiry = await Enquiry.create({
      ...rest,
      product: validProductId,
    });

    return createdResponse({
      message: 'Enquiry submitted successfully',
      enquiryId: enquiry._id,
    });
  } catch (error) {
    console.error('POST /api/enquiries error:', error);
    return errorResponse('Failed to submit enquiry');
  }
}

/**
 * PATCH /api/enquiries
 * Update enquiry status by id (admin). Pass { id, status } in body.
 */
export async function PATCH(request: NextRequest) {
  try {
    await connectToDatabase();
    const body = await request.json();
    const { id, ...rest } = body;

    if (!id) {
      return validationError('Enquiry ID is required');
    }

    const parsed = updateEnquiryStatusSchema.safeParse(rest);
    if (!parsed.success) {
      return validationError(parsed.error.issues[0].message);
    }

    const enquiry = await Enquiry.findByIdAndUpdate(id, parsed.data, {
      new: true,
    }).lean();

    if (!enquiry) {
      return errorResponse('Enquiry not found', 'NOT_FOUND', 404);
    }

    return successResponse(enquiry);
  } catch (error) {
    console.error('PATCH /api/enquiries error:', error);
    return errorResponse('Failed to update enquiry');
  }
}

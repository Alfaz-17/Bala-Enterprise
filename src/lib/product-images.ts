// Existing covers remain visible until reviewed. Additional legacy photos may
// depict different models, so publish them only after an explicit review.
export const publicProductImageFilter = {
  $or: [
    { reviewStatus: 'approved' as const },
    { isPrimary: true, reviewStatus: { $exists: false } },
  ],
};

export type ImageReviewStatus = 'pending' | 'approved' | 'rejected';

export function parseImageReviewStatus(value: unknown): ImageReviewStatus | undefined {
  return value === 'pending' || value === 'approved' || value === 'rejected'
    ? value
    : undefined;
}

export function hasApprovedImageWithoutAlt(images: unknown): boolean {
  return Array.isArray(images) && images.some((image) =>
    image && typeof image === 'object' && image.reviewStatus === 'approved' &&
    (typeof image.altText !== 'string' || !image.altText.trim())
  );
}

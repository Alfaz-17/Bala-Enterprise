import { z } from 'zod/v4';

// ---------------------------------------------------------------------------
// Category
// ---------------------------------------------------------------------------
export const createCategorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  slug: z.string().min(1, 'Slug is required').max(120),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  imageAltText: z.string().max(250).optional(),
  seoTitle: z.string().max(70).optional(),
  seoDescription: z.string().max(170).optional(),
  h1: z.string().max(180).optional(),
  intro: z.string().max(2000).optional(),
  buyingGuide: z.array(z.string().max(300)).max(20).optional(),
  applications: z.array(z.string().max(250)).max(20).optional(),
  keySpecs: z.record(z.string(), z.string()).optional(),
  faqs: z.array(z.object({ question: z.string().min(1).max(250), answer: z.string().min(1).max(1000) })).max(20).optional(),
  sortOrder: z.number().int().optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

// ---------------------------------------------------------------------------
// Product
// ---------------------------------------------------------------------------
export const createProductSchema = z.object({
  name: z.string().min(1, 'Name is required').max(150),
  slug: z.string().min(1, 'Slug is required').max(180),
  modelNumber: z.string().max(50).optional(),
  capacity: z.string().max(50).optional(),
  capacityUnit: z.string().max(30).optional(),
  span: z.string().max(50).optional(),
  specifications: z.record(z.string(), z.any()).optional(),
  priceMin: z.number().optional(),
  priceMax: z.number().optional(),
  priceDisplay: z.string().max(50).optional(),
  shortDescription: z.string().max(500).optional(),
  fullDescription: z.string().optional(),
  seoTitle: z.string().max(70).optional(),
  seoDescription: z.string().max(170).optional(),
  primaryKeyword: z.string().max(120).optional(),
  supportingKeywords: z.array(z.string().max(120)).max(20).optional(),
  h1: z.string().max(180).optional(),
  aeoAnswer: z.string().max(800).optional(),
  shortIntro: z.string().max(1000).optional(),
  applications: z.array(z.string().max(250)).max(30).optional(),
  faqs: z.array(z.object({
    question: z.string().min(1).max(250),
    answer: z.string().min(1).max(1000),
  })).max(20).optional(),
  videoUrl: z.string().max(300).optional(),
  brand: z.string().max(100).optional(),
  manufacturerType: z.enum(['manufactured', 'supplied']).optional(),
  availabilityStatus: z.enum(['made_to_order', 'on_request', 'in_stock', 'out_of_stock']).optional(),
  leadTimeDays: z.number().int().min(0).optional(),
  warrantyMonths: z.number().int().min(0).optional(),
  minOrderQuantity: z.string().max(80).optional(),
  originCountry: z.string().max(80).optional(),
  packagingType: z.string().max(150).optional(),
  usageApplication: z.string().max(250).optional(),
  powerSource: z.string().max(100).optional(),
  supplyAbility: z.string().max(120).optional(),
  relatedProductIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid related product ID')).max(12).optional(),
  featured: z.boolean().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  categoryId: z.string().min(1, 'Category ID is required'),
});

export const updateProductSchema = createProductSchema.partial();

// ---------------------------------------------------------------------------
// Project
// ---------------------------------------------------------------------------
export const createProjectSchema = z.object({
  title: z.string().min(1, 'Title is required').max(150),
  slug: z.string().min(1, 'Slug is required').max(180),
  clientName: z.string().max(150).optional(),
  industryType: z.string().max(100).optional(),
  productId: z.string().optional(),
  description: z.string().optional(),
  location: z.string().max(150).optional(),
  completedDate: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

// ---------------------------------------------------------------------------
// Testimonial
// ---------------------------------------------------------------------------
export const createTestimonialSchema = z.object({
  clientName: z.string().min(1, 'Client name is required').max(150),
  companyName: z
    .string()
    .trim()
    .max(150)
    .optional()
    .transform((v) => (v ? v : undefined)),
  location: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : undefined)),
  equipmentBought: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? v : undefined)),
  rating: z.number().int().min(1).max(5),
  reviewText: z.string().min(1, 'Review text is required'),
  source: z.enum(['google', 'manual', 'indiamart', 'instagram']).optional(),
  mediaUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : undefined)),
  mediaType: z.enum(['none', 'image', 'video']).optional(),
  instagramPostUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : undefined)),
  status: z.enum(['active', 'inactive']).optional(),
});

export const updateTestimonialSchema = createTestimonialSchema.partial();

// ---------------------------------------------------------------------------
// BlogPost
// ---------------------------------------------------------------------------
export const createBlogPostSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  slug: z.string().min(1, 'Slug is required').max(220),
  content: z.string().min(1, 'Content is required'),
  featuredImage: z.string().optional(),
  featuredImageAltText: z.string().max(250).optional(),
  metaDescription: z.string().max(300).optional(),
  status: z.enum(['draft', 'published']).optional(),
  publishedAt: z.string().optional(),
});

export const updateBlogPostSchema = createBlogPostSchema.partial();

// ---------------------------------------------------------------------------
// Enquiry (public form submission)
// ---------------------------------------------------------------------------
export const createEnquirySchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name or company name').max(150),
  companyName: z
    .string()
    .trim()
    .max(150)
    .optional()
    .transform((v) => (v ? v : undefined)),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone or WhatsApp number')
    .max(25, 'Phone number is too long')
    .refine(
      (val) => val.replace(/\D/g, '').length >= 7,
      'Please enter at least 7 digits for your phone or WhatsApp number'
    ),
  email: z
    .union([z.email('Please enter a valid email address'), z.literal('')])
    .optional()
    .transform((v) => (v ? v : undefined)),
  productId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined)),
  productName: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v ? v : undefined)),
  quantity: z.coerce
    .number()
    .int()
    .min(1, 'Quantity must be at least 1')
    .max(9999)
    .optional(),
  city: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : undefined)),
  message: z.string().trim().min(1, 'Please tell us what you need').max(3000),
  sourcePage: z.string().trim().min(1, 'Source page is required').max(150),
  _hp: z.string().max(200).optional(),
});

export const updateEnquiryStatusSchema = z.object({
  status: z.enum(['new', 'contacted', 'converted', 'closed']),
});

// ---------------------------------------------------------------------------
// SiteSettings
// ---------------------------------------------------------------------------
export const updateSiteSettingsSchema = z.object({
  settingKey: z.string().min(1),
  settingValue: z.string(),
});

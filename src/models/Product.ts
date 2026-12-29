import mongoose, { Schema, Document, Model } from 'mongoose';
import { ICategory } from './Category';

export interface IProduct extends Document {
  name: string;
  slug: string;
  modelNumber?: string;
  capacity?: string;
  capacityUnit?: string;
  span?: string;
  specifications?: Record<string, any>;
  priceMin?: number;
  priceMax?: number;
  priceDisplay?: string;
  shortDescription?: string;
  fullDescription?: string;
  seoTitle?: string;
  seoDescription?: string;
  primaryKeyword?: string;
  supportingKeywords?: string[];
  h1?: string;
  aeoAnswer?: string;
  shortIntro?: string;
  applications?: string[];
  faqs?: { question: string; answer: string }[];
  videoUrl?: string;
  brand?: string;
  manufacturerType?: 'manufactured' | 'supplied';
  availabilityStatus?: 'made_to_order' | 'on_request' | 'in_stock' | 'out_of_stock';
  leadTimeDays?: number;
  warrantyMonths?: number;
  minOrderQuantity?: string;
  originCountry?: string;
  packagingType?: string;
  usageApplication?: string;
  powerSource?: string;
  supplyAbility?: string;
  relatedProductIds?: mongoose.Types.ObjectId[];
  redirectFromSlugs?: string[];
  redirectToSlug?: string;
  featured?: boolean;
  status: 'active' | 'inactive';
  category: ICategory['_id'];
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    modelNumber: { type: String },
    capacity: { type: String },
    capacityUnit: { type: String, trim: true, maxlength: 30 },
    span: { type: String },
    specifications: { type: Schema.Types.Mixed },
    priceMin: { type: Number },
    priceMax: { type: Number },
    priceDisplay: { type: String },
    shortDescription: { type: String },
    fullDescription: { type: String },
    seoTitle: { type: String, trim: true, maxlength: 70 },
    seoDescription: { type: String, trim: true, maxlength: 170 },
    primaryKeyword: { type: String, trim: true, maxlength: 120 },
    supportingKeywords: [{ type: String, trim: true }],
    h1: { type: String, trim: true, maxlength: 180 },
    aeoAnswer: { type: String, trim: true, maxlength: 800 },
    shortIntro: { type: String, trim: true, maxlength: 1000 },
    applications: [{ type: String, trim: true }],
    faqs: [{ question: { type: String, trim: true }, answer: { type: String, trim: true } }],
    videoUrl: { type: String, trim: true, maxlength: 300 },
    brand: { type: String, trim: true },
    manufacturerType: { type: String, enum: ['manufactured', 'supplied'] },
    availabilityStatus: {
      type: String,
      enum: ['made_to_order', 'on_request', 'in_stock', 'out_of_stock'],
      default: 'on_request',
    },
    leadTimeDays: { type: Number, min: 0 },
    warrantyMonths: { type: Number, min: 0 },
    minOrderQuantity: { type: String, trim: true, maxlength: 80 },
    originCountry: { type: String, trim: true, maxlength: 80 },
    packagingType: { type: String, trim: true, maxlength: 150 },
    usageApplication: { type: String, trim: true, maxlength: 250 },
    powerSource: { type: String, trim: true, maxlength: 100 },
    supplyAbility: { type: String, trim: true, maxlength: 120 },
    relatedProductIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    redirectFromSlugs: [{ type: String, trim: true }],
    redirectToSlug: { type: String, trim: true },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  },
  { timestamps: true }
);

export const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);

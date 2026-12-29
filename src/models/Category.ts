import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICategory extends Document {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  imageAltText?: string;
  seoTitle?: string;
  seoDescription?: string;
  h1?: string;
  intro?: string;
  buyingGuide?: string[];
  applications?: string[];
  keySpecs?: Record<string, string>;
  faqs?: { question: string; answer: string }[];
  sortOrder?: number;
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String },
    imageUrl: { type: String },
    imageAltText: { type: String, trim: true, maxlength: 250 },
    seoTitle: { type: String, trim: true, maxlength: 70 },
    seoDescription: { type: String, trim: true, maxlength: 170 },
    h1: { type: String, trim: true, maxlength: 180 },
    intro: { type: String, trim: true, maxlength: 2000 },
    buyingGuide: [{ type: String, trim: true }],
    applications: [{ type: String, trim: true }],
    keySpecs: { type: Schema.Types.Mixed },
    faqs: [{ question: { type: String, trim: true }, answer: { type: String, trim: true } }],
    sortOrder: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

export const Category: Model<ICategory> =
  mongoose.models.Category || mongoose.model<ICategory>('Category', CategorySchema);

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITestimonial extends Document {
  clientName: string;
  companyName?: string;
  location?: string;
  equipmentBought?: string;
  rating: number;
  reviewText: string;
  source: 'google' | 'manual' | 'indiamart' | 'instagram';
  mediaUrl?: string;
  mediaType?: 'none' | 'image' | 'video';
  instagramPostUrl?: string;
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

const TestimonialSchema = new Schema<ITestimonial>(
  {
    clientName: { type: String, required: true, trim: true },
    companyName: { type: String, trim: true },
    location: { type: String, trim: true },
    equipmentBought: { type: String, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    reviewText: { type: String, required: true },
    source: {
      type: String,
      enum: ['google', 'manual', 'indiamart', 'instagram'],
      default: 'manual',
    },
    mediaUrl: { type: String, trim: true },
    mediaType: {
      type: String,
      enum: ['none', 'image', 'video'],
      default: 'none',
    },
    instagramPostUrl: { type: String, trim: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

export const Testimonial: Model<ITestimonial> =
  mongoose.models.Testimonial ||
  mongoose.model<ITestimonial>('Testimonial', TestimonialSchema);

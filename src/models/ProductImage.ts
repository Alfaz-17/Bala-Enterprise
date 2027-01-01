import mongoose, { Schema, Document, Model } from 'mongoose';
import { IProduct } from './Product';

export interface IProductImage extends Document {
  url: string;
  altText?: string;
  caption?: string;
  imageType?: 'main' | 'in-use' | 'detail' | 'test' | 'dimensions' | 'packing';
  width?: number;
  height?: number;
  sortOrder?: number;
  isPrimary?: boolean;
  reviewStatus?: 'pending' | 'approved' | 'rejected';
  product: IProduct['_id'];
  createdAt: Date;
  updatedAt: Date;
}

const ProductImageSchema = new Schema<IProductImage>(
  {
    url: { type: String, required: true },
    altText: { type: String },
    caption: { type: String, trim: true, maxlength: 300 },
    imageType: { type: String, enum: ['main', 'in-use', 'detail', 'test', 'dimensions', 'packing'] },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    sortOrder: { type: Number, default: 0 },
    isPrimary: { type: Boolean, default: false },
    reviewStatus: { type: String, enum: ['pending', 'approved', 'rejected'] },
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  },
  { timestamps: true }
);

export const ProductImage: Model<IProductImage> =
  mongoose.models.ProductImage ||
  mongoose.model<IProductImage>('ProductImage', ProductImageSchema);

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import ImageUpload from '@/components/admin/ImageUpload';
import { uploadImage } from '@/lib/upload-client';

export type TestimonialSource = 'manual' | 'google' | 'indiamart' | 'instagram';
export type TestimonialMediaType = 'none' | 'image' | 'video';

export interface TestimonialFormInitialData {
  _id?: string;
  clientName?: string;
  companyName?: string;
  location?: string;
  equipmentBought?: string;
  rating?: number;
  reviewText?: string;
  source?: TestimonialSource;
  mediaUrl?: string;
  mediaType?: TestimonialMediaType;
  instagramPostUrl?: string;
  status?: 'active' | 'inactive';
}

interface TestimonialFormProps {
  mode: 'create' | 'edit';
  initialData?: TestimonialFormInitialData;
}

export default function TestimonialForm({
  mode,
  initialData,
}: TestimonialFormProps) {
  const router = useRouter();

  const [clientName, setClientName] = useState(initialData?.clientName || '');
  const [companyName, setCompanyName] = useState(initialData?.companyName || '');
  const [location, setLocation] = useState(initialData?.location || '');
  const [equipmentBought, setEquipmentBought] = useState(
    initialData?.equipmentBought || ''
  );
  const [rating, setRating] = useState(initialData?.rating || 5);
  const [reviewText, setReviewText] = useState(initialData?.reviewText || '');
  const [source, setSource] = useState<TestimonialSource>(
    initialData?.source || 'instagram'
  );
  const [mediaType, setMediaType] = useState<TestimonialMediaType>(
    initialData?.mediaType || 'none'
  );
  const [mediaUrl, setMediaUrl] = useState(initialData?.mediaUrl || '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [instagramPostUrl, setInstagramPostUrl] = useState(
    initialData?.instagramPostUrl || ''
  );
  const [status, setStatus] = useState<'active' | 'inactive'>(
    initialData?.status || 'active'
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    try {
      let finalMediaUrl = mediaUrl.trim();
      if (mediaType === 'image' && imageFile) {
        finalMediaUrl = (await uploadImage(imageFile)).url;
      }

      const body = {
        clientName: clientName.trim(),
        companyName: companyName.trim() || undefined,
        location: location.trim() || undefined,
        equipmentBought: equipmentBought.trim() || undefined,
        rating,
        reviewText: reviewText.trim(),
        source,
        mediaType,
        mediaUrl: mediaType === 'none' ? undefined : finalMediaUrl || undefined,
        instagramPostUrl: instagramPostUrl.trim() || undefined,
        status,
      };

      const endpoint =
        mode === 'edit' && initialData?._id
          ? `/api/testimonials/${initialData._id}`
          : '/api/testimonials';
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();
      if (!json.success) {
        toast.error(
          json.error?.message ||
            `Failed to ${mode === 'edit' ? 'update' : 'create'} testimonial`
        );
        return;
      }

      toast.success(
        mode === 'edit'
          ? 'Testimonial updated successfully'
          : 'Testimonial created successfully'
      );
      router.push('/admin/testimonials');
    } catch (err) {
      console.error(err);
      toast.error(
        `Failed to ${mode === 'edit' ? 'update' : 'create'} testimonial`
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 bg-card border border-border p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="clientName"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Client Name *
          </label>
          <input
            id="clientName"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            required
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="e.g. Rajesh Patel"
          />
        </div>

        <div>
          <label
            htmlFor="companyName"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Company Name
          </label>
          <input
            id="companyName"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="e.g. Shree Engineering Works"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="location"
            className="block text-sm font-medium text-foreground mb-1"
          >
            City / Industrial Area
          </label>
          <input
            id="location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="e.g. Rajkot, Gujarat"
          />
        </div>

        <div>
          <label
            htmlFor="equipmentBought"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Equipment Supplied
          </label>
          <input
            id="equipmentBought"
            value={equipmentBought}
            onChange={(e) => setEquipmentBought(e.target.value)}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="e.g. 2 Ton CD1 Wire Rope Hoist"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="rating"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Rating *
          </label>
          <select
            id="rating"
            value={rating}
            onChange={(e) => setRating(parseInt(e.target.value, 10) || 5)}
            required
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="source"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Source
          </label>
          <select
            id="source"
            value={source}
            onChange={(e) => setSource(e.target.value as TestimonialSource)}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="instagram">Instagram</option>
            <option value="google">Google Reviews</option>
            <option value="indiamart">IndiaMART</option>
            <option value="manual">Manual / Direct Client</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="reviewText"
          className="block text-sm font-medium text-foreground mb-1"
        >
          Review / Client Quote *
        </label>
        <textarea
          id="reviewText"
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          required
          rows={4}
          className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-y"
          placeholder="Client feedback from Instagram reel, DM screenshot, or Google review..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="mediaType"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Photo or Video Attachment
          </label>
          <select
            id="mediaType"
            value={mediaType}
            onChange={(e) => {
              const next = e.target.value as TestimonialMediaType;
              setMediaType(next);
              if (next === 'none') {
                setImageFile(null);
              }
            }}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="none">Text Review Only</option>
            <option value="image">Photo / Dispatch / DM Screenshot</option>
            <option value="video">Video (YouTube / MP4 / WebM)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="instagramPostUrl"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Original Instagram Post / Reel URL (Optional)
          </label>
          <input
            id="instagramPostUrl"
            type="url"
            value={instagramPostUrl}
            onChange={(e) => setInstagramPostUrl(e.target.value)}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="https://www.instagram.com/reel/..."
          />
        </div>
      </div>

      {mediaType === 'image' && (
        <ImageUpload
          label="Client / Dispatch Photo or Screenshot"
          value={mediaUrl}
          onChange={setMediaUrl}
          onFileReady={setImageFile}
          uploading={saving}
        />
      )}

      {mediaType === 'video' && (
        <div>
          <label
            htmlFor="videoMediaUrl"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Video URL (YouTube Shorts/Watch link or direct MP4/WebM URL)
          </label>
          <input
            id="videoMediaUrl"
            type="url"
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="https://www.youtube.com/shorts/..."
          />
        </div>
      )}

      <div>
        <label
          htmlFor="status"
          className="block text-sm font-medium text-foreground mb-1"
        >
          Status
        </label>
        <select
          id="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
          className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="flex gap-4 pt-4 border-t border-border">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving
            ? mode === 'edit'
              ? 'Saving...'
              : 'Creating...'
            : mode === 'edit'
              ? 'Save Changes'
              : 'Create Testimonial'}
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/testimonials')}
          className="px-5 py-2 border border-input hover:bg-accent transition-colors text-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

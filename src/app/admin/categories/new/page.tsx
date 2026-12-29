'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import ImageUpload from '@/components/admin/ImageUpload';
import { uploadImage } from '@/lib/upload-client';

function parseFaqLines(value: string) {
  return value.split(/\r?\n/).flatMap((line) => {
    const divider = line.indexOf('|');
    if (divider < 1) return [];
    const question = line.slice(0, divider).trim();
    const answer = line.slice(divider + 1).trim();
    return question && answer ? [{ question, answer }] : [];
  });
}

export default function NewCategoryPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);

    try {
      let finalImageUrl = imageUrl;

      if (imageFile) {
        finalImageUrl = (await uploadImage(imageFile, `${String(formData.get('slug') || 'category')}-category`)).url;
      }

      const body = {
        name: formData.get('name') as string,
        slug: formData.get('slug') as string,
        description: formData.get('description') as string,
        imageUrl: finalImageUrl || undefined,
        imageAltText: formData.get('imageAltText') as string,
        seoTitle: formData.get('seoTitle') as string,
        seoDescription: formData.get('seoDescription') as string,
        h1: formData.get('h1') as string,
        intro: formData.get('intro') as string,
        buyingGuide: String(formData.get('buyingGuide') || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
        applications: String(formData.get('applications') || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
        faqs: parseFaqLines(String(formData.get('faqs') || '')),
        sortOrder: parseInt(formData.get('sortOrder') as string) || 0,
      };

      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error?.message || 'Failed to create category');
      }

      toast.success('Category created successfully');
      router.push('/admin/categories');
    } catch (err: any) {
      toast.error(err.message || 'Failed to create category');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-heading text-3xl font-bold text-foreground mb-8">
        New Category
      </h1>

      <form onSubmit={handleSubmit} className="space-y-5 bg-card border border-border p-6">

        <div>
          <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1">
            Name *
          </label>
          <input
            id="name"
            name="name"
            required
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label htmlFor="slug" className="block text-sm font-medium text-foreground mb-1">
            Slug *
          </label>
          <input
            id="slug"
            name="slug"
            required
            placeholder="e.g. crane"
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-foreground mb-1">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-y"
          />
        </div>

        <div className="space-y-4 border border-border bg-muted/20 p-4">
          <h2 className="font-semibold text-foreground">Category SEO</h2>
          <div><label htmlFor="seoTitle" className="block text-sm font-medium text-foreground mb-1">SEO title (max 70 characters)</label><input id="seoTitle" name="seoTitle" maxLength={70} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="seoDescription" className="block text-sm font-medium text-foreground mb-1">SEO description (max 170 characters)</label><textarea id="seoDescription" name="seoDescription" maxLength={170} rows={3} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="h1" className="block text-sm font-medium text-foreground mb-1">Page heading (H1)</label><input id="h1" name="h1" maxLength={180} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="intro" className="block text-sm font-medium text-foreground mb-1">Category introduction</label><textarea id="intro" name="intro" maxLength={2000} rows={5} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="buyingGuide" className="block text-sm font-medium text-foreground mb-1">Buying guide tips (one per line)</label><textarea id="buyingGuide" name="buyingGuide" rows={4} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="applications" className="block text-sm font-medium text-foreground mb-1">Industrial applications (one per line)</label><textarea id="applications" name="applications" rows={4} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="faqs" className="block text-sm font-medium text-foreground mb-1">Category FAQs (one per line: question | answer)</label><textarea id="faqs" name="faqs" rows={4} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
        </div>

        <ImageUpload
          label="Category Image"
          value={imageUrl}
          onChange={setImageUrl}
          onFileReady={setImageFile}
          uploading={loading}
        />
        <div><label htmlFor="imageAltText" className="block text-sm font-medium text-foreground mb-1">Category image alt text</label><input id="imageAltText" name="imageAltText" maxLength={250} className="w-full px-3 py-2 border border-input bg-background text-foreground" placeholder="Describe what this category image shows" /></div>

        <div>
          <label htmlFor="sortOrder" className="block text-sm font-medium text-foreground mb-1">
            Sort Order
          </label>
          <input
            id="sortOrder"
            name="sortOrder"
            type="number"
            defaultValue={0}
            className="w-20 px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Category'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/admin/categories')}
            className="px-6 py-2 border border-border text-foreground hover:bg-accent transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

'use client';

import { useState, useEffect, use } from 'react';
import { useRouter, useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import ImageUpload from '@/components/admin/ImageUpload';
import { uploadImage } from '@/lib/upload-client';

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageAltText, setImageAltText] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [h1, setH1] = useState('');
  const [intro, setIntro] = useState('');
  const [buyingGuideText, setBuyingGuideText] = useState('');
  const [applicationsText, setApplicationsText] = useState('');
  const [faqsText, setFaqsText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [sortOrder, setSortOrder] = useState(0);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/categories/${id}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          const category = json.data;
          setName(category.name || '');
          setSlug(category.slug || '');
          setDescription(category.description || '');
          setImageAltText(category.imageAltText || '');
          setSeoTitle(category.seoTitle || '');
          setSeoDescription(category.seoDescription || '');
          setH1(category.h1 || '');
          setIntro(category.intro || '');
          setBuyingGuideText(Array.isArray(category.buyingGuide) ? category.buyingGuide.join('\n') : '');
          setApplicationsText(Array.isArray(category.applications) ? category.applications.join('\n') : '');
          setFaqsText(Array.isArray(category.faqs) ? category.faqs.map((faq: { question: string; answer: string }) => `${faq.question} | ${faq.answer}`).join('\n') : '');
          setImageUrl(category.imageUrl || '');
          setSortOrder(category.sortOrder || 0);
          setStatus(category.status || 'active');
        } else {
          toast.error('Failed to load category');
        }
      })
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load category');
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    try {
      let finalImageUrl = imageUrl;

      if (imageFile) {
        finalImageUrl = (await uploadImage(imageFile, `${slug}-category`)).url;
      }

      const body = {
        name,
        slug,
        description,
        imageAltText,
        seoTitle,
        seoDescription,
        h1,
        intro,
        buyingGuide: buyingGuideText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
        applications: applicationsText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
        faqs: faqsText.split(/\r?\n/).flatMap((line) => {
          const divider = line.indexOf('|');
          if (divider < 1) return [];
          const question = line.slice(0, divider).trim();
          const answer = line.slice(divider + 1).trim();
          return question && answer ? [{ question, answer }] : [];
        }),
        imageUrl: finalImageUrl || undefined,
        sortOrder,
        status,
      };

      const res = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();
      if (!json.success) {
        toast.error(json.error?.message || 'Failed to update category');
        return;
      }

      toast.success('Category updated successfully');
      router.push('/admin/categories');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update category');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading category details...</div>;
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading text-3xl font-bold text-foreground">
          Edit Category
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-card border border-border p-6">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1">
            Name *
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-foreground mb-1">
            Description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-y"
          />
        </div>

        <section className="space-y-4 border border-border bg-muted/20 p-4">
          <h2 className="font-semibold text-foreground">Category SEO</h2>
          <div><label htmlFor="seoTitle" className="block text-sm font-medium text-foreground mb-1">SEO title ({seoTitle.length}/70)</label><input id="seoTitle" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={70} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="seoDescription" className="block text-sm font-medium text-foreground mb-1">SEO description ({seoDescription.length}/170)</label><textarea id="seoDescription" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} maxLength={170} rows={3} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="h1" className="block text-sm font-medium text-foreground mb-1">Page heading (H1)</label><input id="h1" value={h1} onChange={(e) => setH1(e.target.value)} maxLength={180} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="intro" className="block text-sm font-medium text-foreground mb-1">Category introduction</label><textarea id="intro" value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={2000} rows={5} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="buyingGuide" className="block text-sm font-medium text-foreground mb-1">Buying guide tips (one per line)</label><textarea id="buyingGuide" value={buyingGuideText} onChange={(e) => setBuyingGuideText(e.target.value)} rows={4} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="applications" className="block text-sm font-medium text-foreground mb-1">Industrial applications (one per line)</label><textarea id="applications" value={applicationsText} onChange={(e) => setApplicationsText(e.target.value)} rows={4} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
          <div><label htmlFor="faqs" className="block text-sm font-medium text-foreground mb-1">Category FAQs (one per line: question | answer)</label><textarea id="faqs" value={faqsText} onChange={(e) => setFaqsText(e.target.value)} rows={4} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
        </section>

        <ImageUpload
          label="Category Image"
          value={imageUrl}
          onChange={setImageUrl}
          onFileReady={setImageFile}
          uploading={saving}
        />
        <div><label htmlFor="imageAltText" className="block text-sm font-medium text-foreground mb-1">Category image alt text</label><input id="imageAltText" value={imageAltText} onChange={(e) => setImageAltText(e.target.value)} maxLength={250} className="w-full px-3 py-2 border border-input bg-background text-foreground" placeholder="Describe what this category image shows" /></div>

        <div>
          <label htmlFor="sortOrder" className="block text-sm font-medium text-foreground mb-1">
            Sort Order
          </label>
          <input
            id="sortOrder"
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-medium text-foreground mb-1">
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
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/admin/categories')}
            className="px-5 py-2 border border-input hover:bg-accent transition-colors text-foreground"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

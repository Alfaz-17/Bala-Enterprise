'use client';

import type { ImageReviewStatus } from '@/lib/product-images';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import ImageUpload from '@/components/admin/ImageUpload';
import ProductPreview from '@/components/admin/ProductPreview';
import { Sparkles, Loader2 } from 'lucide-react';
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

function parseSpecLines(value: string) {
  return Object.fromEntries(value.split(/\r?\n/).flatMap((line) => {
    const divider = line.indexOf('|');
    if (divider < 1) return [];
    const label = line.slice(0, divider).trim();
    const entry = line.slice(divider + 1).trim();
    return label && entry ? [[label, entry]] : [];
  }));
}

interface CategoryItem {
  _id: string;
  name: string;
}

interface ProductItem {
  _id: string;
  name: string;
  slug: string;
}

type ProductImageType = 'main' | 'in-use' | 'detail' | 'test' | 'dimensions' | 'packing';

export default function NewProductPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [capacity, setCapacity] = useState('');
  const [capacityUnit, setCapacityUnit] = useState('');
  const [specificationsText, setSpecificationsText] = useState('');
  const [priceDisplay, setPriceDisplay] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [primaryKeyword, setPrimaryKeyword] = useState('');
  const [supportingKeywordsText, setSupportingKeywordsText] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [h1, setH1] = useState('');
  const [aeoAnswer, setAeoAnswer] = useState('');
  const [shortIntro, setShortIntro] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [applicationsText, setApplicationsText] = useState('');
  const [faqsText, setFaqsText] = useState('');
  const [availabilityStatus, setAvailabilityStatus] = useState<'made_to_order' | 'on_request' | 'in_stock' | 'out_of_stock'>('on_request');
  const [leadTimeDays, setLeadTimeDays] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('');
  const [minOrderQuantity, setMinOrderQuantity] = useState('');
  const [powerSource, setPowerSource] = useState('');
  const [usageApplication, setUsageApplication] = useState('');
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [images, setImages] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<(File | null)[]>([]);
  const [imageAltTexts, setImageAltTexts] = useState<string[]>([]);
  const [imageCaptions, setImageCaptions] = useState<string[]>([]);
  const [imageReviews, setImageReviews] = useState<Array<ImageReviewStatus | 'legacy'>>([]);
  const [imageTypes, setImageTypes] = useState<ProductImageType[]>([]);
  const [imageDimensions, setImageDimensions] = useState<{ width?: number; height?: number }[]>([]);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [availableProducts, setAvailableProducts] = useState<ProductItem[]>([]);
  const [relatedProductIds, setRelatedProductIds] = useState<string[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [tradeIndiaUrl, setTradeIndiaUrl] = useState('');
  const [fetchingTradeIndia, setFetchingTradeIndia] = useState(false);

  // Keep a reference to the first uploaded file for AI analysis
  const [firstFile, setFirstFile] = useState<File | null>(null);

  useEffect(() => {
    fetch('/api/categories?all=true')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setCategories(json.data);
          if (json.data.length > 0) {
            setCategoryId(json.data[0]._id);
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setCategoriesLoading(false));
  }, []);

  useEffect(() => {
    fetch('/api/products?all=true&limit=200')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data?.data)) setAvailableProducts(json.data.data);
      })
      .catch((err) => console.error(err));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryId) {
      toast.error('Please select a category');
      return;
    }

    if (imageReviews.some((status, index) => status === 'approved' && !imageAltTexts[index]?.trim())) {
      toast.error('Add descriptive alt text to each approved photo.');
      return;
    }

    setSaving(true);

    try {
      const uploadedUrls = [...images];
      const uploadedDimensions = [...imageDimensions];
      const uploadPromises = imageFiles.map(async (file, i) => {
        if (file) {
          const uploaded = await uploadImage(file, `${slug}-product-image-${i + 1}`);
          uploadedUrls[i] = uploaded.url;
          uploadedDimensions[i] = { width: uploaded.width, height: uploaded.height };
        }
      });
      await Promise.all(uploadPromises);

      const supportingKeywords = supportingKeywordsText
        .split(/[\r\n,]+/)
        .map((item) => item.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 20);

      const body = {
        name,
        slug,
        categoryId,
        modelNumber: modelNumber || undefined,
        capacity: capacity || undefined,
        capacityUnit: capacityUnit || undefined,
        specifications: parseSpecLines(specificationsText),
        priceDisplay: priceDisplay || undefined,
        shortDescription: shortIntro ? shortIntro.trim().slice(0, 240) : undefined,
        fullDescription: fullDescription || undefined,
        primaryKeyword: primaryKeyword || undefined,
        supportingKeywords,
        seoTitle: seoTitle || undefined,
        seoDescription: seoDescription || undefined,
        h1: h1 || undefined,
        aeoAnswer: aeoAnswer || undefined,
        shortIntro: shortIntro || undefined,
        videoUrl: videoUrl || undefined,
        applications: applicationsText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
        faqs: parseFaqLines(faqsText),
        availabilityStatus,
        leadTimeDays: leadTimeDays ? Number(leadTimeDays) : undefined,
        warrantyMonths: warrantyMonths ? Number(warrantyMonths) : undefined,
        minOrderQuantity: minOrderQuantity || undefined,
        powerSource: powerSource || undefined,
        usageApplication: usageApplication || undefined,
        relatedProductIds,
        featured,
        status,
        images: uploadedUrls.flatMap((url, index) => url ? [{
          url,
          reviewStatus: imageReviews[index] === 'legacy' ? undefined : imageReviews[index] || 'pending',
          altText: imageReviews[index] === 'approved' ? imageAltTexts[index]?.trim() : imageAltTexts[index] || `${name}${capacity ? ` ${capacity}` : ''} product image ${index + 1} - Bala Enterprise`,
          caption: imageCaptions[index] || undefined,
          imageType: imageTypes[index] || (index === 0 ? 'main' : 'detail'),
          width: uploadedDimensions[index]?.width,
          height: uploadedDimensions[index]?.height,
        }] : []),
      };

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();
      if (!json.success) {
        toast.error(json.error?.message || 'Failed to create product');
        return;
      }

      toast.success('Product created successfully');
      router.push('/admin/products');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to create product');
    } finally {
      setSaving(false);
    }
  }

  function addImageField() {
    setImages((prev) => [...prev, '']);
    setImageFiles((prev) => [...prev, null]);
    setImageAltTexts((prev) => [...prev, '']);
    setImageCaptions((prev) => [...prev, '']);
    setImageReviews((prev) => [...prev, 'pending']);
    setImageTypes((prev) => [...prev, prev.length === 0 ? 'main' : 'detail']);
    setImageDimensions((prev) => [...prev, {}]);
  }

  function removeImageField(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImageAltTexts((prev) => prev.filter((_, i) => i !== index));
    setImageCaptions((prev) => prev.filter((_, i) => i !== index));
    setImageReviews((prev) => prev.filter((_, i) => i !== index));
    setImageTypes((prev) => prev.filter((_, i) => i !== index));
    setImageDimensions((prev) => prev.filter((_, i) => i !== index));
    if (index === 0) setFirstFile(null);
  }

  function handleImageAltChange(index: number, value: string) {
    setImageAltTexts((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  function handleImageCaptionChange(index: number, value: string) {
    setImageCaptions((prev) => { const next = [...prev]; next[index] = value; return next; });
  }

  function handleImageTypeChange(index: number, value: ProductImageType) {
    setImageTypes((prev) => { const next = [...prev]; next[index] = value; return next; });
  }

  function handleImageChange(index: number, val: string) {
    setImageReviews((prev) => { const next = [...prev]; next[index] = 'pending'; return next; });
    setImages((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  }

  function handleFileReady(index: number, file: File | null) {
    if (file) setImageReviews((prev) => { const next = [...prev]; next[index] = 'pending'; return next; });
    setImageFiles((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
    if (index === 0) {
      setFirstFile(file);
    }
  }

  // --- AI Auto-Fill ---
  async function handleAiAnalyze() {
    // Get the first image URL or file
    const firstImageUrl = images.find(Boolean);

    if (!firstImageUrl && !firstFile) {
      toast.error('Upload at least one image first to use AI analysis');
      return;
    }

    setAnalyzing(true);

    try {
      let fileToSend: File;

      if (firstFile) {
        fileToSend = firstFile;
      } else if (firstImageUrl) {
        // Fetch the image from URL
        const response = await fetch(firstImageUrl);
        const blob = await response.blob();
        fileToSend = new File([blob], 'product-image.jpg', { type: blob.type });
      } else {
        toast.error('No image available for analysis');
        return;
      }

      const formData = new FormData();
      formData.append('file', fileToSend);

      const res = await fetch('/api/ai-analyze', {
        method: 'POST',
        body: formData,
      });

      const json = await res.json();

      if (!json.success) {
        toast.error(json.error?.message || 'AI analysis failed');
        return;
      }

      const data = json.data;

      // Apply AI suggestions
      if (data.name) setName(data.name);
      if (data.slug) setSlug(data.slug);
      if (data.shortDescription && !shortIntro) setShortIntro(data.shortDescription);
      if (data.fullDescription) setFullDescription(data.fullDescription);
      if (data.capacity) setCapacity(data.capacity);
      if (data.modelNumber) setModelNumber(data.modelNumber);
      if (data.span) {
        setSpecificationsText((prev) => (prev.trim() ? `${prev}\nSpan | ${data.span}` : `Span | ${data.span}`));
      }

      // Try to match the AI-suggested category
      if (data.categoryName) {
        const match = categories.find(
          (c) =>
            c.name.toLowerCase() === data.categoryName.toLowerCase() ||
            c.name.toLowerCase().includes(data.categoryName.toLowerCase()) ||
            data.categoryName.toLowerCase().includes(c.name.toLowerCase())
        );
        if (match) {
          setCategoryId(match._id);
          toast.success(
            `AI auto-filled fields & matched category: "${match.name}"`,
            { duration: 4000 }
          );
        } else {
          toast.success(
            `AI auto-filled fields. Suggested category "${data.categoryName}" — please select manually.`,
            { duration: 5000 }
          );
        }
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'AI analysis failed');
    } finally {
      setAnalyzing(false);
    }
  }

  // --- TradeIndia Auto-Fill ---
  async function handleTradeIndiaAutofill() {
    if (!tradeIndiaUrl) {
      toast.error('Please enter a TradeIndia product URL first');
      return;
    }

    setFetchingTradeIndia(true);
    const loadingToast = toast.loading('Fetching details from TradeIndia...');

    try {
      const res = await fetch('/api/admin/scrape-tradeindia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'product', url: tradeIndiaUrl }),
      });

      const json = await res.json();
      toast.dismiss(loadingToast);

      if (!res.ok || !json.success) {
        toast.error(json.error?.message || 'Failed to fetch details from TradeIndia');
        return;
      }

      const data = json.data;
      if (data.name) {
        setName(data.name);
        setSlug(
          data.slug ||
            data.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
        );
      }
      if (data.modelNumber) setModelNumber(data.modelNumber);
      if (data.capacity) setCapacity(data.capacity);
      if (data.capacityUnit) setCapacityUnit(data.capacityUnit);
      if (data.priceDisplay) setPriceDisplay(data.priceDisplay);
      if (data.fullDescription) setFullDescription(data.fullDescription);
      if (data.primaryKeyword) setPrimaryKeyword(data.primaryKeyword);
      if (Array.isArray(data.supportingKeywords) && data.supportingKeywords.length > 0) {
        setSupportingKeywordsText(data.supportingKeywords.join(', '));
      }
      if (data.seoTitle) setSeoTitle(data.seoTitle);
      if (data.seoDescription) setSeoDescription(data.seoDescription);
      if (data.h1) setH1(data.h1);
      if (data.aeoAnswer) setAeoAnswer(data.aeoAnswer);
      if (data.shortIntro) {
        setShortIntro(data.shortIntro);
      } else if (data.shortDescription) {
        setShortIntro(data.shortDescription);
      }
      if (data.minOrderQuantity) setMinOrderQuantity(data.minOrderQuantity);
      if (data.powerSource) setPowerSource(data.powerSource);
      if (data.usageApplication) setUsageApplication(data.usageApplication);
      if (Array.isArray(data.applications) && data.applications.length > 0) {
        setApplicationsText(data.applications.join('\n'));
      }
      if (Array.isArray(data.faqs) && data.faqs.length > 0) {
        setFaqsText(data.faqs.map((faq: { question: string; answer: string }) => `${faq.question} | ${faq.answer}`).join('\n'));
      }
      if (data.categoryId) setCategoryId(data.categoryId);
      if (data.specifications && typeof data.specifications === 'object') {
        const specLines = Object.entries(data.specifications)
          .map(([k, v]) => `${k} | ${String(v)}`)
          .join('\n');
        if (specLines) setSpecificationsText(specLines);
      }
      const nextImages: string[] =
        Array.isArray(data.images) && data.images.length > 0
          ? data.images
          : data.image
            ? [data.image]
            : [];
      if (nextImages.length > 0) {
        setImages(nextImages);
        setImageFiles(new Array(nextImages.length).fill(null));
        setImageAltTexts(
          nextImages.map(
            (_, idx) =>
              `${data.name || 'Industrial Equipment'}${data.capacity ? ` ${data.capacity}` : ''}${idx > 0 ? ` - View ${idx + 1}` : ''}`
          )
        );
        setImageCaptions(new Array(nextImages.length).fill(''));
        setImageTypes(nextImages.map((_, idx) => (idx === 0 ? 'main' : 'detail')));
        setImageDimensions(new Array(nextImages.length).fill({}));
      }

      toast.success('Form autofilled successfully!');
    } catch (err: any) {
      toast.dismiss(loadingToast);
      toast.error(err.message || 'Error fetching TradeIndia details');
    } finally {
      setFetchingTradeIndia(false);
    }
  }

  const selectedCategoryName = categories.find((c) => c._id === categoryId)?.name;

  return (
    <div className="flex gap-6 items-start">
      {/* Form */}
      <div className="flex-1 max-w-3xl">
        <h1 className="font-heading text-3xl font-bold text-foreground mb-8">
          New Product
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6 bg-card border border-border p-6">
          {/* TradeIndia Auto-Fill */}
          <div className="p-4 bg-muted/40 border border-border space-y-3">
            <div>
              <p className="text-sm font-semibold text-foreground">
                📦 Import from TradeIndia
              </p>
              <p className="text-xs text-muted-foreground">
                Enter any TradeIndia product page URL to automatically fetch and fill the form details
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://www.tradeindia.com/products/..."
                value={tradeIndiaUrl}
                onChange={(e) => setTradeIndiaUrl(e.target.value)}
                className="flex-1 px-3 py-1.5 border border-input bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={handleTradeIndiaAutofill}
                disabled={fetchingTradeIndia}
                className="px-4 py-1.5 bg-[#D85A30] hover:bg-[#c24a24] text-white text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center gap-1.5 shrink-0"
              >
                {fetchingTradeIndia ? 'Fetching...' : 'Autofill Form'}
              </button>
            </div>
          </div>

          {/* AI Auto-Fill Banner */}
          <div className="flex items-center justify-between p-3 bg-primary/5 border border-primary/20">
            <div>
              <p className="text-sm font-medium text-foreground">
                ✨ AI-Powered Auto-Fill
              </p>
              <p className="text-xs text-muted-foreground">
                Upload an image, then click to auto-fill product details with AI
              </p>
            </div>
            <button
              type="button"
              onClick={handleAiAnalyze}
              disabled={analyzing || (!images.some(Boolean) && !firstFile)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  AI Auto-Fill
                </>
              )}
            </button>
          </div>

          {/* Multiple Product Images - MOVED TO TOP */}
          <div className="space-y-4 pb-4 border-b border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Product Images</h3>
              <button
                type="button"
                onClick={addImageField}
                className="text-xs px-2.5 py-1.5 bg-muted border border-input hover:bg-accent text-foreground transition-colors font-medium"
              >
                + Add Image
              </button>
            </div>

            {images.length === 0 ? (
              <div
                className="flex flex-col items-center justify-center gap-2 p-8 border-2 border-dashed border-input cursor-pointer hover:border-primary/50 hover:bg-accent/30 transition-all"
                onClick={addImageField}
              >
                <p className="text-sm text-muted-foreground">
                  Click here to add your first product image
                </p>
                <p className="text-xs text-muted-foreground">
                  Images help AI analyze your product automatically
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {images.map((imgUrl, index) => (
                  <div key={index} className="flex gap-4 items-end border border-border bg-accent/20 p-4">
                    <div className="flex-1">
                      <ImageUpload
                        label={`Image #${index + 1} ${index === 0 ? '(Primary / Cover)' : ''}`}
                        value={imgUrl}
                        onChange={(val) => handleImageChange(index, val)}
                        onFileReady={(file) => handleFileReady(index, file)}
                        uploading={saving}
                      />
                      <label className="mt-3 block text-xs font-medium text-foreground" htmlFor={`image-alt-${index}`}>
                        Image alt text
                      </label>
                      <input
                        id={`image-alt-${index}`}
                        value={imageAltTexts[index] || ''}
                        onChange={(e) => handleImageAltChange(index, e.target.value)}
                        maxLength={250}
                        placeholder={`${name || 'Product'}${capacity ? ` ${capacity}` : ''}, describe this specific photo`}
                        className="mt-1 w-full px-3 py-2 border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <label className="mt-3 block text-xs font-medium text-foreground" htmlFor={`image-review-${index}`}>Photo match review</label>
                      <select id={`image-review-${index}`} value={imageReviews[index] || 'pending'} onChange={(e) => setImageReviews((prev) => { const next = [...prev]; next[index] = e.target.value as ImageReviewStatus | 'legacy'; return next; })} className="mt-1 w-full px-3 py-2 border border-input bg-background text-sm">
                        <option value="pending">Pending review</option><option value="approved">Approved for this product</option><option value="rejected">Does not match</option>
                      </select>
                      <p className="mt-1 text-xs text-muted-foreground">Approve only photos that match this product. Unreviewed additional photos stay hidden.</p>
                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        <div><label htmlFor={`image-caption-${index}`} className="block text-xs font-medium text-foreground">Caption (optional)</label><input id={`image-caption-${index}`} value={imageCaptions[index] || ''} onChange={(e) => handleImageCaptionChange(index, e.target.value)} maxLength={300} className="mt-1 w-full px-3 py-2 border border-input bg-background text-sm" /></div>
                        <div><label htmlFor={`image-type-${index}`} className="block text-xs font-medium text-foreground">Photo type</label><select id={`image-type-${index}`} value={imageTypes[index] || (index === 0 ? 'main' : 'detail')} onChange={(e) => handleImageTypeChange(index, e.target.value as ProductImageType)} className="mt-1 w-full px-3 py-2 border border-input bg-background text-sm"><option value="main">Main</option><option value="in-use">In use</option><option value="detail">Detail</option><option value="test">Test</option><option value="dimensions">Dimensions</option><option value="packing">Packing / dispatch</option></select></div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeImageField(index)}
                      className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium h-[42px] flex items-center justify-center"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1">
                Name *
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
                }}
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-foreground mb-1">
                Category *
              </label>
              {categoriesLoading ? (
                <div className="text-sm text-muted-foreground py-2">Loading categories...</div>
              ) : (
                <select
                  id="category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label htmlFor="modelNumber" className="block text-sm font-medium text-foreground mb-1">
                Model Number
              </label>
              <input
                id="modelNumber"
                value={modelNumber}
                onChange={(e) => setModelNumber(e.target.value)}
                placeholder="e.g. BE-50T"
                className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label htmlFor="capacity" className="block text-sm font-medium text-foreground mb-1">
                Capacity
              </label>
              <input
                id="capacity"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="e.g. 5 Ton to 100 Ton"
                className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label htmlFor="capacityUnit" className="block text-sm font-medium text-foreground mb-1">Capacity Unit</label>
              <input id="capacityUnit" value={capacityUnit} onChange={(e) => setCapacityUnit(e.target.value)} placeholder="e.g. ton" className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <div>
              <label htmlFor="priceDisplay" className="block text-sm font-medium text-foreground mb-1">
                Price Display Text
              </label>
              <input
                id="priceDisplay"
                value={priceDisplay}
                onChange={(e) => setPriceDisplay(e.target.value)}
                placeholder="e.g. On Request"
                className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="fullDescription" className="block text-sm font-medium text-foreground mb-1">
              Full Description
            </label>
            <textarea
              id="fullDescription"
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              rows={5}
              className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-y"
            />
          </div>

          <div>
            <label htmlFor="specifications" className="block text-sm font-medium text-foreground mb-1">Technical specifications (one per line: label | value)</label>
            <textarea id="specifications" value={specificationsText} onChange={(e) => setSpecificationsText(e.target.value)} rows={6} placeholder={'Lift height | Enter verified value\nLifting speed | Enter verified value\nMotor power | Enter verified value'} className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-y" />
          </div>

          <section className="space-y-5 border border-border bg-muted/20 p-5">
            <div>
              <h2 className="font-semibold text-foreground">Product SEO, AEO &amp; GEO optimization</h2>
              <p className="mt-1 text-xs text-muted-foreground">Target high-intent search queries, Google AI Overviews, and buyer answers. Leave fields blank to use automatic catalog defaults.</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="primaryKeyword" className="block text-sm font-medium text-foreground mb-1">Primary SEO keyword</label>
                <input id="primaryKeyword" value={primaryKeyword} onChange={(e) => setPrimaryKeyword(e.target.value)} maxLength={120} placeholder="e.g. 1 ton hhbb electric chain hoist" className="w-full px-3 py-2 border border-input bg-background text-foreground" />
              </div>
              <div>
                <label htmlFor="videoUrl" className="block text-sm font-medium text-foreground mb-1">YouTube demo / inspection video URL</label>
                <input id="videoUrl" type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} maxLength={300} placeholder="https://www.youtube.com/watch?v=..." className="w-full px-3 py-2 border border-input bg-background text-foreground" />
              </div>
            </div>
            <div>
              <label htmlFor="supportingKeywords" className="block text-sm font-medium text-foreground mb-1">Supporting &amp; long-tail keywords (comma or newline separated)</label>
              <textarea id="supportingKeywords" value={supportingKeywordsText} onChange={(e) => setSupportingKeywordsText(e.target.value)} rows={2} placeholder="hhbb 1 ton chain hoist price, electric chain hoist supplier bhavnagar, 1 ton hoist 415v india" className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="seoTitle" className="block text-sm font-medium text-foreground mb-1">SEO title core ({seoTitle.length}/42 recommended · {seoTitle.length ? seoTitle.length + 18 : 0}/60 full tag)</label>
              <input id="seoTitle" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={70} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="seoDescription" className="block text-sm font-medium text-foreground mb-1">SEO meta description ({seoDescription.length}/155 chars · Target 120–155)</label>
              <textarea id="seoDescription" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} maxLength={170} rows={3} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="h1" className="block text-sm font-medium text-foreground mb-1">Page heading (H1)</label>
              <input id="h1" value={h1} onChange={(e) => setH1(e.target.value)} maxLength={180} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="aeoAnswer" className="block text-sm font-medium text-foreground mb-1">AEO quick answer for Google snippets &amp; AI search ({aeoAnswer.trim() ? aeoAnswer.trim().split(/\s+/).length : 0} words · Target 40–60 words)</label>
              <textarea id="aeoAnswer" value={aeoAnswer} onChange={(e) => setAeoAnswer(e.target.value)} maxLength={500} rows={3} placeholder="Direct 1-paragraph summary with capacity, price/MOQ, Bhavnagar dispatch, and GST billing." className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="shortIntro" className="block text-sm font-medium text-foreground mb-1">Hero product introduction</label>
              <textarea id="shortIntro" value={shortIntro} onChange={(e) => setShortIntro(e.target.value)} maxLength={1000} rows={3} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <div>
                <label htmlFor="availabilityStatus" className="block text-sm font-medium text-foreground mb-1">Availability</label>
                <select id="availabilityStatus" value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value as typeof availabilityStatus)} className="w-full px-3 py-2 border border-input bg-background text-foreground">
                  <option value="on_request">Confirm with sales</option><option value="made_to_order">Made to order</option><option value="in_stock">In stock</option><option value="out_of_stock">Unavailable</option>
                </select>
              </div>
              <div><label htmlFor="leadTimeDays" className="block text-sm font-medium text-foreground mb-1">Lead time (days)</label><input id="leadTimeDays" type="number" min="0" value={leadTimeDays} onChange={(e) => setLeadTimeDays(e.target.value)} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
              <div><label htmlFor="warrantyMonths" className="block text-sm font-medium text-foreground mb-1">Warranty (months)</label><input id="warrantyMonths" type="number" min="0" value={warrantyMonths} onChange={(e) => setWarrantyMonths(e.target.value)} className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <div><label htmlFor="minOrderQuantity" className="block text-sm font-medium text-foreground mb-1">Min Order Qty (MOQ)</label><input id="minOrderQuantity" value={minOrderQuantity} onChange={(e) => setMinOrderQuantity(e.target.value)} maxLength={80} placeholder="e.g. 1 Unit" className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
              <div><label htmlFor="powerSource" className="block text-sm font-medium text-foreground mb-1">Power Source / Drive</label><input id="powerSource" value={powerSource} onChange={(e) => setPowerSource(e.target.value)} maxLength={100} placeholder="e.g. 415V Three Phase" className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
              <div><label htmlFor="usageApplication" className="block text-sm font-medium text-foreground mb-1">Usage / Application</label><input id="usageApplication" value={usageApplication} onChange={(e) => setUsageApplication(e.target.value)} maxLength={250} placeholder="e.g. Overhead Factory Lifting" className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
            </div>
            <div>
              <label htmlFor="applications" className="block text-sm font-medium text-foreground mb-1">Applications (one per line)</label>
              <textarea id="applications" value={applicationsText} onChange={(e) => setApplicationsText(e.target.value)} rows={4} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="faqs" className="block text-sm font-medium text-foreground mb-1">FAQs (one per line: question | answer)</label>
              <textarea id="faqs" value={faqsText} onChange={(e) => setFaqsText(e.target.value)} rows={5} className="w-full px-3 py-2 border border-input bg-background text-foreground" placeholder="What capacity is available? | Enter verified capacity details here." />
            </div>
            <div>
              <label htmlFor="relatedProductIds" className="block text-sm font-medium text-foreground mb-1">Related products</label>
              <select id="relatedProductIds" multiple value={relatedProductIds} onChange={(e) => setRelatedProductIds(Array.from(e.target.selectedOptions, (option) => option.value))} className="w-full min-h-32 px-3 py-2 border border-input bg-background text-foreground">
                {availableProducts.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">Select compatible products. If none are selected, the page will show other products in this category.</p>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
            <div className="flex items-center gap-2">
              <input
                id="featured"
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <label htmlFor="featured" className="text-sm font-medium text-foreground select-none cursor-pointer">
                Feature this product on homepage
              </label>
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
          </div>

          <div className="flex gap-4 pt-4 border-t border-border">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create Product'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/admin/products')}
              className="px-5 py-2 border border-input hover:bg-accent transition-colors text-foreground"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      {/* Sticky Preview Sidebar */}
      <div className="hidden lg:block w-80 flex-shrink-0 sticky top-6">
        <ProductPreview
          name={name}
          images={images}
          capacity={capacity}
          shortDescription={shortIntro}
          featured={featured}
          status={status}
          categoryName={selectedCategoryName}
          modelNumber={modelNumber}
          priceDisplay={priceDisplay}
        />
      </div>
    </div>
  );
}

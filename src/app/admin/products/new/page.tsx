'use client';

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
  const [span, setSpan] = useState('');
  const [specificationsText, setSpecificationsText] = useState('');
  const [priceDisplay, setPriceDisplay] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [h1, setH1] = useState('');
  const [shortIntro, setShortIntro] = useState('');
  const [applicationsText, setApplicationsText] = useState('');
  const [faqsText, setFaqsText] = useState('');
  const [brand, setBrand] = useState('');
  const [manufacturerType, setManufacturerType] = useState<'manufactured' | 'supplied' | ''>('');
  const [availabilityStatus, setAvailabilityStatus] = useState<'made_to_order' | 'on_request' | 'in_stock' | 'out_of_stock'>('on_request');
  const [leadTimeDays, setLeadTimeDays] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('');
  const [minOrderQuantity, setMinOrderQuantity] = useState('');
  const [powerSource, setPowerSource] = useState('');
  const [usageApplication, setUsageApplication] = useState('');
  const [packagingType, setPackagingType] = useState('');
  const [originCountry, setOriginCountry] = useState('');
  const [supplyAbility, setSupplyAbility] = useState('');
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [images, setImages] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<(File | null)[]>([]);
  const [imageAltTexts, setImageAltTexts] = useState<string[]>([]);
  const [imageCaptions, setImageCaptions] = useState<string[]>([]);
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

      const body = {
        name,
        slug,
        categoryId,
        modelNumber: modelNumber || undefined,
        capacity: capacity || undefined,
        capacityUnit: capacityUnit || undefined,
        span: span || undefined,
        specifications: parseSpecLines(specificationsText),
        priceDisplay: priceDisplay || undefined,
        shortDescription: shortDescription || undefined,
        fullDescription: fullDescription || undefined,
        seoTitle: seoTitle || undefined,
        seoDescription: seoDescription || undefined,
        h1: h1 || undefined,
        shortIntro: shortIntro || undefined,
        applications: applicationsText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
        faqs: parseFaqLines(faqsText),
        brand: brand || undefined,
        manufacturerType: manufacturerType || undefined,
        availabilityStatus,
        leadTimeDays: leadTimeDays ? Number(leadTimeDays) : undefined,
        warrantyMonths: warrantyMonths ? Number(warrantyMonths) : undefined,
        minOrderQuantity: minOrderQuantity || undefined,
        powerSource: powerSource || undefined,
        usageApplication: usageApplication || undefined,
        packagingType: packagingType || undefined,
        originCountry: originCountry || undefined,
        supplyAbility: supplyAbility || undefined,
        relatedProductIds,
        featured,
        status,
        images: uploadedUrls.flatMap((url, index) => url ? [{
          url,
          altText: imageAltTexts[index] || `${name}${capacity ? ` ${capacity}` : ''} product image ${index + 1} - Bala Enterprise`,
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
    setImageTypes((prev) => [...prev, prev.length === 0 ? 'main' : 'detail']);
    setImageDimensions((prev) => [...prev, {}]);
  }

  function removeImageField(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImageAltTexts((prev) => prev.filter((_, i) => i !== index));
    setImageCaptions((prev) => prev.filter((_, i) => i !== index));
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
    setImages((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  }

  function handleFileReady(index: number, file: File | null) {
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
      if (data.shortDescription) setShortDescription(data.shortDescription);
      if (data.fullDescription) setFullDescription(data.fullDescription);
      if (data.capacity) setCapacity(data.capacity);
      if (data.modelNumber) setModelNumber(data.modelNumber);
      if (data.span) setSpan(data.span);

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
      if (data.shortDescription) setShortDescription(data.shortDescription);
      if (data.fullDescription) setFullDescription(data.fullDescription);
      if (data.seoTitle) setSeoTitle(data.seoTitle);
      if (data.seoDescription) setSeoDescription(data.seoDescription);
      if (data.h1) setH1(data.h1);
      if (data.shortIntro) setShortIntro(data.shortIntro);
      if (data.minOrderQuantity) setMinOrderQuantity(data.minOrderQuantity);
      if (data.powerSource) setPowerSource(data.powerSource);
      if (data.usageApplication) setUsageApplication(data.usageApplication);
      if (data.packagingType) setPackagingType(data.packagingType);
      if (data.originCountry) setOriginCountry(data.originCountry);
      if (data.supplyAbility) setSupplyAbility(data.supplyAbility);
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

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
              <label htmlFor="span" className="block text-sm font-medium text-foreground mb-1">
                Span
              </label>
              <input
                id="span"
                value={span}
                onChange={(e) => setSpan(e.target.value)}
                placeholder="e.g. 10m to 40m"
                className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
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
            <label htmlFor="shortDescription" className="block text-sm font-medium text-foreground mb-1">
              Short Description
            </label>
            <input
              id="shortDescription"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              maxLength={500}
              className="w-full px-3 py-2 border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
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
              <h2 className="font-semibold text-foreground">Product SEO and buyer details</h2>
              <p className="mt-1 text-xs text-muted-foreground">Use accurate product terms and verified specifications. Leave fields blank to use safe page defaults.</p>
            </div>
            <div>
              <label htmlFor="seoTitle" className="block text-sm font-medium text-foreground mb-1">SEO title ({seoTitle.length}/70)</label>
              <input id="seoTitle" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={70} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="seoDescription" className="block text-sm font-medium text-foreground mb-1">SEO description ({seoDescription.length}/170)</label>
              <textarea id="seoDescription" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} maxLength={170} rows={3} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="h1" className="block text-sm font-medium text-foreground mb-1">Page heading (H1)</label>
              <input id="h1" value={h1} onChange={(e) => setH1(e.target.value)} maxLength={180} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div>
              <label htmlFor="shortIntro" className="block text-sm font-medium text-foreground mb-1">Short introduction</label>
              <textarea id="shortIntro" value={shortIntro} onChange={(e) => setShortIntro(e.target.value)} maxLength={1000} rows={3} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="manufacturerType" className="block text-sm font-medium text-foreground mb-1">Business role</label>
                <select id="manufacturerType" value={manufacturerType} onChange={(e) => setManufacturerType(e.target.value as 'manufactured' | 'supplied' | '')} className="w-full px-3 py-2 border border-input bg-background text-foreground">
                  <option value="">Not specified</option><option value="manufactured">Manufactured by Bala Enterprise</option><option value="supplied">Supplied by Bala Enterprise</option>
                </select>
              </div>
              <div>
                <label htmlFor="brand" className="block text-sm font-medium text-foreground mb-1">Brand (only if verified)</label>
                <input id="brand" value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={100} className="w-full px-3 py-2 border border-input bg-background text-foreground" />
              </div>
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
              <div><label htmlFor="originCountry" className="block text-sm font-medium text-foreground mb-1">Country of Origin</label><input id="originCountry" value={originCountry} onChange={(e) => setOriginCountry(e.target.value)} maxLength={80} placeholder="e.g. India" className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <div><label htmlFor="usageApplication" className="block text-sm font-medium text-foreground mb-1">Usage / Application</label><input id="usageApplication" value={usageApplication} onChange={(e) => setUsageApplication(e.target.value)} maxLength={250} placeholder="e.g. Overhead Factory Lifting" className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
              <div><label htmlFor="packagingType" className="block text-sm font-medium text-foreground mb-1">Packaging Type</label><input id="packagingType" value={packagingType} onChange={(e) => setPackagingType(e.target.value)} maxLength={150} placeholder="e.g. Wooden Crate Packing" className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
              <div><label htmlFor="supplyAbility" className="block text-sm font-medium text-foreground mb-1">Supply Ability</label><input id="supplyAbility" value={supplyAbility} onChange={(e) => setSupplyAbility(e.target.value)} maxLength={120} placeholder="e.g. 10 Units Per Month" className="w-full px-3 py-2 border border-input bg-background text-foreground" /></div>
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
          shortDescription={shortDescription}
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

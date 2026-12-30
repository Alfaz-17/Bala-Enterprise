'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  MessageSquarePlus,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { trackLeadSubmission } from '@/lib/analytics';
import type { PublicCategoryNavItem } from '@/lib/site-config';

const AUTO_POPUP_STORAGE_KEY = 'bala_instant_enquiry_seen_v1';
const AUTO_POPUP_DELAY_MS = 5000;

interface QuickEnquiryContextValue {
  isOpen: boolean;
  openQuickEnquiry: () => void;
  closeQuickEnquiry: () => void;
}

const QuickEnquiryContext = createContext<QuickEnquiryContextValue | null>(null);

export function useOptionalQuickEnquiry(): QuickEnquiryContextValue | null {
  return useContext(QuickEnquiryContext);
}

interface OpenQuickEnquiryButtonProps {
  label?: string;
  className?: string;
  fallbackHref?: string;
}

/**
 * Reusable trigger button for Server Components (e.g., Homepage Hero CTA).
 */
export function OpenQuickEnquiryButton({
  label = 'Get Price Quote',
  className,
  fallbackHref = '/contact',
}: OpenQuickEnquiryButtonProps) {
  const quickEnquiry = useOptionalQuickEnquiry();
  const router = useRouter();

  const handleClick = () => {
    if (quickEnquiry) {
      quickEnquiry.openQuickEnquiry();
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={
        className ||
        'min-h-11 inline-flex items-center justify-center px-5 py-2.5 bg-[#D85A30] text-white text-xs font-sans font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors cursor-pointer'
      }
    >
      {label}
    </button>
  );
}

export function buildInstantEnquiryPayload(params: {
  name: string;
  phone: string;
  selectedCategories: string[];
  productNotes: string;
  pathname: string;
  honeypot?: string;
}) {
  const cleanName = params.name.trim();
  const cleanPhone = params.phone.trim();
  const cleanNotes = params.productNotes.trim();
  const cleanCategories = params.selectedCategories
    .map((c) => c.trim())
    .filter(Boolean);

  const categorySummary = cleanCategories.join(', ');
  const productNameSource =
    categorySummary || cleanNotes.split(/\r?\n/)[0]?.trim() || '';
  const productName = productNameSource ? productNameSource.slice(0, 200) : undefined;

  let message = '';
  if (cleanCategories.length > 0 && cleanNotes) {
    message = `Categories: ${categorySummary}\nRequirement: ${cleanNotes}`;
  } else if (cleanCategories.length > 0) {
    message = `Instant enquiry for: ${categorySummary}`;
  } else {
    message = cleanNotes;
  }

  return {
    name: cleanName,
    phone: cleanPhone,
    productName,
    message: message.slice(0, 3000),
    sourcePage: `instant-enquiry:${params.pathname || '/'}`.slice(0, 150),
    _hp: params.honeypot || undefined,
  };
}

function markPopupSeen() {
  try {
    window.localStorage.setItem(AUTO_POPUP_STORAGE_KEY, '1');
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
}

function hasSeenPopup(): boolean {
  try {
    return window.localStorage.getItem(AUTO_POPUP_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

interface QuickEnquiryProviderProps {
  initialCategories?: PublicCategoryNavItem[];
  children: ReactNode;
}

export default function QuickEnquiryProvider({
  initialCategories = [],
  children,
}: QuickEnquiryProviderProps) {
  const pathname = usePathname() || '/';
  const [isOpen, setIsOpen] = useState(false);
  const [categories, setCategories] = useState<PublicCategoryNavItem[]>(initialCategories);

  // 3-field instant enquiry state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [productNotes, setProductNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<{
    name: string;
    phone: string;
    summary: string;
  } | null>(null);

  useEffect(() => {
    if (initialCategories.length > 0) return;
    let cancelled = false;
    fetch('/api/categories')
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && Array.isArray(json.data)) {
          setCategories(json.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialCategories.length]);

  const openQuickEnquiry = useCallback(() => {
    markPopupSeen();
    setError('');
    setIsOpen(true);
  }, []);

  const closeQuickEnquiry = useCallback(() => {
    markPopupSeen();
    setIsOpen(false);
  }, []);

  // Auto-open once after a short delay for first-time visitors (skip on /contact)
  useEffect(() => {
    if (pathname === '/contact' || isOpen || hasSeenPopup()) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (hasSeenPopup()) return;
      if (document.querySelector('[role="dialog"]')) return;
      markPopupSeen();
      setIsOpen(true);
    }, AUTO_POPUP_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [pathname, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeQuickEnquiry();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeQuickEnquiry]);

  const toggleCategory = (catName: string) => {
    setSelectedCategories((prev) =>
      prev.includes(catName)
        ? prev.filter((item) => item !== catName)
        : [...prev, catName]
    );
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanNotes = productNotes.trim();

    if (!cleanName) {
      setError('Please enter your company name or person name.');
      return;
    }

    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (digitsOnly.length < 7) {
      setError('Please enter a valid contact number (at least 7 digits).');
      return;
    }

    if (selectedCategories.length === 0 && !cleanNotes) {
      setError('Please select at least one category or write your product requirement.');
      return;
    }

    const payload = buildInstantEnquiryPayload({
      name: cleanName,
      phone: cleanPhone,
      selectedCategories,
      productNotes: cleanNotes,
      pathname,
      honeypot,
    });

    setLoading(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Failed to submit enquiry. Please try again.');
      }

      markPopupSeen();
      toast.success('Enquiry received! Our team will contact you shortly.');
      trackLeadSubmission({
        sourcePage: payload.sourcePage,
        productName: payload.productName,
      });

      const summaryParts = [
        selectedCategories.length > 0 ? selectedCategories.join(', ') : '',
        cleanNotes,
      ].filter(Boolean);

      setSubmitted({
        name: cleanName,
        phone: cleanPhone,
        summary: summaryParts.join(' — '),
      });
      setName('');
      setPhone('');
      setSelectedCategories([]);
      setProductNotes('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <QuickEnquiryContext.Provider
      value={{ isOpen, openQuickEnquiry, closeQuickEnquiry }}
    >
      {children}

      {/* Floating Instant Enquiry Trigger Button across all public pages */}
      {!isOpen && (
        <button
          type="button"
          onClick={openQuickEnquiry}
          aria-label="Open Instant Enquiry Form"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 min-h-12 px-4 sm:px-5 py-3 rounded-full bg-[#D85A30] hover:bg-[#b84724] text-white border border-white/25 shadow-[0_8px_24px_rgba(216,90,48,0.4)] hover:scale-[1.03] transition-all inline-flex items-center gap-2 text-xs font-sans font-bold uppercase tracking-wider cursor-pointer"
        >
          <MessageSquarePlus className="h-4 w-4 shrink-0" />
          <span>Instant Enquiry</span>
        </button>
      )}

      {/* 3-Field Instant Enquiry Popup Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="instant-enquiry-heading"
          className="fixed inset-0 z-[200] overflow-y-auto p-3 sm:p-6 flex items-center justify-center bg-black/75 backdrop-blur-xs"
          onClick={closeQuickEnquiry}
        >
          <div
            className="bg-white border border-black/15 w-full max-w-lg relative shadow-2xl my-auto max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Brand Top Accent Ribbon */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#D85A30] via-[#FFB800] to-[#D85A30]" />

            <div className="bg-[#131312] text-white px-5 py-4 sm:px-6 sm:py-5 flex justify-between items-start gap-4">
              <div>
                <span className="label-tech !text-[#D85A30] mb-1 block">
                  Quick Requirement
                </span>
                <h2
                  id="instant-enquiry-heading"
                  className="font-heading text-lg sm:text-xl font-black uppercase tracking-wide text-white"
                >
                  Instant Enquiry
                </h2>
                <p className="text-xs text-white/75 mt-1 leading-relaxed">
                  Just 3 quick details — select a category or write what you need.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close instant enquiry"
                onClick={closeQuickEnquiry}
                className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {submitted ? (
              <div className="p-6 sm:p-8 text-center space-y-5 font-sans text-[#131312]">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 text-green-700">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-heading text-lg sm:text-xl font-black uppercase text-[#131312]">
                    Enquiry Received!
                  </h3>
                  <p className="text-sm text-[#131312]/75 leading-relaxed max-w-md mx-auto">
                    Thank you, <strong>{submitted.name}</strong>. Our team will call you on{' '}
                    <strong>{submitted.phone}</strong> shortly with pricing and availability.
                  </p>
                </div>

                {submitted.summary && (
                  <div className="bg-[#FAF9F6] border border-black/10 px-4 py-3 text-xs sm:text-sm text-[#131312] max-w-md mx-auto">
                    <strong>Requirement:</strong> {submitted.summary}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={closeQuickEnquiry}
                    className="min-h-12 px-6 py-3 bg-[#131312] hover:bg-[#2A2A28] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    Done &amp; Close
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitted(null)}
                    className="min-h-12 px-5 py-3 border border-black/20 hover:border-[#D85A30] text-[#131312] hover:text-[#D85A30] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Send Another
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="p-5 sm:p-6 space-y-4 font-sans text-left text-[#131312]"
              >
                <input
                  type="text"
                  name="_hp"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="sr-only"
                />

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-300 text-red-800 text-xs sm:text-sm font-medium"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Field 1: Company Name or Person Name */}
                <div>
                  <label
                    htmlFor="instant-enquiry-name"
                    className="block text-xs font-bold uppercase tracking-wider text-[#131312]/85 mb-1.5"
                  >
                    1. Company Name or Person Name *
                  </label>
                  <input
                    id="instant-enquiry-name"
                    name="name"
                    type="text"
                    required
                    maxLength={150}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Shree Steel / Rajesh Patel"
                    className="w-full min-h-12 px-3.5 py-2.5 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] transition-colors rounded-none"
                  />
                </div>

                {/* Field 2: Contact Number */}
                <div>
                  <label
                    htmlFor="instant-enquiry-phone"
                    className="block text-xs font-bold uppercase tracking-wider text-[#131312]/85 mb-1.5"
                  >
                    2. Contact Number *
                  </label>
                  <input
                    id="instant-enquiry-phone"
                    name="phone"
                    type="tel"
                    required
                    maxLength={25}
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full min-h-12 px-3.5 py-2.5 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] transition-colors rounded-none"
                  />
                </div>

                {/* Field 3: Product Info (All Categories Buttons OR Text Input) */}
                <div className="space-y-2.5">
                  <div>
                    <label
                      htmlFor="instant-enquiry-product-info"
                      className="block text-xs font-bold uppercase tracking-wider text-[#131312]/85"
                    >
                      3. Product Info *
                    </label>
                    <p className="text-[11px] text-[#131312]/65 mt-0.5">
                      Tap category buttons below, or write what you need:
                    </p>
                  </div>

                  {categories.length > 0 && (
                    <div
                      role="group"
                      aria-label="Select product categories"
                      className="flex flex-wrap gap-1.5 sm:gap-2 max-h-36 sm:max-h-44 overflow-y-auto p-2.5 bg-[#FAF9F6] border border-black/10"
                    >
                      {categories.map((cat) => {
                        const isSelected = selectedCategories.includes(cat.name);
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => toggleCategory(cat.name)}
                            className={`min-h-9 px-3 py-1.5 text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                              isSelected
                                ? 'bg-[#D85A30] text-white border-[#D85A30] shadow-xs'
                                : 'bg-white text-[#131312] border-black/15 hover:border-[#D85A30] hover:text-[#D85A30]'
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                            <span>{cat.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <textarea
                    id="instant-enquiry-product-info"
                    name="productInfo"
                    rows={2}
                    maxLength={2500}
                    value={productNotes}
                    onChange={(e) => setProductNotes(e.target.value)}
                    placeholder="Write product name, capacity (e.g. 2 Ton), or requirement..."
                    className="w-full px-3.5 py-2.5 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] transition-colors resize-y rounded-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-12 px-6 py-3.5 bg-[#D85A30] text-white text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors disabled:opacity-50 shadow-sm rounded-none inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>{loading ? 'Sending...' : 'Get Instant Quote'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </QuickEnquiryContext.Provider>
  );
}

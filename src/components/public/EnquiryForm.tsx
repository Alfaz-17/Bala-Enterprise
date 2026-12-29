'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Minus,
  Plus,
  Send,
  AlertCircle,
  MessageSquare,
  RotateCcw,
  PackageCheck,
} from 'lucide-react';
import { trackLeadSubmission, trackWhatsAppClick } from '@/lib/analytics';
import { DEFAULT_SITE_INFO } from '@/lib/site-config';

export interface EnquiryEquipmentOption {
  _id?: string;
  name: string;
  slug?: string;
  capacityLabel?: string;
  categoryName?: string;
}

export interface EnquiryCategoryOption {
  _id?: string;
  name: string;
  slug: string;
}

interface EnquiryFormProps {
  sourcePage: string;
  productId?: string;
  productName?: string;
  initialEquipment?: string;
  equipmentOptions?: EnquiryEquipmentOption[];
  categoryOptions?: EnquiryCategoryOption[];
  defaultMessage?: string;
  whatsappNumber?: string;
  submitLabel?: string;
  title?: string;
  subtitle?: string;
  variant?: 'card' | 'modal';
  onSuccess?: () => void;
  onClose?: () => void;
}

const QUICK_CHIPS = [
  'Need Price Quote',
  'Check Ready Stock',
  'Need Technical Specs',
  'Custom Lift / Span',
];

export default function EnquiryForm({
  sourcePage,
  productId,
  productName,
  initialEquipment = '',
  equipmentOptions = [],
  categoryOptions = [],
  defaultMessage = '',
  whatsappNumber = DEFAULT_SITE_INFO.whatsapp,
  submitLabel = 'Request Free Quote',
  title,
  subtitle,
  variant = 'card',
  onSuccess,
  onClose,
}: EnquiryFormProps) {
  const isFixedProduct = Boolean(productName);
  const hasCatalogSelector =
    !isFixedProduct && (equipmentOptions.length > 0 || categoryOptions.length > 0);

  const [selectedEquipmentValue, setSelectedEquipmentValue] = useState<string>(() => {
    if (productName) return productName;
    if (initialEquipment) return initialEquipment;
    return '';
  });
  const [customEquipment, setCustomEquipment] = useState<string>('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState(defaultMessage);
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittedSummary, setSubmittedSummary] = useState<{
    name: string;
    phone: string;
    equipment?: string;
    quantity: number;
  } | null>(null);

  const resolvedSelectedProduct = equipmentOptions.find(
    (item) => item._id === selectedEquipmentValue || item.name === selectedEquipmentValue
  );

  const resolvedEquipmentName = isFixedProduct
    ? productName!.trim()
    : selectedEquipmentValue === '__custom__'
      ? customEquipment.trim()
      : resolvedSelectedProduct?.name || selectedEquipmentValue.trim();

  const resolvedProductId = isFixedProduct
    ? productId
    : resolvedSelectedProduct?._id || undefined;

  const handleQuickChipClick = (chip: string) => {
    setMessage((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}\n• ${chip}`;
    });
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const cleanCity = city.trim();
    const cleanQty = Math.max(1, Number(quantity) || 1);
    const cleanMessage = message.trim();

    if (!cleanName) {
      setError('Please enter your name or company name.');
      return;
    }

    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (digitsOnly.length < 7) {
      setError('Please enter a valid 10-digit phone or WhatsApp number.');
      return;
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address or leave email blank.');
      return;
    }

    const fallbackMessage = resolvedEquipmentName
      ? `Price quote request for ${cleanQty}x ${resolvedEquipmentName}${cleanCity ? ` (Delivery: ${cleanCity})` : ''}.`
      : '';
    const finalMessage = cleanMessage || fallbackMessage;

    if (!finalMessage) {
      setError('Please select equipment or describe what you need.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail || undefined,
          city: cleanCity || undefined,
          productId: resolvedProductId,
          productName: resolvedEquipmentName || undefined,
          quantity: cleanQty,
          message:
            cleanQty > 1 && !finalMessage.includes(`Qty:`)
              ? `${finalMessage} (Qty: ${cleanQty})`
              : finalMessage,
          sourcePage,
          _hp: honeypot || undefined,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Failed to submit enquiry. Please try again.');
      }

      toast.success('Quote request received! Our team will contact you shortly.');
      trackLeadSubmission({
        sourcePage,
        productId: resolvedProductId,
        productName: resolvedEquipmentName || undefined,
      });

      setSubmittedSummary({
        name: cleanName,
        phone: cleanPhone,
        equipment: resolvedEquipmentName || undefined,
        quantity: cleanQty,
      });
      setName('');
      setPhone('');
      setEmail('');
      setCity('');
      setQuantity(1);
      setMessage(defaultMessage);
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  if (submittedSummary) {
    const whatsappFollowupUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      `Hello Bala Enterprise, I just submitted a quote request on your website.\nName: ${submittedSummary.name}${
        submittedSummary.equipment
          ? `\nEquipment: ${submittedSummary.quantity}x ${submittedSummary.equipment}`
          : ''
      }\nPhone: ${submittedSummary.phone}`
    )}`;

    return (
      <div className="bg-white border border-black/10 p-6 sm:p-8 text-center space-y-5 font-sans">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 text-green-700">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <div className="space-y-1.5">
          <h3 className="font-heading text-lg sm:text-xl font-black text-[#131312] uppercase">
            Quote Request Received!
          </h3>
          <p className="text-sm text-[#131312]/75 leading-relaxed max-w-md mx-auto">
            Thank you, <strong>{submittedSummary.name}</strong>. Our Bhavnagar team will call or message you on{' '}
            <strong>{submittedSummary.phone}</strong> within 24 hours with price &amp; specifications.
          </p>
        </div>

        {submittedSummary.equipment && (
          <div className="bg-[#FAF9F6] border border-black/10 px-4 py-3 text-xs sm:text-sm text-[#131312] max-w-md mx-auto flex items-center justify-center gap-2">
            <PackageCheck className="h-4 w-4 text-[#D85A30] shrink-0" />
            <span>
              <strong>{submittedSummary.quantity} ×</strong> {submittedSummary.equipment}
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          <a
            href={whatsappFollowupUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackWhatsAppClick({
                sourcePage: `${sourcePage}:confirmation`,
                productName: submittedSummary.equipment,
              })
            }
            className="min-h-12 px-5 py-3 bg-green-700 hover:bg-green-800 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            Follow Up on WhatsApp
          </a>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 px-5 py-3 bg-[#131312] hover:bg-[#2A2A28] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center transition-colors"
            >
              Done &amp; Close
            </button>
          ) : (
            <Link
              href="/products"
              className="min-h-12 px-5 py-3 border border-black/20 hover:border-[#D85A30] text-[#131312] hover:text-[#D85A30] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center transition-colors"
            >
              Browse Products
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSubmittedSummary(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#131312]/65 hover:text-[#D85A30] transition-colors pt-1"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Send another request
        </button>
      </div>
    );
  }

  return (
    <div
      className={
        variant === 'card'
          ? 'bg-white border border-black/10 shadow-md overflow-hidden'
          : 'bg-white overflow-hidden'
      }
    >
      {(title || subtitle) && (
        <div className="bg-[#131312] text-white px-5 py-4 sm:px-7 sm:py-5 border-b border-white/10">
          {title && (
            <h2 className="font-heading text-base sm:text-xl font-black uppercase tracking-wide text-white">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-xs sm:text-sm text-white/75 mt-1 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="p-5 sm:p-7 space-y-4 font-sans text-left text-[#131312]"
      >
        {/* Honeypot anti-spam trap (hidden from real users) */}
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

        {/* Fixed Product Auto-filled Box (Product Page & Modal) */}
        {isFixedProduct && (
          <div>
            <label
              htmlFor={`${sourcePage}-equipment`}
              className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80 mb-1.5"
            >
              Equipment Selected (Auto-filled)
            </label>
            <input
              id={`${sourcePage}-equipment`}
              type="text"
              readOnly
              value={productName}
              className="w-full min-h-11 px-3.5 py-2.5 bg-[#FAF9F6] border border-black/15 text-[#131312] font-semibold text-sm sm:text-base rounded-none cursor-default"
            />
          </div>
        )}

        {/* Selectable Equipment Dropdown (Request Quotation / Contact Page) */}
        {hasCatalogSelector && (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="enquiry-equipment-select"
                className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80 mb-1.5"
              >
                Which Equipment Do You Need?
              </label>
              <select
                id="enquiry-equipment-select"
                value={selectedEquipmentValue}
                onChange={(e) => setSelectedEquipmentValue(e.target.value)}
                className="w-full min-h-12 px-3.5 py-2.5 bg-[#FAF9F6] border border-black/20 text-[#131312] text-base font-medium focus:outline-none focus:border-[#D85A30] rounded-none"
              >
                <option value="">-- Choose a category or product (Optional) --</option>
                {categoryOptions.length > 0 && (
                  <optgroup label="Equipment Categories">
                    {categoryOptions.map((cat) => (
                      <option key={`cat-${cat.slug}`} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {equipmentOptions.length > 0 && (
                  <optgroup label="Specific Models">
                    {equipmentOptions.map((prod) => (
                      <option key={prod._id || prod.name} value={prod._id || prod.name}>
                        {prod.name}
                        {prod.capacityLabel ? ` (${prod.capacityLabel})` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
                <option value="__custom__">Other / Custom Equipment</option>
              </select>
            </div>

            {selectedEquipmentValue === '__custom__' && (
              <div>
                <label
                  htmlFor="enquiry-custom-equipment"
                  className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80 mb-1.5"
                >
                  Equipment Name / Type
                </label>
                <input
                  id="enquiry-custom-equipment"
                  type="text"
                  value={customEquipment}
                  onChange={(e) => setCustomEquipment(e.target.value)}
                  placeholder="e.g. 5 Ton Double Girder EOT Crane"
                  className="w-full min-h-12 px-3.5 py-2.5 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] rounded-none"
                />
              </div>
            )}
          </div>
        )}

        {/* Row 1: Name / Company + Quantity Stepper */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-8">
            <label
              htmlFor={`${sourcePage}-name`}
              className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80 mb-1.5"
            >
              Your Name / Company Name *
            </label>
            <input
              id={`${sourcePage}-name`}
              name="name"
              required
              autoComplete="name"
              suppressHydrationWarning
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rajesh Patel / Shree Steel"
              className="w-full min-h-12 px-3.5 py-2.5 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] transition-colors rounded-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor={`${sourcePage}-qty`}
              className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80 mb-1.5"
            >
              Quantity
            </label>
            <div className="min-h-12 flex items-center justify-between border border-black/20 bg-white px-2">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-9 h-9 flex items-center justify-center text-[#131312] hover:bg-[#FAF9F6] disabled:opacity-35 transition-colors"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id={`${sourcePage}-qty`}
                name="quantity"
                type="number"
                min={1}
                max={9999}
                aria-label="Quantity"
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(1, parseInt(e.target.value || '1', 10) || 1))
                }
                className="w-14 text-center font-bold text-base text-[#131312] bg-transparent border-none focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(9999, q + 1))}
                className="w-9 h-9 flex items-center justify-center text-[#131312] hover:bg-[#FAF9F6] transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Phone / WhatsApp + Optional Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${sourcePage}-phone`}
              className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80 mb-1.5"
            >
              Phone / WhatsApp Number *
            </label>
            <input
              id={`${sourcePage}-phone`}
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              suppressHydrationWarning
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="w-full min-h-12 px-3.5 py-2.5 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] transition-colors rounded-none"
            />
          </div>

          <div>
            <label
              htmlFor={`${sourcePage}-email`}
              className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80 mb-1.5"
            >
              Email Address <span className="font-normal text-[#131312]/50">(Optional)</span>
            </label>
            <input
              id={`${sourcePage}-email`}
              name="email"
              type="email"
              autoComplete="email"
              suppressHydrationWarning
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full min-h-12 px-3.5 py-2.5 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] transition-colors rounded-none"
            />
          </div>
        </div>

        {/* Optional Delivery City on Contact / Quotation Page */}
        {!isFixedProduct && (
          <div>
            <label
              htmlFor={`${sourcePage}-city`}
              className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80 mb-1.5"
            >
              Delivery City / State <span className="font-normal text-[#131312]/50">(Optional)</span>
            </label>
            <input
              id={`${sourcePage}-city`}
              name="city"
              type="text"
              suppressHydrationWarning
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Ahmedabad, Gujarat or Pune, Maharashtra"
              className="w-full min-h-12 px-3.5 py-2.5 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] transition-colors rounded-none"
            />
          </div>
        )}

        {/* Requirement Message + Easy Quick Chips */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor={`${sourcePage}-message`}
              className="block text-xs font-bold uppercase tracking-wider text-[#131312]/80"
            >
              Your Requirement {resolvedEquipmentName ? '(Optional)' : '*'}
            </label>
            <span className="text-[11px] text-[#131312]/55">Tap to add quickly:</span>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-2">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleQuickChipClick(chip)}
                className="px-2.5 py-1 text-[11px] font-semibold bg-[#FAF9F6] border border-black/15 text-[#131312]/80 hover:border-[#D85A30] hover:text-[#D85A30] transition-colors"
              >
                + {chip}
              </button>
            ))}
          </div>

          <textarea
            id={`${sourcePage}-message`}
            name="message"
            required={!resolvedEquipmentName}
            suppressHydrationWarning
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write load capacity (e.g. 2 Ton), lift height, or any question..."
            className="w-full px-3.5 py-3 bg-white border border-black/20 text-[#131312] placeholder:text-black/40 text-base focus:outline-none focus:border-[#D85A30] transition-colors resize-y rounded-none"
          />
        </div>

        <div className="pt-1 space-y-2">
          <button
            type="submit"
            disabled={loading}
            suppressHydrationWarning
            className="w-full min-h-12 px-6 py-3.5 bg-[#D85A30] text-white text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors disabled:opacity-50 shadow-sm rounded-none inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>{loading ? 'Sending Request...' : submitLabel}</span>
          </button>
          <p className="text-[11px] text-center text-[#131312]/60">
            By submitting, you agree to our{' '}
            <Link href="/privacy-policy" className="underline hover:text-[#D85A30]">
              Privacy Policy
            </Link>
            . 100% GST invoice available · Direct response from our Bhavnagar factory.
          </p>
        </div>
      </form>
    </div>
  );
}

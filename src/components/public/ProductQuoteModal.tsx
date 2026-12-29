'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import EnquiryForm from './EnquiryForm';

interface ProductQuoteModalProps {
  productName: string;
  productId: string;
  slug: string;
  whatsappNumber?: string;
  buttonLabel?: string;
  buttonClassName?: string;
}

export default function ProductQuoteModal({
  productName,
  productId,
  slug,
  whatsappNumber,
  buttonLabel = 'Request Price Quote',
  buttonClassName,
}: ProductQuoteModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          buttonClassName ||
          'w-full sm:w-auto min-h-12 px-6 py-3 bg-[#D85A30] text-white text-xs font-sans font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors rounded-none shadow-md cursor-pointer'
        }
      >
        {buttonLabel}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-modal-heading"
          className="fixed inset-0 z-[200] overflow-y-auto p-3 sm:p-6 flex items-center justify-center bg-black/75 backdrop-blur-xs"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="bg-white border border-black/15 w-full max-w-lg relative shadow-2xl my-auto max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Glowing Accent Bar */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#D85A30] via-[#FFB800] to-[#D85A30]" />

            <div className="bg-[#131312] text-white px-5 py-4 sm:px-6 sm:py-5 flex justify-between items-start gap-4">
              <div>
                <span className="label-tech !text-[#D85A30] mb-1 block">
                  Quick Quotation
                </span>
                <h2
                  id="quote-modal-heading"
                  className="font-heading text-lg sm:text-xl font-black uppercase tracking-wide text-white"
                >
                  Request Price Quote
                </h2>
                <p className="text-xs text-white/75 mt-1 font-medium">
                  Product: <span className="text-[#D85A30] font-bold">{productName}</span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Close quote modal"
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <EnquiryForm
              variant="modal"
              productId={productId}
              productName={productName}
              sourcePage={`product-detail:${slug}`}
              whatsappNumber={whatsappNumber}
              defaultMessage={`Please share price quotation and specifications for ${productName}.`}
              onClose={() => setIsOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}

import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Not Found | Bala Enterprise',
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-[#F7EBDD] text-[#131312] flex items-center justify-center px-6 py-20">
      <div className="max-w-lg w-full bg-white border border-black/10 p-8 sm:p-10 text-center space-y-5 shadow-sm">
        <span className="label-tech text-[#D85A30] block">Error 404</span>
        <h1 className="heading-section text-[#131312] font-black uppercase">
          Page Not Found
        </h1>
        <p className="body-text text-[#131312]/75 text-sm leading-relaxed">
          The product, category, or page you requested could not be found. Browse our equipment catalog or request a quote directly from our sales desk.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/products"
            className="px-6 py-3 bg-[#D85A30] text-white text-xs font-sans font-bold uppercase tracking-wider hover:bg-[#c24a24] transition-colors"
          >
            Browse Products
          </Link>
          <Link
            href="/contact"
            className="px-6 py-3 border border-black/20 text-[#131312] text-xs font-sans font-bold uppercase tracking-wider hover:border-[#D85A30] hover:text-[#D85A30] transition-colors"
          >
            Contact Sales Desk
          </Link>
        </div>
      </div>
    </div>
  );
}

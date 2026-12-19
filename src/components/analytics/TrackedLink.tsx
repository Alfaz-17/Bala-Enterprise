'use client';

import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { trackPhoneClick, trackWhatsAppClick } from '@/lib/analytics';

interface TrackedLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  trackingType: 'phone' | 'whatsapp';
  trackingSource: string;
  trackingPhone?: string;
  trackingProductName?: string;
  children: ReactNode;
}

export default function TrackedLink({
  trackingType,
  trackingSource,
  trackingPhone,
  trackingProductName,
  onClick,
  children,
  ...props
}: TrackedLinkProps) {
  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (trackingType === 'phone') {
      trackPhoneClick({
        phone: trackingPhone || props.href || '',
        sourcePage: trackingSource,
      });
    } else {
      trackWhatsAppClick({
        sourcePage: trackingSource,
        productName: trackingProductName,
      });
    }
    if (onClick) {
      onClick(e);
    }
  }

  return (
    <a {...props} onClick={handleClick}>
      {children}
    </a>
  );
}

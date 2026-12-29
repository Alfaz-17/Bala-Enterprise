'use client';

import type { AnchorHTMLAttributes, ReactNode } from 'react';
import {
  trackEmailClick,
  trackFileDownload,
  trackPhoneClick,
  trackWhatsAppClick,
} from '@/lib/analytics';

interface TrackedLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  trackingType: 'phone' | 'whatsapp' | 'email' | 'download';
  trackingSource: string;
  trackingPhone?: string;
  trackingEmail?: string;
  trackingFileName?: string;
  trackingProductName?: string;
  children: ReactNode;
}

export default function TrackedLink({
  trackingType,
  trackingSource,
  trackingPhone,
  trackingEmail,
  trackingFileName,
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
    } else if (trackingType === 'whatsapp') {
      trackWhatsAppClick({
        sourcePage: trackingSource,
        productName: trackingProductName,
      });
    } else if (trackingType === 'email') {
      trackEmailClick({
        email: trackingEmail || (props.href || '').replace(/^mailto:/i, ''),
        sourcePage: trackingSource,
      });
    } else if (trackingType === 'download') {
      trackFileDownload({
        fileName: trackingFileName || props.href || 'document',
        sourcePage: trackingSource,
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

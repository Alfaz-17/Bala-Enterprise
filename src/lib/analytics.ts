declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined>
): void {
  if (typeof window === 'undefined') return;

  const cleanParams: Record<string, string | number | boolean> = {};
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        cleanParams[key] = value;
      }
    }
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, cleanParams);
  }
}

export function trackLeadSubmission(params: {
  sourcePage: string;
  productId?: string;
  productName?: string;
}): void {
  trackEvent('generate_lead', {
    event_category: 'rfq',
    source_page: params.sourcePage,
    product_id: params.productId,
    item_name: params.productName,
  });
}

export function trackPhoneClick(params: {
  phone: string;
  sourcePage: string;
}): void {
  trackEvent('phone_click', {
    event_category: 'contact',
    method: 'phone',
    phone_number: params.phone,
    source_page: params.sourcePage,
  });
}

export function trackWhatsAppClick(params: {
  sourcePage: string;
  productName?: string;
}): void {
  trackEvent('whatsapp_click', {
    event_category: 'contact',
    method: 'whatsapp',
    source_page: params.sourcePage,
    item_name: params.productName,
  });
}

export function trackEmailClick(params: {
  email: string;
  sourcePage: string;
}): void {
  trackEvent('email_click', {
    event_category: 'contact',
    method: 'email',
    email_address: params.email,
    source_page: params.sourcePage,
  });
}

export function trackFileDownload(params: {
  fileName: string;
  sourcePage: string;
}): void {
  trackEvent('file_download', {
    event_category: 'engagement',
    file_name: params.fileName,
    source_page: params.sourcePage,
  });
}

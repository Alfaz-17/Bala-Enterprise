import {
  buildPublicSiteInfo,
  isValidGa4Id,
  sanitizeProfileUrl,
  toAbsoluteUrl,
  SITE_URL,
} from '@/lib/site-config';
import {
  trackEvent,
  trackLeadSubmission,
  trackPhoneClick,
  trackWhatsAppClick,
} from '@/lib/analytics';
import robots from '@/app/robots';

describe('Phase 1 SEO & Tracking Utilities', () => {
  it('filters out placeholder social root URLs and preserves real profile URLs', () => {
    expect(sanitizeProfileUrl('https://www.instagram.com/')).toBe('');
    expect(sanitizeProfileUrl('https://youtube.com')).toBe('');
    expect(sanitizeProfileUrl('https://www.linkedin.com/')).toBe('');
    expect(sanitizeProfileUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeProfileUrl('https://www.instagram.com/balaenterprise')).toBe(
      'https://www.instagram.com/balaenterprise'
    );
    expect(sanitizeProfileUrl('https://www.youtube.com/@balaenterprise')).toBe(
      'https://www.youtube.com/@balaenterprise'
    );
  });

  it('builds consistent public site info without tracking params or placeholder socials', () => {
    const info = buildPublicSiteInfo({});
    expect(info.email).toBe('info@balaenterprise.in');
    expect(info.indiamartUrl).not.toContain('srsltid=');
    expect(info.instagramUrl).toBe('');
    expect(info.youtubeUrl).toBe('');
    expect(info.linkedinUrl).toBe('');

    const custom = buildPublicSiteInfo({
      phone_number: '+91 98765 43210',
      email: 'sales@balaenterprise.in',
      youtube_url: 'https://www.youtube.com/@balaenterprise',
    });
    expect(custom.phone).toBe('+919876543210');
    expect(custom.whatsapp).toBe('919876543210');
    expect(custom.email).toBe('sales@balaenterprise.in');
    expect(custom.youtubeUrl).toBe('https://www.youtube.com/@balaenterprise');
  });

  it('validates GA4 Measurement IDs strictly', () => {
    expect(isValidGa4Id('G-ABC123456')).toBe(true);
    expect(isValidGa4Id('g-xyz999')).toBe(true);
    expect(isValidGa4Id('')).toBe(false);
    expect(isValidGa4Id("G-123'; alert(1)//")).toBe(false);
    expect(isValidGa4Id('UA-12345-1')).toBe(false);
  });

  it('normalizes relative and absolute URLs safely for sitemaps', () => {
    expect(toAbsoluteUrl('/logo.png')).toBe(`${SITE_URL}/logo.png`);
    expect(toAbsoluteUrl('https://res.cloudinary.com/demo/img.webp')).toBe(
      'https://res.cloudinary.com/demo/img.webp'
    );
    expect(toAbsoluteUrl('')).toBeNull();
  });

  it('generates expected Next.js App Router robots config', () => {
    const result = robots();
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(result.host).toBe(SITE_URL);
    expect(result.rules).toEqual({
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/', '/temp-gallery'],
    });
  });

  it('sends GA4 events safely when window.gtag is defined and no-ops otherwise', () => {
    // SSR / no window.gtag defined
    expect(() =>
      trackLeadSubmission({ sourcePage: 'contactpage' })
    ).not.toThrow();

    const mockGtag = jest.fn();
    (global as any).window = { gtag: mockGtag };

    trackEvent('custom_test', { foo: 'bar', empty: '' });
    expect(mockGtag).toHaveBeenCalledWith('event', 'custom_test', { foo: 'bar' });

    trackLeadSubmission({
      sourcePage: 'product-detail:hoist',
      productId: '123',
      productName: '1 Ton Hoist',
    });
    expect(mockGtag).toHaveBeenCalledWith('event', 'generate_lead', {
      event_category: 'rfq',
      source_page: 'product-detail:hoist',
      product_id: '123',
      item_name: '1 Ton Hoist',
    });

    trackPhoneClick({ phone: '+917315122944', sourcePage: 'footer' });
    expect(mockGtag).toHaveBeenCalledWith('event', 'click_call', {
      event_category: 'contact',
      method: 'phone',
      phone_number: '+917315122944',
      source_page: 'footer',
    });

    trackWhatsAppClick({ sourcePage: 'sticky-mobile-cta' });
    expect(mockGtag).toHaveBeenCalledWith('event', 'click_whatsapp', {
      event_category: 'contact',
      method: 'whatsapp',
      source_page: 'sticky-mobile-cta',
    });

    delete (global as any).window;
  });

  it('generates sitemap entries including core pages and excluding spaces/icons', async () => {
    jest.resetModules();
    jest.doMock('@/lib/mongoose', () => ({
      connectToDatabase: jest.fn().mockResolvedValue(undefined),
    }));
    jest.doMock('@/models/Product', () => ({
      Product: {
        find: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue([
              { _id: 'p1', slug: 'wire-rope-hoist-2t', updatedAt: new Date('2026-12-01') },
              { _id: 'p2', slug: 'invalid slug with spaces', updatedAt: new Date('2026-12-01') },
            ]),
          }),
        }),
      },
    }));
    jest.doMock('@/models/ProductImage', () => ({
      ProductImage: {
        find: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              lean: jest.fn().mockResolvedValue([
                { product: 'p1', url: '/Images_Factory/inside_factory.webp' },
              ]),
            }),
          }),
        }),
      },
    }));
    jest.doMock('@/models/BlogPost', () => ({
      BlogPost: {
        find: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue([
              {
                slug: 'crane-safety-guide',
                featuredImage: '/Images_Factory/factory_hangar_refined.webp',
                publishedAt: new Date('2026-12-01'),
              },
            ]),
          }),
        }),
      },
    }));
    jest.doMock('@/models/Project', () => ({
      Project: {
        find: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue([
              { slug: 'bhavnagar-crane-install', updatedAt: new Date('2026-12-01') },
            ]),
          }),
        }),
      },
    }));

    const sitemapModule = await import('@/app/sitemap');
    const entries = await sitemapModule.default();
    const urls = entries.map((e) => e.url);

    expect(urls).toContain(SITE_URL);
    expect(urls).toContain(`${SITE_URL}/products`);
    expect(urls).toContain(`${SITE_URL}/about`);
    expect(urls).toContain(`${SITE_URL}/contact`);
    expect(urls).toContain(`${SITE_URL}/shipping`);
    expect(urls).toContain(`${SITE_URL}/warranty`);
    expect(urls).toContain(`${SITE_URL}/privacy-policy`);
    expect(urls).toContain(`${SITE_URL}/terms`);
    expect(urls).toContain(`${SITE_URL}/products/wire-rope-hoist-2t`);
    expect(urls).toContain(`${SITE_URL}/blog/crane-safety-guide`);
    expect(urls).toContain(`${SITE_URL}/projects/bhavnagar-crane-install`);
    expect(urls.some((u) => u.includes('icon.png'))).toBe(false);
    expect(urls.some((u) => u.includes(' '))).toBe(false);
    expect(urls.some((u) => u.includes('?category='))).toBe(false);
  });
});

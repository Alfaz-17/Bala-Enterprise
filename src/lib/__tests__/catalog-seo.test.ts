import {
  CATEGORY_SEO_PROFILES,
  buildProductSeoEnrichment,
  extractYouTubeEmbedUrl,
  getCategorySeoProfile,
} from '../catalog-seo';
import { buildPageSeoTitle, buildSafeCategorySeoDescription, buildSafeProductSeoDescription } from '../seo';
import { CORE_CATEGORIES } from '../tradeindia-utils';

describe('catalog-seo helpers', () => {
  describe('getCategorySeoProfile', () => {
    it('provides complete SEO profiles under Google title/description limits for all 10 core categories', () => {
      for (const cat of CORE_CATEGORIES) {
        const profile = getCategorySeoProfile(cat);
        const fullTitle = `${buildPageSeoTitle(profile.seoTitle)} | Bala Enterprise`;
        const metaDesc = buildSafeCategorySeoDescription(profile.h1, profile.seoDescription);

        expect(CATEGORY_SEO_PROFILES[cat.slug]).toBeDefined();
        expect(fullTitle.length).toBeLessThanOrEqual(60);
        expect(metaDesc.length).toBeGreaterThanOrEqual(120);
        expect(metaDesc.length).toBeLessThanOrEqual(160);
        expect(profile.h1.length).toBeGreaterThan(8);
        expect(profile.buyingGuide.length).toBeGreaterThanOrEqual(3);
        expect(profile.applications.length).toBeGreaterThanOrEqual(4);
        expect(profile.faqs.length).toBeGreaterThanOrEqual(2);
        expect(Object.keys(profile.keySpecs).length).toBeGreaterThanOrEqual(4);
      }
    });

    it('preserves existing curated DB fields instead of overwriting them', () => {
      const customProfile = getCategorySeoProfile({
        slug: 'chain-block',
        name: 'Chain Block',
        seoTitle: 'Custom Chain Block SEO Title',
        h1: 'Custom Heavy Duty Chain Blocks',
        buyingGuide: ['Custom guide item'],
      });

      expect(customProfile.seoTitle).toBe('Custom Chain Block SEO Title');
      expect(customProfile.h1).toBe('Custom Heavy Duty Chain Blocks');
      expect(customProfile.buyingGuide).toEqual(['Custom guide item']);
    });
  });

  describe('buildProductSeoEnrichment', () => {
    it('avoids capacity duplication in H1 and generates non-truncated SEO title & 120-155 char description', () => {
      const enriched = buildProductSeoEnrichment({
        name: 'Chain Block V/T 2 Ton',
        slug: 'chain-block-v-t-2-ton-12519356',
        capacity: '2 Ton',
        capacityUnit: 'Ton',
        modelNumber: 'BE-12519356',
        priceMin: 9800,
        priceDisplay: '₹ 9,800',
        category: { name: 'Chain Block', slug: 'chain-block' },
      });

      expect(enriched.h1).toBe('Chain Block V/T 2 Ton');
      expect(`${buildPageSeoTitle(enriched.seoTitle)} | Bala Enterprise`.length).toBeLessThanOrEqual(60);

      const metaDesc = buildSafeProductSeoDescription(enriched.h1, enriched.seoDescription);
      expect(metaDesc.length).toBeGreaterThanOrEqual(120);
      expect(metaDesc.length).toBeLessThanOrEqual(160);
      expect(enriched.overviewParagraphs).toHaveLength(3);
      expect(enriched.faqs).toHaveLength(4);
    });

    it('prepends capacity cleanly to H1 only when the product title does not already state it', () => {
      const enriched = buildProductSeoEnrichment({
        name: 'CD1 Electric Wire Rope Hoist',
        slug: 'cd1-electric-wire-rope-hoist-12456682',
        capacity: '2 Ton',
        capacityUnit: 'Ton',
        category: { name: 'Wire Rope Hoist', slug: 'wire-rope-hoist' },
      });

      expect(enriched.h1).toBe('2 Ton CD1 Electric Wire Rope Hoist');
      expect(enriched.powerSource).toBe('415V - 440V Three Phase Electric');
    });

    it('sanitizes corrupted TradeIndia specs, deduplicates commercial keys, and builds streamlined trade attributes', () => {
      const enriched = buildProductSeoEnrichment({
        name: 'K.C.D Winch',
        slug: 'k-c-d-winch-10214455',
        capacity: '300 kg aEUR"" 1000 kg Kg',
        priceMin: 24500,
        priceDisplay: '₹ 24,500',
        specifications: {
          'Capacity:': '300 kg aEUR"" 1000 kg Kg',
          'Power Source': '220V Single Phase',
          'Minimum Order Quantity': '2 Units',
          'Wire Rope Diameter': '8 mm',
          'Lifting Speed': '14 m/min',
          'Packaging Details': 'Wooden Export Crate',
          'Empty Row': 'N/A',
        },
        category: { name: 'Electric Winch', slug: 'electric-winch' },
      });

      expect(enriched.capacityLabel).toBe('300 kg - 1000 kg');
      expect(enriched.sanitizedSpecs).toEqual({
        Capacity: '300 kg - 1000 kg',
        'Power Source': '220V Single Phase',
        'Minimum Order Quantity': '2 Units',
        'Wire Rope Diameter': '8 mm',
        'Lifting Speed': '14 m/min',
        'Packaging Details': 'Wooden Export Crate',
      });

      expect(enriched.technicalSpecs).toEqual([
        ['Wire Rope Diameter', '8 mm'],
        ['Lifting Speed', '14 m/min'],
      ]);

      const attrMap = Object.fromEntries(
        enriched.indiaMartAttributes.map((item) => [item.label, item.value])
      );
      expect(attrMap['Rated Capacity']).toBe('300 kg - 1000 kg');
      expect(attrMap['Power / Drive']).toBe('220V Single Phase');
      expect(attrMap['Minimum Order Qty']).toBe('2 Units');
      expect(attrMap['Dispatch & Billing']).toBe('Bhavnagar GIDC, Gujarat · 18% GST Invoice');
      expect(attrMap['Packaging Type']).toBeUndefined();
      expect(attrMap['Business Role']).toBeUndefined();
    });

    it('generates primaryKeyword, supportingKeywords, AEO answer, and strips wire-rope noise on chain hoists', () => {
      const enriched = buildProductSeoEnrichment({
        name: 'HHBB Electric Chain Hoist 1TON',
        slug: 'hhbb-electric-chain-hoist-1ton-12524855',
        capacity: '1 Ton',
        priceDisplay: '₹ 77,500',
        specifications: {
          Speed: '6.6 m/min',
          'Drum Capacity': 'Standard (Single or Double Fall Depending on Model)',
          'Supporting Load': 'Up to 1 Ton',
          'Wire Rope Diameter': '7.1 mm (For Chain: Heavy-Duty Alloy Steel)',
          'Working Load': '1000 kg',
          'Supply Ability': '10 Per Month',
          'Delivery Time': '7 Days',
        },
        fullDescription:
          'HHBB Electric Chain Hoist 1TON manufactured by Bala Enterprise. Heavy-duty build quality, safety mechanisms, and smooth performance under industrial operating conditions.',
        category: { name: 'Chain Block', slug: 'chain-block' },
      });

      expect(enriched.primaryKeyword).toBe('hhbb electric chain hoist 1ton');
      expect(enriched.supportingKeywords.length).toBeGreaterThanOrEqual(4);
      expect(enriched.aeoAnswer).toContain('Bhavnagar');
      expect(enriched.aeoAnswer).toContain('GST');
      expect(enriched.technicalSpecs).toEqual([
        ['Speed', '6.6 m/min'],
        ['Working Load', '1000 kg'],
      ]);
      expect(enriched.overviewParagraphs.length).toBe(3);
      expect(enriched.overviewParagraphs[0]).toContain('415V - 440V Three Phase Electric');
    });

    it('preserves custom primaryKeyword, supportingKeywords, and aeoAnswer overrides when provided', () => {
      const enriched = buildProductSeoEnrichment({
        name: 'PA500 Mini Electric Hoist',
        slug: 'pa500-mini-electric-hoist',
        primaryKeyword: 'pa500 500kg mini hoist gujarat',
        supportingKeywords: ['pa500 electric hoist price', 'single phase mini hoist 500kg'],
        aeoAnswer:
          'PA500 500kg Mini Electric Hoist operates on 220V single-phase supply and is stocked at Bala Enterprise Bhavnagar with 18% GST billing and pan-India dispatch.',
        category: { name: 'Wire Rope Hoist', slug: 'wire-rope-hoist' },
      });

      expect(enriched.primaryKeyword).toBe('pa500 500kg mini hoist gujarat');
      expect(enriched.supportingKeywords).toEqual([
        'pa500 electric hoist price',
        'single phase mini hoist 500kg',
      ]);
      expect(enriched.aeoAnswer).toContain('PA500 500kg Mini Electric Hoist');
    });
  });

  describe('extractYouTubeEmbedUrl', () => {
    it('extracts embed URLs and thumbnails for watch, short, and youtu.be links', () => {
      expect(extractYouTubeEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({
        videoId: 'dQw4w9WgXcQ',
        embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      });
      expect(extractYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ')?.embedUrl).toBe(
        'https://www.youtube.com/embed/dQw4w9WgXcQ'
      );
      expect(extractYouTubeEmbedUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')?.videoId).toBe(
        'dQw4w9WgXcQ'
      );
      expect(extractYouTubeEmbedUrl('not-a-youtube-url')).toBeNull();
    });
  });
});

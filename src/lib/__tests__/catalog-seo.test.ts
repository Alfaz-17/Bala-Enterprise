import {
  CATEGORY_SEO_PROFILES,
  buildProductSeoEnrichment,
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

    it('sanitizes corrupted TradeIndia specs and populates structured IndiaMART trade attributes', () => {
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
        'Packaging Details': 'Wooden Export Crate',
      });

      const attrMap = Object.fromEntries(
        enriched.indiaMartAttributes.map((item) => [item.label, item.value])
      );
      expect(attrMap['Rated Capacity']).toBe('300 kg - 1000 kg');
      expect(attrMap['Power Source / Operation']).toBe('220V Single Phase');
      expect(attrMap['Minimum Order Quantity']).toBe('2 Units');
      expect(attrMap['Packaging Type']).toBe('Wooden Export Crate');
      expect(attrMap['Business Role']).toBe('Manufacturer & Supplier');
    });

    it('replaces generic boilerplate fullDescription with multi-paragraph engineering content', () => {
      const enriched = buildProductSeoEnrichment({
        name: 'HHBB Electric Chain Hoist 1TON',
        slug: 'hhbb-electric-chain-hoist-1ton-12524855',
        capacity: '1 Ton',
        fullDescription:
          'HHBB Electric Chain Hoist 1TON manufactured by Bala Enterprise. Heavy-duty build quality, safety mechanisms, and smooth performance under industrial operating conditions.',
        category: { name: 'Chain Block', slug: 'chain-block' },
      });

      expect(enriched.overviewParagraphs.length).toBe(3);
      expect(enriched.overviewParagraphs[0]).toContain('415V - 440V Three Phase Electric');
    });
  });
});

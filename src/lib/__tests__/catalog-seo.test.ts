import {
  CATEGORY_SEO_PROFILES,
  buildProductSeoEnrichment,
  extractYouTubeEmbedUrl,
  getCategorySeoProfile,
} from '../catalog-seo';
import { buildPageSeoTitle, buildSafeProductSeoDescription } from '../seo';
import { CORE_CATEGORIES } from '../tradeindia-utils';

describe('catalog SEO', () => {
  it('provides category guidance without inventing commercial specifications', () => {
    for (const category of CORE_CATEGORIES) {
      const profile = getCategorySeoProfile(category);
      expect(CATEGORY_SEO_PROFILES[category.slug]).toBeDefined();
      expect(profile.buyingGuide.length).toBeGreaterThan(0);
      expect(profile.faqs.length).toBeGreaterThan(0);
      expect(profile.keySpecs).toEqual({});
      expect((buildPageSeoTitle(profile.seoTitle) + ' | Bala Enterprise').length).toBeLessThanOrEqual(60);
    }
  });

  it('preserves administrator category fields', () => {
    const profile = getCategorySeoProfile({
      slug: 'chain-block', name: 'Chain Block', h1: 'Custom Chain Blocks',
      seoTitle: 'Custom SEO Title', buyingGuide: ['Custom guide'],
    });
    expect(profile.h1).toBe('Custom Chain Blocks');
    expect(profile.seoTitle).toBe('Custom SEO Title');
    expect(profile.buyingGuide).toEqual(['Custom guide']);
  });

  it('uses listed details and avoids inferred power and delivery claims', () => {
    const seo = buildProductSeoEnrichment({
      name: 'CD1 Electric Wire Rope Hoist', slug: 'cd1-hoist-12345678', capacity: '2 Ton',
      category: { name: 'Wire Rope Hoist', slug: 'wire-rope-hoist' },
    });
    expect(seo.h1).toContain('2 Ton');
    expect(seo.powerSource).toBe('');
    expect(seo.deliveryLabel).toBe('Confirm with sales');
    expect(seo.minOrderQuantity).toBe('Confirm with sales');
    expect(seo.selectionQuestions.length).toBeGreaterThan(0);
    expect(buildSafeProductSeoDescription(seo.h1, seo.seoDescription)).toContain('Hoist');
  });

  it('withholds conflicting capacities and identifies category conflicts for review', () => {
    const seo = buildProductSeoEnrichment({
      name: 'Electric Mini Hoist 1Ton - Capacity: 500 Kg', slug: 'mini-hoist-12345678',
      capacity: '1 Ton', category: { name: 'Magnetic Lifter', slug: 'Magnetic Lifter' },
    });
    expect(seo.capacityConflict).toBe(true);
    expect(seo.capacityLabel).toBe('');
    expect(seo.h1).toContain('Ref. 12345678');
    expect(seo.categoryConflict).toBe(true);
    expect(seo.overviewParagraphs.join(' ')).not.toContain('Magnetic lifters');
  });

  it('preserves explicit SEO and content overrides', () => {
    const seo = buildProductSeoEnrichment({
      name: 'PA500 Mini Electric Hoist', slug: 'pa500-hoist',
      primaryKeyword: 'pa500 mini hoist', supportingKeywords: ['pa500 hoist'],
      aeoAnswer: 'An administrator-provided description of the listed hoist.',
      category: { name: 'Wire Rope Hoist', slug: 'wire-rope-hoist' },
    });
    expect(seo.primaryKeyword).toBe('pa500 mini hoist');
    expect(seo.supportingKeywords).toEqual(['pa500 hoist']);
    expect(seo.aeoAnswer).toBe('An administrator-provided description of the listed hoist.');
  });

  it('extracts YouTube video identifiers', () => {
    expect(extractYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ')?.videoId).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeEmbedUrl('not-a-youtube-url')).toBeNull();
  });
});

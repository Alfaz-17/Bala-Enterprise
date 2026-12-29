jest.mock('mongoose', () => ({
  __esModule: true,
  default: {
    Types: {
      ObjectId: jest.fn((value: string) => value),
    },
  },
}));
jest.mock('../../models/Category', () => ({ Category: {} }));
jest.mock('../../models/Product', () => ({ Product: {} }));
jest.mock('../../models/ProductImage', () => ({ ProductImage: {} }));
jest.mock('../../models/SiteSettings', () => ({ SiteSettings: {} }));

import {
  cleanCapacityValue,
  extractCapacityFromTitle,
  extractTradeIndiaId,
  formatPriceDisplay,
  getTargetCategorySlug,
  normalizeImageUrls,
  normalizeProfileRawProduct,
  parsePriceNumber,
  sanitizeSpecifications,
  sanitizeTradeIndiaText,
} from '../tradeindia-sync';

describe('tradeindia-sync helpers', () => {
  describe('sanitizeTradeIndiaText', () => {
    it('replaces UTF-8 mojibake dashes, quotes, and HTML entities cleanly', () => {
      expect(sanitizeTradeIndiaText('300 kg aEUR"" 1000 kg')).toBe('300 kg - 1000 kg');
      expect(sanitizeTradeIndiaText('Heavy-duty &amp; Bench&ndash;tested <br/> Gear')).toBe(
        'Heavy-duty & Bench-tested Gear'
      );
      expect(sanitizeTradeIndiaText('Balaâ€™s &quot;CD1&quot; â‚¹ 18,500')).toBe(
        'Bala\'s "CD1" ₹ 18,500'
      );
    });

    it('preserves line breaks when preserveNewlines is enabled', () => {
      const cleaned = sanitizeTradeIndiaText('<p>Line 1</p><p>Line 2</p>', true);
      expect(cleaned).toBe('Line 1\nLine 2');
    });
  });

  describe('cleanCapacityValue & extractCapacityFromTitle', () => {
    it('deduplicates repeated capacity units and rate suffixes', () => {
      expect(cleanCapacityValue('1 ton Tonne')).toEqual({
        capacity: '1 Ton',
        capacityUnit: 'Ton',
      });
      expect(cleanCapacityValue('1 ton Tons/year')).toEqual({
        capacity: '1 Ton',
        capacityUnit: 'Ton',
      });
      expect(cleanCapacityValue('1 Tons/year')).toEqual({
        capacity: '1 Ton',
        capacityUnit: 'Ton',
      });
      expect(cleanCapacityValue('500 kg Kg')).toEqual({
        capacity: '500 kg',
        capacityUnit: 'kg',
      });
    });

    it('cleans mojibake ranges like 300 kg aEUR"" 1000 kg Kg', () => {
      expect(cleanCapacityValue('300 kg aEUR"" 1000 kg Kg')).toEqual({
        capacity: '300 kg - 1000 kg',
        capacityUnit: 'kg',
      });
    });

    it('prefers explicit title capacity when spec capacity contradicts the product title', () => {
      expect(cleanCapacityValue('1 ton Tonne', 'Chain Block 2 Ton D/F')).toEqual({
        capacity: '2 Ton',
        capacityUnit: 'Ton',
      });
    });

    it('extracts missing capacity from product titles including lbs and dual ratings', () => {
      expect(extractCapacityFromTitle('Heavy Duty JSW Hand Winch 1800 Lbs')).toEqual({
        capacity: '1800 lbs',
        capacityUnit: 'lbs',
      });
      expect(extractCapacityFromTitle('PA-1000 Mini Hoist 500/1000 kg')).toEqual({
        capacity: '500/1000 kg',
        capacityUnit: 'kg',
      });
    });
  });

  describe('sanitizeSpecifications', () => {
    it('removes empty/NA entries, strips trailing colons, and repairs capacity fields', () => {
      const result = sanitizeSpecifications(
        {
          'Capacity:': '1 ton Tonne',
          'Load Capacity': '300 kg aEUR"" 1000 kg Kg',
          'Power Source': 'Electric',
          'Empty Field': 'N/A',
          'Power Source ': 'Electric (415V)',
        },
        'Chain Block 2 Ton D/F'
      );

      expect(result).toEqual({
        Capacity: '2 Ton',
        'Load Capacity': '300 kg - 1000 kg',
        'Power Source': 'Electric (415V)',
      });
    });
  });

  describe('getTargetCategorySlug', () => {
    it('maps motors, fans, and hoists accurately even when TradeIndia category says Magnetic Lifter', () => {
      expect(getTargetCategorySlug('Crane Motor 3 HP', 'Magnetic Lifter')).toBe(
        'motors-and-accessories'
      );
      expect(getTargetCategorySlug('Industrial Ventilation Fan 24"', 'Magnetic Lifter')).toBe(
        'motors-and-accessories'
      );
      expect(getTargetCategorySlug('Multi Function Hoist 500/1000 kg', 'Magnetic Lifter')).toBe(
        'wire-rope-hoist'
      );
      expect(getTargetCategorySlug('Electric Wire Rope Hoist 2 Ton')).toBe('wire-rope-hoist');
      expect(getTargetCategorySlug('HHBB Electric Chain Hoist 1 Ton')).toBe('chain-block');
      expect(getTargetCategorySlug('KCD Electric Winch 1000 kg')).toBe('electric-winch');
      expect(getTargetCategorySlug('JSW Hand Winch 1800 Lbs')).toBe('hand-winch');
    });
  });

  describe('extractTradeIndiaId & normalizeImageUrls', () => {
    it('extracts numeric TradeIndia IDs from raw numbers and product URLs', () => {
      expect(extractTradeIndiaId('12456688')).toBe('12456688');
      expect(
        extractTradeIndiaId(
          'https://www.tradeindia.com/products/cd1-electric-wire-rope-hoist-12456682.html?pos=2'
        )
      ).toBe('12456682');
      expect(extractTradeIndiaId('')).toBeNull();
    });

    it('normalizes and deduplicates product image URLs while dropping placeholders', () => {
      expect(
        normalizeImageUrls([
          'http://cpimg.tistatic.com/12456682/b/5/img.jpg?v=1',
          'https://cpimg.tistatic.com/12456682/b/5/img.jpg?v=2',
          '//tiimg.tistatic.com/fp/1/2/3/gallery.jpg',
          'https://example.com/no-image.png',
          null,
        ])
      ).toEqual([
        'https://cpimg.tistatic.com/12456682/b/5/img.jpg?v=1',
        'https://tiimg.tistatic.com/fp/1/2/3/gallery.jpg',
      ]);
    });
  });

  describe('price helpers & normalizeProfileRawProduct', () => {
    it('parses and formats INR prices safely', () => {
      expect(parsePriceNumber('77,500 INR')).toBe(77500);
      expect(formatPriceDisplay(77500, undefined)).toBe('₹ 77,500');
      expect(formatPriceDisplay(undefined, '')).toBe('Price on Request');
    });

    it('normalizes a complete raw TradeIndia profile item cleanly', () => {
      const normalized = normalizeProfileRawProduct({
        product_id: 12456691,
        product_name: 'Chain Block 2 Ton D/F',
        price: '12,500 INR',
        product_description: 'Heavy-duty chain block<br/>capacity 300 kg aEUR"" 2000 kg.',
        product_image: 'http://cpimg.tistatic.com/12456691/b/5/chain.jpg',
        tradeIndiaCategoryName: 'Chain Block',
        custom_field_data_meta_info: {
          custom_fields: {
            Product_Specifications: [
              { label_name: 'Lifting Capacity', value: '1 ton Tonne' },
              { label_name: 'Model No', value: 'CB-2T-DF' },
            ],
          },
        },
      });

      expect(normalized.externalId).toBe('12456691');
      expect(normalized.slug).toBe('chain-block-2-ton-d-f-12456691');
      expect(normalized.capacity).toBe('2 Ton');
      expect(normalized.capacityUnit).toBe('Ton');
      expect(normalized.modelNumber).toBe('CB-2T-DF');
      expect(normalized.priceMin).toBe(12500);
      expect(normalized.targetCategorySlug).toBe('chain-block');
      expect(normalized.shortDescription).toBe('Heavy-duty chain block capacity 300 kg - 2000 kg.');
      expect(normalized.images).toEqual(['https://cpimg.tistatic.com/12456691/b/5/chain.jpg']);
    });
  });
});

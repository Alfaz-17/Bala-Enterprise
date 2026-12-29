import {
  buildFlexibleModelRegex,
  buildNormalizedProductSearchConditions,
  generateAlternateModelCodes,
  normalizeModelKey,
} from '../search-utils';
import {
  trackEmailClick,
  trackFileDownload,
  trackLeadSubmission,
  trackPhoneClick,
  trackWhatsAppClick,
} from '../analytics';

describe('search-utils (playbook normalized part-number matching)', () => {
  it('strips spaces, hyphens, dots, and slashes to normalize model codes', () => {
    expect(normalizeModelKey('PA -1000')).toBe('PA1000');
    expect(normalizeModelKey('K.C.D')).toBe('KCD');
    expect(normalizeModelKey('V/T')).toBe('VT');
    expect(normalizeModelKey('rcu-502 / a')).toBe('RCU502A');
  });

  it('builds regex patterns that match punctuation-separated part numbers cleanly', () => {
    const paRegex = new RegExp(buildFlexibleModelRegex('PA1000')!, 'i');
    expect(paRegex.test('Electric Mini Hoist PA -1000')).toBe(true);
    expect(paRegex.test('PA-1000 Mini Hoist')).toBe(true);
    expect(paRegex.test('PA1000')).toBe(true);

    const kcdRegex = new RegExp(buildFlexibleModelRegex('kcd')!, 'i');
    expect(kcdRegex.test('K.C.D Winch 300-1000 kg')).toBe(true);
    expect(kcdRegex.test('K C D Electric Winch')).toBe(true);
    expect(kcdRegex.test('220volt KCD Electric Winch')).toBe(true);

    const vtRegex = new RegExp(buildFlexibleModelRegex('VT')!, 'i');
    expect(vtRegex.test('Chain Block V/T 2 Ton')).toBe(true);
  });

  it('extracts alternate spelling variants for product spec tables', () => {
    const paVariants = generateAlternateModelCodes('Electric Mini Hoist PA -1000', 'PA-1000');
    expect(paVariants).toContain('PA-1000');
    expect(paVariants).toContain('PA1000');

    const kcdVariants = generateAlternateModelCodes('K.C.D Electric Winch', 'BE-KCD');
    expect(kcdVariants).toContain('K.C.D');
    expect(kcdVariants).toContain('KCD');
  });

  it('builds MongoDB search $or clauses combining normalized patterns and matched categories', () => {
    const clauses = buildNormalizedProductSearchConditions('PA1000', ['cat-1']);
    expect(clauses.some((c) => 'slug' in c)).toBe(true);
    expect(clauses.some((c) => 'category' in c)).toBe(true);
  });
});

describe('analytics (Playbook Part 16 exact GA4 event names)', () => {
  const globalObj = globalThis as unknown as {
    window?: { gtag?: jest.Mock };
  };
  const originalWindow = globalObj.window;

  beforeEach(() => {
    globalObj.window = {
      gtag: jest.fn(),
    };
  });

  afterAll(() => {
    if (originalWindow === undefined) {
      delete globalObj.window;
    } else {
      globalObj.window = originalWindow;
    }
  });

  it('fires generate_lead, whatsapp_click, phone_click, email_click, and file_download events', () => {
    const gtag = globalObj.window!.gtag!;

    trackLeadSubmission({ sourcePage: 'contactpage', productName: 'Chain Block 2 Ton' });
    trackWhatsAppClick({ sourcePage: 'product:cb-2t', productName: 'Chain Block 2 Ton' });
    trackPhoneClick({ phone: '+917315122944', sourcePage: 'footer' });
    trackEmailClick({ email: 'info@balaenterprise.in', sourcePage: 'contact-page' });
    trackFileDownload({ fileName: 'hoist-datasheet.pdf', sourcePage: 'product:cd1' });

    const firedEvents = gtag.mock.calls.map((call) => call[1]);
    expect(firedEvents).toEqual([
      'generate_lead',
      'whatsapp_click',
      'phone_click',
      'email_click',
      'file_download',
    ]);
  });
});

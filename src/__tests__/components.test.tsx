/** @jest-environment jsdom */
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import Header from '../components/public/Header';
import Footer from '../components/public/Footer';
import EnquiryForm from '../components/public/EnquiryForm';
import ProductListing from '../components/public/ProductListing';
import ProductQuoteModal from '../components/public/ProductQuoteModal';
import QuickEnquiryProvider, {
  OpenQuickEnquiryButton,
  buildInstantEnquiryPayload,
} from '../components/public/QuickEnquiryProvider';
import MarkdownArticle from '../components/public/MarkdownArticle';
import { SEO_BLOG_GUIDES } from '../lib/seo-guides';
import { buildLocalBusinessSchema, buildPublicSiteInfo, SERVICE_AREAS } from '../lib/site-config';

const mockPush = jest.fn();

// Mock next/navigation pathname
jest.mock('next/navigation', () => ({
  usePathname() {
    return '/';
  },
  useRouter() {
    return {
      push: mockPush,
      replace: jest.fn(),
      prefetch: jest.fn(),
    };
  },
  useSearchParams() {
    return new URLSearchParams();
  },
}));

describe('Public Layout & UX Components', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: {} }),
    }) as jest.Mock;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should render Header with search controls and navigation', () => {
    render(
      <Header
        initialCategories={[{ name: 'Wire Rope Hoist', slug: 'wire-rope-hoist' }]}
      />
    );
    expect(screen.getByAltText('Bala Enterprise Logo')).toBeInTheDocument();
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Products').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Factory Photos').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Blog').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Search equipment')).toBeInTheDocument();
    expect(screen.getByLabelText('Search products')).toBeInTheDocument();
  });

  it('should toggle mobile search panel from Header top bar button', () => {
    render(<Header initialCategories={[]} />);
    const toggleBtn = screen.getByLabelText('Search products');
    fireEvent.click(toggleBtn);
    expect(screen.getByLabelText('Search machinery')).toBeInTheDocument();
  });

  it('should render Footer correctly', () => {
    render(<Footer />);
    expect(screen.getByAltText('Bala Enterprise Logo')).toBeInTheDocument();
    expect(
      screen.getByText(
        'GST certified manufacturer of heavy-duty overhead cranes, wire rope hoists, winches, stackers, and hand pallet trucks serving factories & GIDC industrial plants across Gujarat and India.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Quick Links')).toBeInTheDocument();
    expect(screen.getAllByText('Contact Us').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/privacy-policy'
    );
    expect(screen.getByRole('link', { name: 'Terms of Supply' })).toHaveAttribute(
      'href',
      '/terms'
    );
    expect(screen.getByRole('link', { name: 'Shipping' })).toHaveAttribute('href', '/shipping');
    expect(screen.getByRole('link', { name: 'Warranty' })).toHaveAttribute('href', '/warranty');
  });

  it('should validate EnquiryForm and submit structured quotation payload', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { enquiryId: 'enq-123' } }),
    });
    global.fetch = fetchMock as jest.Mock;

    render(
      <EnquiryForm
        sourcePage="product-detail:cd1-hoist"
        productId="507f1f77bcf86cd799439011"
        productName="2 Ton CD1 Wire Rope Hoist"
      />
    );

    expect(screen.getByDisplayValue('2 Ton CD1 Wire Rope Hoist')).toHaveAttribute('readonly');

    // Submit empty should show inline validation alert
    fireEvent.click(screen.getByRole('button', { name: /Request Free Quote/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter your name or company name.'
    );

    // Fill name, invalid phone -> inline validation
    fireEvent.change(screen.getByLabelText(/Your Name \/ Company Name/i), {
      target: { value: 'Patel Engineering' },
    });
    fireEvent.change(screen.getByLabelText(/Phone \/ WhatsApp Number/i), {
      target: { value: '123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Request Free Quote/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a valid 10-digit phone or WhatsApp number.'
    );

    // Fix phone & increase quantity to 2
    fireEvent.change(screen.getByLabelText(/Phone \/ WhatsApp Number/i), {
      target: { value: '+91 9876543210' },
    });
    fireEvent.click(screen.getByLabelText('Increase quantity'));
    fireEvent.click(screen.getByRole('button', { name: /Request Free Quote/i }));

    await waitFor(() => {
      expect(screen.getByText('Quote Request Received!')).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0];
    const body = JSON.parse(options.body);
    expect(body).toMatchObject({
      name: 'Patel Engineering',
      phone: '+91 9876543210',
      productId: '507f1f77bcf86cd799439011',
      productName: '2 Ton CD1 Wire Rope Hoist',
      quantity: 2,
      sourcePage: 'product-detail:cd1-hoist',
    });
    expect(screen.queryByRole('link', { name: /Follow Up on WhatsApp/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Browse Products/i })).toHaveAttribute(
      'href',
      '/products'
    );
  });

  it('should keep ProductQuoteModal open after submission so user sees confirmation', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { enquiryId: 'enq-456' } }),
    }) as jest.Mock;

    render(
      <ProductQuoteModal
        productName="1 Ton Chain Block"
        productId="507f1f77bcf86cd799439012"
        slug="1-ton-chain-block"
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Request Price Quote/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Your Name \/ Company Name/i), {
      target: { value: 'Aarav Industries' },
    });
    fireEvent.change(screen.getByLabelText(/Phone \/ WhatsApp Number/i), {
      target: { value: '9876543210' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Request Free Quote/i }));

    await waitFor(() => {
      expect(screen.getByText('Quote Request Received!')).toBeInTheDocument();
    });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Done & Close/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should filter ProductListing live by search query and category', () => {
    const categories = [
      { _id: 'c1', name: 'Wire Rope Hoist', slug: 'wire-rope-hoist' },
      { _id: 'c2', name: 'Electric Winch', slug: 'electric-winch' },
    ];
    const products = [
      {
        _id: 'p1',
        name: 'CD1 Wire Rope Hoist 2 Ton',
        slug: 'cd1-wire-rope-hoist-2-ton',
        capacity: '2 Ton',
        category: { _id: 'c1', name: 'Wire Rope Hoist', slug: 'wire-rope-hoist' },
      },
      {
        _id: 'p2',
        name: 'KCD Electric Winch 1000 kg',
        slug: 'kcd-electric-winch-1000-kg',
        capacity: '1000 kg',
        category: { _id: 'c2', name: 'Electric Winch', slug: 'electric-winch' },
      },
    ];

    render(<ProductListing categories={categories} initialProducts={products} />);

    expect(screen.getByText('CD1 Wire Rope Hoist 2 Ton')).toBeInTheDocument();
    expect(screen.getByText('KCD Electric Winch 1000 kg')).toBeInTheDocument();

    // Live search filter
    fireEvent.change(screen.getByLabelText('Search products'), {
      target: { value: 'winch' },
    });
    expect(screen.queryByText('CD1 Wire Rope Hoist 2 Ton')).not.toBeInTheDocument();
    expect(screen.getByText('KCD Electric Winch 1000 kg')).toBeInTheDocument();

    // Empty state with Request Custom Quote link
    fireEvent.change(screen.getByLabelText('Search products'), {
      target: { value: 'nonexistent crane' },
    });
    expect(screen.getByText('No matching equipment found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Request Custom Quote/i })).toHaveAttribute(
      'href',
      '/contact?product=nonexistent%20crane'
    );
  });

  it('should open 3-field Instant Enquiry popup from floating, Header, and Hero buttons and submit with category pills', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { enquiryId: 'enq-789' } }),
    });
    global.fetch = fetchMock as jest.Mock;

    const categories = [
      { name: 'Wire Rope Hoist', slug: 'wire-rope-hoist' },
      { name: 'Chain Block', slug: 'chain-block' },
      { name: 'Electric Winch', slug: 'electric-winch' },
    ];

    render(
      <QuickEnquiryProvider initialCategories={categories}>
        <Header initialCategories={categories} />
        <OpenQuickEnquiryButton label="Get Price Quote" />
      </QuickEnquiryProvider>
    );

    const floatingBtn = screen.getByRole('button', { name: /Open Instant Enquiry Form/i });
    expect(floatingBtn).toBeInTheDocument();

    // Open from floating button
    fireEvent.click(floatingBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/1\. Company Name or Person Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/2\. Contact Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/3\. Product Info/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wire Rope Hoist' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Chain Block' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Electric Winch' })).toBeInTheDocument();

    // Close and re-open via Hero trigger button
    fireEvent.click(screen.getByRole('button', { name: /Close instant enquiry/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const quoteButtons = screen.getAllByRole('button', { name: /Get Price Quote/i });
    fireEvent.click(quoteButtons[quoteButtons.length - 1]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Validate missing fields
    fireEvent.click(screen.getByRole('button', { name: /Get Instant Quote/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter your company name or person name.'
    );

    fireEvent.change(screen.getByLabelText(/1\. Company Name or Person Name/i), {
      target: { value: 'Bharat Forge Works' },
    });
    fireEvent.change(screen.getByLabelText(/2\. Contact Number/i), {
      target: { value: '123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Get Instant Quote/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a valid contact number (at least 7 digits).'
    );

    fireEvent.change(screen.getByLabelText(/2\. Contact Number/i), {
      target: { value: '9876543210' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Get Instant Quote/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please select at least one category or write your product requirement.'
    );

    // Select two categories via buttons and write optional text
    const hoistBtn = screen.getByRole('button', { name: 'Wire Rope Hoist' });
    const winchBtn = screen.getByRole('button', { name: 'Electric Winch' });
    fireEvent.click(hoistBtn);
    fireEvent.click(winchBtn);
    expect(hoistBtn).toHaveAttribute('aria-pressed', 'true');
    expect(winchBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(screen.getByLabelText(/3\. Product Info/i), {
      target: { value: '2 Ton capacity, 12m lift' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Get Instant Quote/i }));

    await waitFor(() => {
      expect(screen.getByText('Enquiry Received!')).toBeInTheDocument();
    });

    const enquiryCall = fetchMock.mock.calls.find(([url]) => url === '/api/enquiries');
    expect(enquiryCall).toBeDefined();
    const [, options] = enquiryCall!;
    const body = JSON.parse(options.body);
    expect(body).toMatchObject({
      name: 'Bharat Forge Works',
      phone: '9876543210',
      productName: 'Wire Rope Hoist, Electric Winch',
      sourcePage: 'instant-enquiry:/',
    });
    expect(body.message).toContain('Categories: Wire Rope Hoist, Electric Winch');
    expect(body.message).toContain('Requirement: 2 Ton capacity, 12m lift');
    expect(screen.queryByRole('link', { name: /WhatsApp/i })).not.toBeInTheDocument();
  });

  it('should auto-open Instant Enquiry popup once for first-time visitors and build payload for text-only product info', () => {
    jest.useFakeTimers();

    const payloadOnlyText = buildInstantEnquiryPayload({
      name: 'Kiran Patel',
      phone: '9988776655',
      selectedCategories: [],
      productNotes: '3 Ton Overhead Crane',
      pathname: '/products',
    });
    expect(payloadOnlyText).toEqual({
      name: 'Kiran Patel',
      phone: '9988776655',
      productName: '3 Ton Overhead Crane',
      message: '3 Ton Overhead Crane',
      sourcePage: 'instant-enquiry:/products',
      _hp: undefined,
    });

    const { unmount } = render(
      <QuickEnquiryProvider initialCategories={[{ name: 'Chain Block', slug: 'chain-block' }]}>
        <div>Page content</div>
      </QuickEnquiryProvider>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Closing persists seen state so mounting again does not auto-open
    fireEvent.click(screen.getByRole('button', { name: /Close instant enquiry/i }));
    unmount();

    render(
      <QuickEnquiryProvider initialCategories={[{ name: 'Chain Block', slug: 'chain-block' }]}>
        <div>Page content</div>
      </QuickEnquiryProvider>
    );
    act(() => {
      jest.advanceTimersByTime(6000);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should render MarkdownArticle safely with headings, tables, lists, and links', () => {
    render(
      <MarkdownArticle
        content={`# Guide Heading\n\n## Price Factors\n\n| Model | Capacity |\n|---|---|\n| **CD1 Hoist** | 2 Ton |\n\n- Built in Bhavnagar\n- [Browse EOT Cranes](/eot-cranes)\n- [Ignore Unsafe](javascript:alert(1))`}
      />
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Guide Heading' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Price Factors' })).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('CD1 Hoist')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse EOT Cranes' })).toHaveAttribute(
      'href',
      '/eot-cranes'
    );
    expect(screen.queryByRole('link', { name: 'Ignore Unsafe' })).not.toBeInTheDocument();
  });

  it('should expose curated SEO guides and LocalBusiness schema with Gujarat service areas', () => {
    const slugs = new Set(SEO_BLOG_GUIDES.map((g) => g.slug));
    expect(slugs.size).toBe(SEO_BLOG_GUIDES.length);
    expect(SEO_BLOG_GUIDES.length).toBeGreaterThanOrEqual(8);
    expect(slugs.has('eot-crane-manufacturer-guide-types-and-crane-price')).toBe(true);
    expect(slugs.has('hand-lift-and-hand-crane-buying-guide')).toBe(true);

    const info = buildPublicSiteInfo({
      instagram_url: 'https://www.instagram.com/balaenterprise/',
    });
    const schema = buildLocalBusinessSchema(info, { includeGeo: true });
    expect(schema.sameAs).toContain('https://www.instagram.com/balaenterprise/');
    expect(schema.knowsAbout).toContain('EOT Cranes');
    const servedCities = schema.areaServed
      .filter((a) => a['@type'] === 'City')
      .map((a) => a.name);
    for (const city of SERVICE_AREAS) {
      expect(servedCities).toContain(city);
    }
  });
});

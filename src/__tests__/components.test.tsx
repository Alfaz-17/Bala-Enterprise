/** @jest-environment jsdom */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Header from '../components/public/Header';
import Footer from '../components/public/Footer';
import EnquiryForm from '../components/public/EnquiryForm';
import ProductListing from '../components/public/ProductListing';
import ProductQuoteModal from '../components/public/ProductQuoteModal';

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
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: {} }),
    }) as jest.Mock;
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
    expect(screen.getByRole('link', { name: /Follow Up on WhatsApp/i })).toBeInTheDocument();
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
});

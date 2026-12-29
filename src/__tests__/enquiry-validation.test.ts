import { createEnquirySchema } from '../lib/validations';

describe('createEnquirySchema', () => {
  it('accepts valid structured quotation payloads and normalizes empty optional strings', () => {
    const parsed = createEnquirySchema.safeParse({
      name: '  Rajesh Patel  ',
      companyName: '   ',
      phone: '+91 9876543210',
      email: '',
      productId: '',
      productName: '2 Ton Wire Rope Hoist',
      quantity: 3,
      city: 'Bhavnagar',
      message: 'Need GST price quotation',
      sourcePage: 'contactpage',
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.name).toBe('Rajesh Patel');
      expect(parsed.data.companyName).toBeUndefined();
      expect(parsed.data.email).toBeUndefined();
      expect(parsed.data.productId).toBeUndefined();
      expect(parsed.data.productName).toBe('2 Ton Wire Rope Hoist');
      expect(parsed.data.quantity).toBe(3);
      expect(parsed.data.city).toBe('Bhavnagar');
    }
  });

  it('rejects phones with fewer than 7 digits and invalid email formats', () => {
    const badPhone = createEnquirySchema.safeParse({
      name: 'Tester',
      phone: '12345',
      message: 'Need quote',
      sourcePage: 'contactpage',
    });
    expect(badPhone.success).toBe(false);

    const badEmail = createEnquirySchema.safeParse({
      name: 'Tester',
      phone: '9876543210',
      email: 'not-an-email',
      message: 'Need quote',
      sourcePage: 'contactpage',
    });
    expect(badEmail.success).toBe(false);
  });
});

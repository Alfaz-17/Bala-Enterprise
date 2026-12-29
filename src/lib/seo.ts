export function trimMetaText(value: string, maxLength: number): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const cutoff = clean.lastIndexOf(' ', maxLength - 1);
  const end = cutoff > Math.floor(maxLength * 0.65) ? cutoff : maxLength - 1;
  return `${clean.slice(0, end).trimEnd()}…`;
}

export function buildPageSeoTitle(value: string, maxLength = 60): string {
  const suffix = ' | Bala Enterprise';
  const cleanValue = value.replace(/\s+/g, ' ').trim().replace(/\s*\|\s*Bala Enterprise$/i, '');
  const titlePart = trimMetaText(cleanValue || 'Industrial Equipment', maxLength - suffix.length)
    .replace(/…$/, '')
    .replace(/[,:\-–&|]+$/, '')
    .trim();
  return titlePart || 'Industrial Equipment';
}

export function buildSafeProductSeoDescription(productName: string, preferred?: string): string {
  const candidate = preferred?.replace(/\s+/g, ' ').trim();
  if (candidate && candidate.length >= 120 && candidate.length <= 155) return candidate;

  const prefix = 'Request a quote for ';
  const suffix = ' from Bala Enterprise in Bhavnagar, Gujarat. Contact us to confirm the model, specifications and availability.';
  const maxNameLength = 155 - prefix.length - suffix.length;
  const name = trimMetaText(productName.replace(/\s+/g, ' ').trim(), maxNameLength);
  return `${prefix}${name}${suffix}`;
}

export function buildSafeCategorySeoDescription(categoryName: string, preferred?: string): string {
  const candidate = preferred?.replace(/\s+/g, ' ').trim();
  if (candidate && candidate.length >= 120 && candidate.length <= 155) return candidate;

  const prefix = 'Explore ';
  const suffix = ' from Bala Enterprise, Bhavnagar. Request a quote and confirm current models, specifications and availability with our team.';
  const maxNameLength = 155 - prefix.length - suffix.length;
  const name = trimMetaText(categoryName.replace(/\s+/g, ' ').trim(), maxNameLength);
  return `${prefix}${name}${suffix}`;
}

export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

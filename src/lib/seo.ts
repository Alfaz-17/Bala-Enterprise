export function trimMetaText(value: string, maxLength: number): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const cutoff = clean.lastIndexOf(' ', maxLength - 1);
  const end = cutoff > Math.floor(maxLength * 0.65) ? cutoff : maxLength - 1;
  return `${clean.slice(0, end).trimEnd()}…`;
}

export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

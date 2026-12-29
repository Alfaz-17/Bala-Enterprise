/**
 * Normalizes a part/model number by removing spaces, hyphens, slashes, dots, and symbols.
 * Follows the playbook rule: search should tolerate missing spaces, hyphens, or slashes
 * (e.g. "PA1000" matches "PA -1000", "KCD" matches "K.C.D", "VT" matches "V/T").
 */
export function normalizeModelKey(value: string): string {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

/**
 * Converts a user query into a safe MongoDB case-insensitive regex string that ignores
 * intermediate spaces, hyphens, dots, and slashes between alphanumeric characters.
 * Bounded to 32 alphanumeric chars to prevent regex backtracking/ReDoS.
 */
export function buildFlexibleModelRegex(rawQuery: string): string | null {
  const alnum = String(rawQuery || '')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 32);

  if (alnum.length < 2) return null;
  return alnum.split('').join('[^a-zA-Z0-9]*');
}

/**
 * Extracts distinct alternate spelling variants (with/without hyphens, spaces, dots, slashes)
 * from product names and model codes so exact-model & stripped queries both rank and match.
 */
export function generateAlternateModelCodes(name: string, modelNumber?: string): string[] {
  const variants = new Set<string>();

  const inspectToken = (token: string) => {
    const clean = token.trim().replace(/^[,.;:]+|[,.;:]+$/g, '');
    if (!clean || clean.length < 2 || !/[a-zA-Z]/.test(clean)) return;

    // Look for tokens containing digits or separators like PA-1000, PA -1000, K.C.D, V/T, BE-1234
    const hasDigitOrSep = /\d|[.\-/]/.test(clean);
    if (!hasDigitOrSep) return;

    const stripped = clean.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (stripped.length < 2 || stripped.length > 20) return;

    variants.add(clean);
    variants.add(stripped);

    const spaced = clean.replace(/[.\-/]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (spaced !== clean) variants.add(spaced);

    const hyphenated = clean.replace(/[\s./]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (hyphenated !== clean && hyphenated.length >= 2) variants.add(hyphenated);
  };

  if (modelNumber && !/^BE-\d{6,}$/i.test(modelNumber.trim())) {
    inspectToken(modelNumber);
  }

  // Detect compound series patterns in product title such as "PA -1000", "K.C.D", "V/T", "CD1", "JSW"
  const compoundMatches = String(name || '').match(
    /\b(?:[A-Z]{1,4}\s*[-./]\s*\d{2,5}|[A-Z]\s*(?:[./\s]\s*[A-Z]){1,3}|[A-Z]{2,4}\d{1,5}|\d{3,5}\s*(?:lbs?|kg|ton))\b/gi
  );
  if (compoundMatches) {
    for (const match of compoundMatches) {
      inspectToken(match);
    }
  }

  // Remove exact full name duplicates and keep concise sorted list
  return Array.from(variants).slice(0, 8);
}

/**
 * Builds an $or MongoDB query filter matching exact text substrings OR punctuation-normalized model patterns.
 */
export function buildNormalizedProductSearchConditions(
  rawSearch: string,
  matchingCategoryIds: unknown[] = []
): Record<string, unknown>[] {
  const cleanSearch = String(rawSearch || '').trim();
  const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const flexPattern = buildFlexibleModelRegex(cleanSearch);

  const conditions: Record<string, unknown>[] = [
    { name: { $regex: escaped, $options: 'i' } },
    { modelNumber: { $regex: escaped, $options: 'i' } },
    { capacity: { $regex: escaped, $options: 'i' } },
    { brand: { $regex: escaped, $options: 'i' } },
    { shortDescription: { $regex: escaped, $options: 'i' } },
  ];

  if (flexPattern) {
    conditions.push(
      { name: { $regex: flexPattern, $options: 'i' } },
      { modelNumber: { $regex: flexPattern, $options: 'i' } },
      { slug: { $regex: flexPattern, $options: 'i' } },
      { capacity: { $regex: flexPattern, $options: 'i' } }
    );
  }

  if (matchingCategoryIds.length > 0) {
    conditions.push({ category: { $in: matchingCategoryIds } });
  }

  return conditions;
}

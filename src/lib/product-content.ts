import { extractCapacityFromTitle, sanitizeSpecifications, sanitizeTradeIndiaText } from './tradeindia-utils';
import { trimMetaText } from './seo';
import type { ProductLikeInput, ProductSeoEnrichment } from './catalog-seo';

// Buyer questions help compare equipment without asserting unverified features.
const selectionQuestions: Record<string, string[]> = {
  'wire-rope-hoist': ['What rated load and lifting height does the job require?', 'What supply voltage, mounting arrangement and beam dimensions are available?'],
  'chain-block': ['What rated load and lift height are required?', 'Is manual or powered operation needed, and what suspension point is available?'],
  'electric-winch': ['What line pull and rope length does the application require?', 'What power supply and mounting space are available?'],
  'hand-winch': ['What line pull and rope length are required?', 'What mounting arrangement and handle clearance are available?'],
  'hydraulic-floor-crane': ['What load must be handled at the required boom reach?', 'What floor space and clearance are available for positioning?'],
  'hydraulic-scissor-lift-table': ['What platform load, size and working height are required?', 'Does the application need a mobile or stationary table?'],
  'manual-stacker': ['What pallet dimensions, load and lift height are required?', 'What aisle clearance and floor conditions are available?'],
  'hand-pallet-truck': ['What pallet dimensions and load must be handled?', 'What fork dimensions and aisle clearance does the site require?'],
  'manual-geared-trolley': ['What rated load and beam flange dimensions are required?', 'What clearance is available along the beam?'],
  'magnetic-lifter': ['What material, thickness and surface condition will the lifter handle?', 'What load dimensions and rated capacity are required?'],
  'motors-and-accessories': ['What model, mounting dimensions and duty does the application require?', 'What electrical supply and connection details need to be matched?'],
  'eot-crane': ['What span, rated load and lift height does the installation require?', 'What runway dimensions, headroom and site conditions need to be confirmed?'],
};

const categoryDescriptions: Record<string, string> = {
  'wire-rope-hoist': 'Wire rope hoists raise and lower loads using a rope wound on a drum. Check the lifting height, mounting arrangement and power supply against the installation requirements.',
  'chain-block': 'Chain blocks use a lifting chain to raise and lower loads. Compare the rated load, lift height, suspension and operating method when choosing a unit.',
  'electric-winch': 'Electric winches wind rope onto a drum for pulling applications. Confirm the line pull, rope specification, mounting and electrical supply for the intended use.',
  'hand-winch': 'Hand winches use a manually operated mechanism to wind rope onto a drum. Check the line pull, rope length and mounting arrangement for the application.',
  'hydraulic-floor-crane': 'Hydraulic floor cranes are used to position and lift loads in workshop settings. Check the load rating at the required boom reach and the space needed around the crane.',
  'hydraulic-scissor-lift-table': 'Scissor lift tables raise a platform for handling work at different heights. Compare platform size, rated load, working height and mobility with the task requirements.',
  'manual-stacker': 'Manual stackers are used to lift and position pallets. Check pallet compatibility, lift height, load rating and aisle clearance before selecting a model.',
  'hand-pallet-truck': 'Hand pallet trucks move pallets horizontally. Compare fork dimensions, pallet type, load rating and available aisle space.',
  'manual-geared-trolley': 'Geared trolleys move along a supporting beam. Confirm the rated load, beam flange dimensions and available clearance before ordering.',
  'magnetic-lifter': 'Magnetic lifters handle suitable ferromagnetic loads. Confirm material, surface condition, thickness and the applicable load rating before selection.',
  'motors-and-accessories': 'Match the motor or accessory to the existing equipment by checking the model, mounting dimensions and electrical requirements.',
  'eot-crane': 'EOT cranes travel on an overhead runway to move loads within a building. Selection depends on the rated load, span, lift height and runway dimensions.',
};

const categoryApplications: Record<string, string[]> = {
  'wire-rope-hoist': ['Overhead crane and monorail installations', 'Workshop lifting and positioning'],
  'chain-block': ['Workshop maintenance lifting', 'Suspended lifting at suitable support points'],
  'electric-winch': ['Equipment pulling and positioning', 'Recovery applications where the winch is rated for the task'],
  'hand-winch': ['Manual pulling and positioning', 'Applications without an electrical supply'],
  'hydraulic-floor-crane': ['Workshop equipment positioning', 'Engine and component handling within the rated configuration'],
  'hydraulic-scissor-lift-table': ['Height adjustment at workstations', 'Material transfer between handling heights'],
  'manual-stacker': ['Pallet positioning and stacking', 'Warehouse material handling'],
  'hand-pallet-truck': ['Horizontal pallet movement', 'Warehouse and dispatch handling'],
  'manual-geared-trolley': ['Beam-mounted load travel', 'Monorail lifting installations'],
  'magnetic-lifter': ['Handling suitable ferromagnetic materials', 'Positioning compatible steel workpieces'],
  'motors-and-accessories': ['Equipment maintenance and replacement', 'Matching components to existing machinery'],
  'eot-crane': ['Overhead material handling in industrial buildings', 'Workshop and production-area load movement'],
};

const categoryQuoteDetails: Record<string, string> = {
  'wire-rope-hoist': 'Confirm lift height, mounting and power requirements.',
  'chain-block': 'Confirm the required load, lift height and operating method.',
  'electric-winch': 'Ask about line pull, rope length and power supply.',
  'hand-winch': 'Ask about line pull, rope length and mounting.',
  'hydraulic-floor-crane': 'Confirm load, boom reach and workshop clearance.',
  'hydraulic-scissor-lift-table': 'Confirm platform size, load and working height.',
  'manual-stacker': 'Confirm pallet size, load and lift height.',
  'hand-pallet-truck': 'Confirm fork dimensions and pallet compatibility.',
  'manual-geared-trolley': 'Confirm beam dimensions and rated load.',
  'magnetic-lifter': 'Confirm material, load dimensions and surface condition.',
  'motors-and-accessories': 'Confirm the model, mounting and electrical requirements.',
};

const categoryGuidance: Record<string, string[]> = {
  'wire-rope-hoist': ['Match rated load and lift height to the planned lift.', 'Check mounting dimensions, headroom and the available electrical supply with the supplier.'],
  'chain-block': ['Compare the rated load and chain travel with the lifting task.', 'Check the suspension point and whether the application calls for manual or powered operation.'],
  'electric-winch': ['Compare the required line pull and rope length with the winch specification.', 'Confirm the mounting arrangement, electrical supply and intended use before ordering.'],
  'hand-winch': ['Check the required line pull and rope length.', 'Confirm the mounting arrangement and space needed to operate the handle.'],
  'hydraulic-floor-crane': ['Check the load rating at the boom reach required for the job.', 'Measure the available floor space and clearance around the load.'],
  'hydraulic-scissor-lift-table': ['Match platform dimensions and load rating to the material being handled.', 'Confirm the required working height and whether the table needs to move between stations.'],
  'manual-stacker': ['Check pallet dimensions, load rating and required lift height.', 'Compare the stacker dimensions with aisle and floor conditions.'],
  'hand-pallet-truck': ['Match fork dimensions to the pallet openings and load requirements.', 'Check aisle width and floor conditions along the intended route.'],
  'manual-geared-trolley': ['Check the rated load and beam flange dimensions together.', 'Confirm clearance along the beam and compatibility with the lifting equipment.'],
  'magnetic-lifter': ['Confirm the material, thickness and surface condition of the load.', 'Check the applicable load rating for the actual workpiece and lifting arrangement.'],
  'motors-and-accessories': ['Match the model and mounting dimensions to the existing equipment.', 'Confirm electrical requirements and connections before selecting a replacement.'],
  'eot-crane': ['Confirm rated load, span and lift height for the installation.', 'Review runway dimensions, headroom and site conditions with the supplier.'],
};

export function getSelectionGuidance(categorySlug: string): string[] {
  return categoryGuidance[categorySlug.toLowerCase().replace(/\s+/g, '-')] || [
    'Compare the listed model and dimensions with the application requirements.',
    'Confirm operating conditions and installation details with the supplier.',
  ];
}

const categoryLabels: Record<string, string> = {
  'wire-rope-hoist': 'Wire Rope Hoist', 'chain-block': 'Chain Block',
  'electric-winch': 'Electric Winch', 'hand-winch': 'Hand Winch',
  'hydraulic-floor-crane': 'Floor Crane', 'hydraulic-scissor-lift-table': 'Scissor Lift Table',
  'manual-stacker': 'Manual Stacker', 'hand-pallet-truck': 'Hand Pallet Truck',
  'manual-geared-trolley': 'Geared Trolley', 'magnetic-lifter': 'Magnetic Lifter',
  'motors-and-accessories': 'Motors & Accessories',
};

function suggestCategory(name: string): string | undefined {
  const core = sanitizeTradeIndiaText(name).split('|')[0].toLowerCase();
  if (/\bmagnetic lifter\b/.test(core)) return 'magnetic-lifter';
  if (/\b(?:crane|hoist|electric) motor\b|\bventilation fan\b/.test(core)) return 'motors-and-accessories';
  if (/\b(?:hydraulic )?floor crane\b/.test(core)) return 'hydraulic-floor-crane';
  if (/\bscissor lift table\b/.test(core)) return 'hydraulic-scissor-lift-table';
  if (/\b(?:hand|manual) pallet truck\b/.test(core)) return 'hand-pallet-truck';
  if (/\bmanual (?:pallet )?stacker\b|\b[hc] type manual stacker\b/.test(core)) return 'manual-stacker';
  if (/\bgeared trolley\b/.test(core)) return 'manual-geared-trolley';
  if (/\bchain (?:block|hoist)\b|\b(?:chain )?lever block\b/.test(core)) return 'chain-block';
  if (/\bwire rope hoist\b/.test(core)) return 'wire-rope-hoist';
  if (/\b(?:hand|manual) winch\b/.test(core)) return 'hand-winch';
  if (/\b(?:electric|jeep) winch\b/.test(core)) return 'electric-winch';
  return undefined;
}

export function getCategoryApplications(slug: string): string[] {
  return categoryApplications[slug.toLowerCase().replace(/\s+/g, '-')] || [];
}

export function getCategoryDescription(slug: string): string | undefined {
  return categoryDescriptions[slug.toLowerCase().replace(/\s+/g, '-')];
}

export function getSelectionQuestions(categorySlug: string): string[] {
  return selectionQuestions[categorySlug.toLowerCase().replace(/\s+/g, '-')] || [
    'What model, capacity and dimensions does your application require?',
    'What operating conditions and installation details should be confirmed?',
  ];
}

export function cleanProductName(value: string): string {
  return sanitizeTradeIndiaText(value)
    .split(/\s*\|\s*/)[0]
    .replace(/\s+by\s+Bala Enterprise(?:\s+India)?$/i, '')
    .replace(/\s*-\s*Color:\s*([^|,]+)$/i, ' ($1)')
    .replace(/\s*-\s*Feature:\s*([^|,]+)$/i, ' ($1)')
    .replace(/\s*-\s*(?:Belt Type|Crane Total Weight):.*$/i, '')
    .replace(/\s*-\s*Capacity:\s*(.*)$/i, (_, capacity: string) => {
      const clean = capacity.replace(/\b(ton|kg|lbs)\s+(?:tons?|tonnes?|kgs?|kilograms?|lbs?)\b/gi, '$1').trim();
      return /^\d+(?:\.\d+)?\s*(?:ton|kg|lbs)$/i.test(clean) ? ' (' + clean + ')' : '';
    })
    .replace(/\b(\d+(?:\.\d+)?)\s*(ton|kg|lbs)\s+(?:tons?|tonnes?|kgs?|kilograms?|lbs?)\b/gi, '$1 $2')
    .replace(/\s+/g, ' ').trim();
}

function normalizeCapacity(value: string): string {
  const cleaned = sanitizeTradeIndiaText(value)
    .replace(/\s*\((ton|kg|lbs|kn)\)$/i, '')
    .replace(/\b(ton|kg|lbs|kn)\s+(?:tons?|tonnes?|kgs?|kilograms?|lbs?)\b/gi, '$1')
    .trim();
  if (/^\d+(?:\.\d+)?\s*(?:ton|kg|lbs|kn)\s*(?:-|to|\/)\s*\d+(?:\.\d+)?\s*(?:ton|kg|lbs|kn)$/i.test(cleaned)) return cleaned;
  return /^\d+(?:\.\d+)?(?:\s*(?:-|to|\/)\s*\d+(?:\.\d+)?)?\s*(?:ton|kg|lbs|kn)$/i.test(cleaned)
    ? cleaned.replace(/(\d)(ton|kg|lbs|kn)$/i, '$1 $2') : '';
}

function capacityValue(value: string): number | undefined {
  const match = value.match(/^(\d+(?:\.\d+)?)\s*(ton|kg|lbs|kn)$/i);
  if (!match || match[2].toLowerCase() === 'kn') return undefined;
  const factor = ({ ton: 1000, kg: 1, lbs: 0.45359237 } as Record<string, number>)[match[2].toLowerCase()];
  return Number(match[1]) * factor;
}

function hasConflictingNamedCapacities(name: string): boolean {
  name = name.replace(/\s*-\s*Crane Total Weight:.*$/i, '');
  const matches = [...name.matchAll(/(\d+(?:\.\d+)?)\s*(ton(?:ne)?s?|kg|kgs|lbs?)\b/gi)];
  if (matches.length < 2) return false;
  const values = matches.map((match) => {
    const unit = match[2].toLowerCase();
    return Number(match[1]) * (unit.startsWith('ton') ? 1000 : unit.startsWith('lb') ? 0.45359237 : 1);
  });
  if (values.every((value) => Math.abs(value - values[0]) <= Math.max(value, values[0]) * 0.01)) return false;
  return !/\d\s*(?:ton(?:ne)?s?|kg|kgs|lbs?)\s*(?:to|-|\/)\s*\d/i.test(name);
}

export function buildProductSeoEnrichment(product: ProductLikeInput): ProductSeoEnrichment {
  const namedCapacityConflict = hasConflictingNamedCapacities(product.name);
  let cleanName = cleanProductName(product.name);
  if (namedCapacityConflict) {
    cleanName = cleanName.replace(/\b\d+(?:\.\d+)?\s*(?:ton(?:ne)?s?|kg|kgs|lbs?)\b/gi, '')
      .replace(/\s*[-,(]\s*\)?\s*$/g, '').replace(/\s+/g, ' ').trim();
  }
  const category = product.category && typeof product.category === 'object'
    ? product.category as { name?: string; slug?: string } : undefined;
  const currentCategory = (category?.slug || '').toLowerCase().replace(/\s+/g, '-');
  const suggestion = suggestCategory(product.name);
  const categoryConflict = Boolean(currentCategory && (
    (suggestion && suggestion !== currentCategory) ||
    (currentCategory === 'magnetic-lifter' && !/\bmagnetic\b/i.test(product.name))
  ));
  const contentCategory = categoryConflict ? suggestion || '' : currentCategory;
  const categoryName = sanitizeTradeIndiaText(
    (categoryConflict ? categoryLabels[contentCategory] : category?.name) || 'Industrial Equipment'
  );
  const rawSpecs = product.specifications instanceof Map
    ? Object.fromEntries(product.specifications.entries())
    : product.specifications && typeof product.specifications === 'object' ? product.specifications : {};
  const sanitizedSpecs = sanitizeSpecifications(rawSpecs, cleanName);
  const rawCapacity = product.capacity || sanitizedSpecs['Lifting Capacity'] ||
    sanitizedSpecs['Capacity'] || sanitizedSpecs['Load Capacity'] || '';
  const listedCapacity = normalizeCapacity(rawCapacity) ||
    normalizeCapacity(rawCapacity + ' ' + (product.capacityUnit || ''));
  const capacityName = product.name.replace(/\s*-\s*Crane Total Weight:.*$/i, '');
  const titleCapacity = normalizeCapacity(extractCapacityFromTitle(capacityName).capacity || '');
  const listedValue = capacityValue(listedCapacity);
  const titleValue = capacityValue(titleCapacity);
  const capacityConflict = namedCapacityConflict || (listedValue !== undefined && titleValue !== undefined &&
    Math.abs(listedValue - titleValue) > Math.max(listedValue, titleValue) * 0.01);
  if (capacityConflict) {
    cleanName = cleanName.replace(/\b\d+(?:\.\d+)?\s*(?:ton(?:ne)?s?|kg|kgs|lbs?)\b/gi, '')
      .replace(/\s*\(\s*\)/g, '').replace(/\s*[-,]\s*$/g, '').replace(/\s+/g, ' ').trim();
  }
  const capacityLabel = capacityConflict ? '' : listedCapacity || titleCapacity;
  const powerSource = sanitizeTradeIndiaText(product.powerSource || sanitizedSpecs['Power Source'] ||
    sanitizedSpecs['Power Supply'] || sanitizedSpecs['Voltage'] || sanitizedSpecs['Operation'] || '');
  const usageApplication = sanitizeTradeIndiaText(product.usageApplication ||
    sanitizedSpecs['Usage'] || sanitizedSpecs['Application'] || '');
  const minOrderQuantity = sanitizeTradeIndiaText(product.minOrderQuantity ||
    sanitizedSpecs['Minimum Order Quantity'] || sanitizedSpecs['MOQ'] || 'Confirm with sales');
  const deliveryLabel = product.leadTimeDays && product.leadTimeDays > 0
    ? product.leadTimeDays + ' days' : sanitizeTradeIndiaText(sanitizedSpecs['Delivery Time'] || 'Confirm with sales');
  const availabilityLabel = ({
    in_stock: 'In stock', out_of_stock: 'Out of stock', made_to_order: 'Made to order',
  } as Record<string, string>)[product.availabilityStatus || ''] || 'Confirm with sales';
  const nameContainsCapacity = capacityLabel && cleanName.toLowerCase().replace(/\s/g, '')
    .includes(capacityLabel.toLowerCase().replace(/\s/g, ''));
  const reference = capacityConflict ? product.slug.match(/-(\d{5,15})$/)?.[1] : undefined;
  const h1 = (!capacityConflict && sanitizeTradeIndiaText(product.h1)) || cleanName +
    (capacityLabel && !nameContainsCapacity ? ' (' + capacityLabel + ')' : '') +
    (reference ? ' (Ref. ' + reference + ')' : '');
  const primaryKeyword = sanitizeTradeIndiaText(product.primaryKeyword) || cleanName.toLowerCase();
  const supportingKeywords = (product.supportingKeywords || []).map((value) => sanitizeTradeIndiaText(value)).filter(Boolean);
  const preferredTitle = cleanProductName(product.seoTitle || '').replace(/\s*\|\s*Bala Enterprise(?: India)?$/i, '');
  const titleMatchesName = preferredTitle && cleanName.toLowerCase().includes(preferredTitle.toLowerCase());
  const seoTitle = capacityConflict || titleMatchesName || !preferredTitle || /heavy-duty|starting around|…/i.test(preferredTitle)
    ? h1 : preferredTitle;
  const preferredDescription = sanitizeTradeIndiaText(product.seoDescription);
  const oldTemplate = /^(buy heavy-duty|buy .* from Bala Enterprise, Bhavnagar\. Starting)/i.test(preferredDescription);
  const capacityPhrase = capacityLabel ? ' Listed capacity: ' + capacityLabel + '.' : '';
  const quoteDetails = categoryQuoteDetails[contentCategory] ||
    'Confirm the specifications for your application.';
  const shortBase = cleanName.split(' - ')[0];
  const shortBaseHasCapacity = capacityLabel && shortBase.toLowerCase().replace(/\s/g, '')
    .includes(capacityLabel.toLowerCase().replace(/\s/g, ''));
  const shortName = h1.length > 65
    ? trimMetaText(shortBase, 75) + (capacityLabel && !shortBaseHasCapacity ? ' (' + capacityLabel + ')' : '') +
      (reference ? ' (Ref. ' + reference + ')' : '') : h1;
  const detailedDescription = shortName + ' from Bala Enterprise, Bhavnagar. ' + quoteDetails + ' Request a quote.';
  const fallbackDescription = detailedDescription.length <= 155 ? detailedDescription
    : shortName + ' from Bala Enterprise, Bhavnagar. Request specifications and a quote.';
  const seoDescription = !capacityConflict && !categoryConflict && !oldTemplate && preferredDescription.length >= 45 &&
    preferredDescription.length <= 160 && !/…|\bnne\b/i.test(preferredDescription)
    ? preferredDescription : trimMetaText(fallbackDescription, 155);
  const categoryDescription = getCategoryDescription(contentCategory);
  const fallbackAnswer = h1 + ' is listed in our ' + categoryName.toLowerCase() +
    ' range.' + capacityPhrase + (powerSource ? ' Listed operation: ' + powerSource + '.' : '') +
    ' Contact Bala Enterprise to confirm the configuration and price.';
  const customAnswer = sanitizeTradeIndiaText(product.aeoAnswer);
  const aeoAnswer = customAnswer.length >= 40 ? customAnswer : fallbackAnswer;
  const boilerplate = /manufactured and supplied by Bala Enterprise|features high durability|smooth performance under industrial operating conditions/i;
  const rawIntro = sanitizeTradeIndiaText(product.shortIntro || product.shortDescription || '');
  const shortIntro = rawIntro.length >= 60 && !boilerplate.test(rawIntro) ? rawIntro : fallbackAnswer;
  const rawDescription = sanitizeTradeIndiaText(product.fullDescription || '', true);
  const overviewParagraphs = rawDescription.length >= 100 && !boilerplate.test(rawDescription)
    ? rawDescription.split(/\n+/).filter(Boolean)
    : [
      h1 + ' is listed by Bala Enterprise in Bhavnagar, Gujarat.' +
        (product.modelNumber ? ' Model: ' + product.modelNumber + '.' : '') + capacityPhrase,
      categoryDescription || 'Compare the listed technical details with your site requirements.',
      'Share your required configuration, quantity and delivery location when requesting a quotation.',
    ];
  const indiaMartAttributes = [
    { label: 'Category', value: categoryName },
    ...(product.modelNumber ? [{ label: 'Model No.', value: product.modelNumber }] : []),
    ...(capacityLabel ? [{ label: 'Rated Capacity', value: capacityLabel }] : []),
    ...(powerSource ? [{ label: 'Power / Drive', value: powerSource }] : []),
    ...(product.minOrderQuantity || sanitizedSpecs['MOQ'] || sanitizedSpecs['Minimum Order Quantity']
      ? [{ label: 'Minimum Order Qty', value: minOrderQuantity }] : []),
    ...(product.availabilityStatus && product.availabilityStatus !== 'on_request'
      ? [{ label: 'Availability', value: availabilityLabel }] : []),
    ...(product.leadTimeDays || sanitizedSpecs['Delivery Time'] ? [{ label: 'Dispatch Time', value: deliveryLabel }] : []),
    ...(product.warrantyMonths !== undefined ? [{ label: 'Warranty', value: product.warrantyMonths + ' Months' }]
      : sanitizedSpecs['Warranty'] ? [{ label: 'Warranty', value: sanitizedSpecs['Warranty'] }] : []),
  ];
  const technicalSpecs: Array<[string, string]> = Object.entries(sanitizedSpecs).filter(([key, value]) => {
    if (/^(payment terms|sample policy|shipping type|pkg box|main domestic market|supply ability|packaging details|delivery time|minimum order quantity|moq)/i.test(key)) return false;
    if (/capacity/i.test(key) && (!normalizeCapacity(value) || capacityConflict)) return false;
    if (/chain block/i.test(cleanName) && !/wire rope/i.test(cleanName) && /^(drum capacity|wire rope diameter|rope diameter)$/i.test(key)) return false;
    return true;
  });
  if (capacityLabel && !technicalSpecs.some(([key]) => /^(capacity|lifting capacity|load capacity)$/i.test(key))) {
    technicalSpecs.unshift(['Rated Capacity', capacityLabel]);
  }
  if (powerSource && !technicalSpecs.some(([key]) => /^(power source|power supply|voltage|operation)$/i.test(key))) {
    technicalSpecs.push(['Power / Drive', powerSource]);
  }
  if (product.span) technicalSpecs.push(['Span / Width', product.span]);
  const applications = product.applications?.filter(Boolean).length
    ? product.applications.filter(Boolean) : usageApplication ? [usageApplication] : [];
  const selectionQuestions = getSelectionQuestions(contentCategory);
  const faqs = product.faqs?.length ? product.faqs : [
    {
      question: 'How can I get a quote for ' + h1 + '?',
      answer: 'Use the enquiry form or contact Bala Enterprise with the required quantity, specifications and delivery location.',
    },
    {
      question: 'What should I confirm before ordering ' + h1 + '?',
      answer: getSelectionGuidance(contentCategory).join(' '),
    },
  ];
  return {
    cleanName, capacityLabel, capacityConflict, categoryConflict, suggestedCategory: suggestion || '',
    h1, primaryKeyword, supportingKeywords, seoTitle, seoDescription,
    aeoAnswer, shortIntro, overviewParagraphs, sanitizedSpecs, technicalSpecs, indiaMartAttributes,
    applications, faqs, powerSource, usageApplication, minOrderQuantity, deliveryLabel,
    availabilityLabel, selectionQuestions,
  };
}

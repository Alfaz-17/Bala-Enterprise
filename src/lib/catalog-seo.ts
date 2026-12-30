import {
  cleanCapacityValue,
  sanitizeSpecifications,
  sanitizeTradeIndiaText,
} from './tradeindia-utils';
import { trimMetaText } from './seo';
import { generateAlternateModelCodes } from './search-utils';

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface IndiaMartAttribute {
  label: string;
  value: string;
}

export interface CategorySeoProfile {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  h1: string;
  intro: string;
  buyingGuide: string[];
  applications: string[];
  keySpecs: Record<string, string>;
  faqs: FaqEntry[];
}

export interface ProductLikeInput {
  _id?: unknown;
  name: string;
  slug: string;
  modelNumber?: string;
  capacity?: string;
  capacityUnit?: string;
  span?: string;
  specifications?: Record<string, unknown>;
  priceMin?: number;
  priceMax?: number;
  priceDisplay?: string;
  shortDescription?: string;
  fullDescription?: string;
  seoTitle?: string;
  seoDescription?: string;
  primaryKeyword?: string;
  supportingKeywords?: string[];
  h1?: string;
  aeoAnswer?: string;
  shortIntro?: string;
  applications?: string[];
  faqs?: FaqEntry[];
  videoUrl?: string;
  brand?: string;
  manufacturerType?: 'manufactured' | 'supplied' | string;
  availabilityStatus?: 'made_to_order' | 'on_request' | 'in_stock' | 'out_of_stock' | string;
  leadTimeDays?: number;
  warrantyMonths?: number;
  minOrderQuantity?: string;
  originCountry?: string;
  packagingType?: string;
  usageApplication?: string;
  powerSource?: string;
  supplyAbility?: string;
  category?: { name?: string; slug?: string } | unknown;
}

export interface ProductSeoEnrichment {
  cleanName: string;
  capacityLabel: string;
  h1: string;
  primaryKeyword: string;
  supportingKeywords: string[];
  seoTitle: string;
  seoDescription: string;
  aeoAnswer: string;
  shortIntro: string;
  overviewParagraphs: string[];
  sanitizedSpecs: Record<string, string>;
  technicalSpecs: Array<[string, string]>;
  indiaMartAttributes: IndiaMartAttribute[];
  applications: string[];
  faqs: FaqEntry[];
  powerSource: string;
  usageApplication: string;
  minOrderQuantity: string;
  deliveryLabel: string;
  availabilityLabel: string;
}

const COMMERCIAL_DUPLICATE_SPEC_KEYS = new Set([
  'capacity',
  'lifting capacity',
  'load capacity',
  'power source',
  'power supply',
  'operation',
  'minimum order quantity',
  'moq',
  'delivery time',
  'lead time',
  'availability',
  'supply ability',
  'packaging details',
  'packaging type',
  'usage',
  'usage/application',
  'application',
  'model no',
  'model number',
  'place of origin',
  'country of origin',
]);

export function extractYouTubeEmbedUrl(rawUrl?: string): {
  embedUrl: string;
  videoId: string;
  thumbnailUrl: string;
} | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (!match) return null;
  const videoId = match[1];
  return {
    videoId,
    embedUrl: `https://www.youtube.com/embed/${videoId}`,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export const CATEGORY_SEO_PROFILES: Record<string, CategorySeoProfile> = {
  'wire-rope-hoist': {
    slug: 'wire-rope-hoist',
    seoTitle: 'Wire Rope Hoist Price India & Manufacturer',
    seoDescription:
      'Shop CD1, PA mini & electric hoist equipment (200 kg to 5 Ton). Wire rope hoists for EOT cranes with GST billing & pan-India dispatch from Bhavnagar.',
    h1: 'Electric Wire Rope Hoists & Hoist Equipment',
    intro:
      'Bala Enterprise supplies heavy-duty CD1 wire rope hoists, compact PA-series 220V mini hoists, and multi-function hoist equipment engineered for continuous EOT crane, GIDC workshop, and warehouse lifting. Available in capacities from 200 kg up to 5 Ton with reliable electromagnetic fail-safe brakes and copper-wound motors.\n\nWhether you need a portable single-phase 220V mini electric hoist for floor-to-floor shifting or a 415V three-phase CD1 trolley hoist for EOT monorail girders, our Bhavnagar team confirms hook travel, speed, beam flange size, and crane/hoist price with full GST tax invoicing.',
    buyingGuide: [
      'Select rated working load (SWL) at least 20-25% above your heaviest daily lift rather than operating continuously at maximum rating.',
      'Choose 220V single-phase PA mini or multi-function hoists for light fabrication floors, and 415V three-phase CD1 wire rope hoists for heavy EOT/I-beam duty.',
      'Verify required lifting height (6m, 9m, 12m, or double-hook half height) and minimum headroom between hook throat and monorail beam.',
      'Confirm trolley wheel flange width (ISMB beam compatibility) and pendant cable drop length for comfortable ground operator control.',
    ],
    applications: [
      'Overhead EOT crane girders and monorail I-beam workshops',
      'Machine shops, die-loading, and CNC component handling',
      'Alang marine engineering and ship-repair fabrication yards',
      'Multi-storey warehouse goods lifting and builder staging',
      'Steel fabrication, foundry, and GIDC manufacturing bays',
    ],
    keySpecs: {
      'Capacity Range': '200 kg to 5 Ton',
      'Power Supply': '220V Single Phase / 415V Three Phase AC',
      'Safety Features': 'Electromagnetic Fail-Safe Brake & Limit Switch',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice (18% Input Tax Credit)',
    },
    faqs: [
      {
        question: 'What is the difference between a PA mini electric hoist and a CD1 wire rope hoist?',
        answer:
          'PA mini hoists typically run on 220V single-phase power for lighter intermittent loads (200 kg to 2000 kg), while CD1 electric wire rope hoists operate on 415V three-phase supply with heavy cast-iron drums and motorized trolleys built for demanding overhead factory beams.',
      },
      {
        question: 'Do single-hook and double-hook capacities work the same way on PA hoists?',
        answer:
          'On double-line (pulley block) configuration, rated capacity doubles while lifting speed and vertical lift height halve compared to single-line operation. Always verify single-fall vs double-fall ratings before rigging.',
      },
      {
        question: 'Are spare wire ropes, pendant switches, and brake parts available?',
        answer:
          'Yes, our team supplies compatible steel wire ropes, limit switches, remote pendant controls, and service assistance for models supplied from our Bhavnagar facility.',
      },
      {
        question: 'How fast do you dispatch electric hoists across Gujarat and India?',
        answer:
          'Standard ready-stock models typically dispatch within 2 to 7 working days from Bhavnagar with full GST billing and insured transporter Lorry Receipt (LR) tracking.',
      },
    ],
  },
  'chain-block': {
    slug: 'chain-block',
    seoTitle: 'Chain Block & Electric Chain Hoist Price',
    seoDescription:
      'Compare manual V/T chain blocks and DHS/HHBB electric chain hoists (1 Ton to 5 Ton). Heavy alloy load chain, GST invoice & fast India shipping.',
    h1: 'Chain Blocks & Electric Chain Hoists',
    intro:
      'Engineered for positive load control in maintenance bays, erection sites, and production lines, Bala Enterprise offers manual spur-geared V/T chain pulley blocks alongside DHS and HHBB electric chain hoists from 1 Ton to 5 Ton capacity.\n\nEach unit utilizes hardened alloy steel load chains, drop-forged swivel safety hooks, and dual-pawl or electromagnetic braking for slip-free vertical holding. Contact our sales desk for single-phase, three-phase, or manual chain block availability and custom chain falls.',
    buyingGuide: [
      'Decide between manual V/T hand-chain pulley blocks (for power-free rigging & infrequent lifts) vs electric DHS/HHBB chain hoists (for repetitive production cycles).',
      'Check standard lift height (typically 3m to 6m) and order extended load chain lengths upfront if lifting from deep pits or tall gantries.',
      'For compact, low-headroom spaces near ceilings, evaluate short-headroom electric chain hoists with push or motorized beam trolleys.',
      'Confirm 440V/415V three-phase voltage availability and overload clutch or upper/lower limit stops for electric models.',
    ],
    applications: [
      'Heavy machinery erection, plant shutdowns, and rigging crews',
      'Engine room & workshop maintenance cranes',
      'Boiler, compressor, and pump alignment over shop floors',
      'Port, ship-repair, and GIDC structural steel fabrication',
      'Warehouses and dispatch docks requiring compact overhead lifting',
    ],
    keySpecs: {
      'Capacity Range': '1 Ton, 2 Ton, 3 Ton, 5 Ton & Custom',
      'Operation Modes': 'Manual Hand Chain (V/T) & Electric (DHS / HHBB)',
      'Load Chain': 'Grade-80 Hardened Alloy Steel Chain',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice Eligible',
    },
    faqs: [
      {
        question: 'When should I choose a V/T manual chain block instead of an electric chain hoist?',
        answer:
          'Manual V/T chain blocks are ideal for field rigging, outdoor maintenance, or infrequent lifts where 3-phase power is unavailable. Electric DHS or HHBB chain hoists drastically speed up repetitive factory production lifts.',
      },
      {
        question: 'What is the difference between DHS and HHBB electric chain hoists?',
        answer:
          'DHS models are compact vertical electric chain blocks suited to medium-duty shop lifts, whereas HHBB industrial electric chain hoists use reinforced gearboxes, chain bags, and heavy-duty motors engineered for frequent factory cycles.',
      },
      {
        question: 'Can I pair a chain block with a geared beam trolley?',
        answer:
          'Yes, any 1 Ton to 5 Ton manual or electric chain block can be suspended onto our manual geared trolleys sized to your I-beam flange width.',
      },
      {
        question: 'Do you provide GST bills for industrial procurement?',
        answer:
          'Yes, every order includes an official GST invoice for 100% input tax credit along with prompt pan-India road transport from Bhavnagar.',
      },
    ],
  },
  'manual-stacker': {
    slug: 'manual-stacker',
    seoTitle: 'Manual Hydraulic Stacker & Hand Lift',
    seoDescription:
      'Heavy-duty manual hydraulic stackers and hand lift machines (1 Ton to 2 Ton) for pallet loading and rack stacking. Adjustable forks & pan-India dispatch.',
    h1: 'Hydraulic Manual Stackers & Hand Lift Machines',
    intro:
      'Manual hydraulic stackers (widely used as industrial hand lift machines) from Bala Enterprise deliver cost-effective vertical stacking without batteries or charging infrastructure. Built with reinforced C-channel steel masts, smooth-action hydraulic hand/foot pumps, and lockable polyurethane or nylon steering wheels.\n\nIdeal for Indian godowns, die-handling in plastic/metal moulding shops, and truck loading bays where compact material handling products and zero-emission operation are preferred.',
    buyingGuide: [
      'Verify both maximum lift height (typically 1.6m, 2.5m, or 3m) and collapsed mast height to ensure clearance through factory doors.',
      'Confirm load center weight and fork length matching your Euro, wooden, or closed-bottom plastic pallets (straddle-leg stackers are needed for closed pallets).',
      'Check shop floor surface condition: nylon wheels roll lightly on smooth concrete while PU wheels protect epoxy floors and absorb vibration.',
      'Inspect hydraulic overload bypass valve and manual foot-brake locks on swivel castors for safe operator control under load.',
    ],
    applications: [
      'Warehouse pallet racking up to 1.6m - 3.0m levels',
      'Injection moulding die and press tool loading onto machines',
      'Chemical drum and drum-pallet handling in store rooms',
      'Commercial truck loading & unloading without fixed dock levelers',
      'Pharma, food packaging, and clean-room indoor storage aisles',
    ],
    keySpecs: {
      'Capacity Range': '1 Ton to 2 Ton (1000 kg - 2000 kg)',
      'Lift Height': '1600 mm to 3000 mm',
      'Pump Type': 'Dual Foot & Hand Hydraulic Pump',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Invoice Available',
    },
    faqs: [
      {
        question: 'Can a standard manual hydraulic stacker lift closed-bottom pallets?',
        answer:
          'Standard fixed-leg manual stackers slide directly under open-bottom single-deck pallets. For closed double-deck wooden or plastic pallets, ask our sales team for wide straddle-leg configurations.',
      },
      {
        question: 'How high can a manual stacker lift pallets safely?',
        answer:
          'Standard single-mast models lift up to 1.6 meters, while telescopic double-mast configurations handle 2.5 to 3.0 meters with derated capacity at full elevation.',
      },
      {
        question: 'What maintenance does a hydraulic stacker require?',
        answer:
          'Keep clean hydraulic oil topped up, lubricate lift chains and wheel bearings periodically, and bleed air if lifting feels spongy.',
      },
    ],
  },
  'hand-pallet-truck': {
    slug: 'hand-pallet-truck',
    seoTitle: 'Hand Pallet Truck & Hand Lift Price',
    seoDescription:
      'Buy 2.5 Ton & 3 Ton heavy-duty hydraulic hand pallet trucks and hand lift jacks in India. PU/Nylon wheels & leak-proof pump by Bala Enterprise.',
    h1: 'Hydraulic Hand Pallet Trucks (Hand Lift Jacks)',
    intro:
      'Built for relentless daily horizontal movement across warehouses, factories, and loading docks, Bala Enterprise hand pallet trucks—one of India’s most trusted manual hand lift material handling products—combine high-strength folded steel forks with integrated cast hydraulic pumps and ergonomic 3-position trigger handles.\n\nOur 2500 kg and 3000 kg pallet jacks glide smoothly on tandem load rollers and entry/exit guide rollers, protecting pallet slats and minimizing operator pulling fatigue.',
    buyingGuide: [
      'Match fork outer width (550 mm narrow for Euro pallets vs 685 mm wide for standard industrial Indian pallets) and 1150 mm fork length.',
      'Select polyurethane (PU) rollers for smooth epoxy/quiet indoor floors, or heavy-duty Nylon wheels for rough concrete and cold/wet environments.',
      'Check minimum lowered fork height (typically 75-85 mm) if sliding under low-profile or damaged wooden pallets.',
      'Look for reinforced fork tips with entry rollers and easily replaceable grease nipples on pivot joints.',
    ],
    applications: [
      'Dispatch bays, container stuffing, and godown staging',
      'FMCG, textile, chemical, and automotive parts warehouses',
      'GIDC manufacturing floor raw-material movement',
      'Cold storage and retail bulk distribution centers',
      'Loading dock transfers paired with hydraulic scissor tables',
    ],
    keySpecs: {
      'Rated Capacity': '2500 kg (2.5 Ton) / 3000 kg (3 Ton)',
      'Fork Dimensions': '550 x 1150 mm or 685 x 1150 mm',
      'Wheel Options': 'Polyurethane (PU) or Heavy Nylon',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice Included',
    },
    faqs: [
      {
        question: 'Should I choose 550 mm or 685 mm fork width on a hand pallet truck?',
        answer:
          '550 x 1150 mm works best with 800 x 1200 mm Euro pallets and narrow aisles, while 685 x 1150 mm offers wider stability for standard 1000 x 1200 mm industrial pallets.',
      },
      {
        question: 'Are PU wheels better than Nylon wheels?',
        answer:
          'PU (Polyurethane) wheels are quieter and protect painted or epoxy factory floors, while Nylon wheels resist abrasion and offer lower rolling resistance under full 2.5 Ton loads.',
      },
      {
        question: 'What is the minimum order quantity and delivery lead time?',
        answer:
          'Minimum order quantity is 1 unit. Ready models generally ship from Bhavnagar within 2 to 5 working days across India.',
      },
    ],
  },
  'manual-geared-trolley': {
    slug: 'manual-geared-trolley',
    seoTitle: 'Geared Trolley & Monorail Trolley Price',
    seoDescription:
      'Industrial manual geared & push beam trolleys (1 Ton to 5 Ton) for I-beams & H-beams. Adjustable spacer washers & smooth precision bearings.',
    h1: 'Manual Geared & Traveling Beam Trolleys',
    intro:
      'Manual geared trolleys allow precise horizontal traversal of suspended chain blocks and wire rope hoists along overhead ISMB / I-beam or H-beam tracks. By pulling the endless hand chain, operators position heavy loads accurately with controlled speed and minimal effort.\n\nEach trolley includes threaded suspension shafts and calibrated spacer washers so you can adapt flange width quickly on-site without specialized machining.',
    buyingGuide: [
      'Measure exact I-beam / H-beam bottom flange width (e.g., 75-125 mm, 100-150 mm, or wider) to guarantee smooth flange clearance.',
      'Choose a geared trolley when loads exceed 1 Ton or require precise spot positioning over machine beds, rather than a manual push trolley.',
      'Verify curve radius if your monorail overhead track includes bends or switches.',
      'Inspect sealed ball-bearing trolley wheels and anti-drop side plates designed to stay captive on the beam.',
    ],
    applications: [
      'Overhead monorail I-beam tracks supporting manual or electric chain blocks',
      'Jib crane booms and mobile gantry crane A-frames',
      'Precision alignment over lathes, milling machines, and presses',
      'Shipyard workshops and pump/valve maintenance bays',
      'Steel stockyards and GIDC fabrication lines',
    ],
    keySpecs: {
      'Capacity Range': '1 Ton, 2 Ton, 3 Ton, 5 Ton',
      'Beam Adjustment': '75 mm - 150 mm+ (Via Spacer Washers)',
      'Drive Type': 'Hand Chain Geared Traversal',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice Eligible',
    },
    faqs: [
      {
        question: 'How does one manual geared trolley fit different I-beam sizes?',
        answer:
          'Spacer washers stacked on the main threaded load pin can be shifted inside or outside the side plates to adjust wheel spacing to match standard ISMB flange widths.',
      },
      {
        question: 'Does the hand chain drop length come customized?',
        answer:
          'Standard trolleys supply a 3-meter hand chain drop; longer drops can be supplied on request for high overhead monorail beams.',
      },
      {
        question: 'Can a geared trolley be mounted on an existing manual chain block?',
        answer:
          'Yes, our geared trolleys feature a central suspension clevis designed to accept the top hook of standard V/T chain blocks and electric hoists.',
      },
    ],
  },
  'hydraulic-scissor-lift-table': {
    slug: 'hydraulic-scissor-lift-table',
    seoTitle: 'Hydraulic Scissor Lift Table Price India',
    seoDescription:
      'Portable & stationary hydraulic scissor lift tables (500 kg to 2000 kg) with foot pump & safety locks. Improve ergonomics & die loading efficiency.',
    h1: 'Hydraulic Scissor Lift Tables',
    intro:
      'Bala Enterprise hydraulic scissor lift tables transform shop-floor ergonomics by effortlessly raising dies, cartons, and heavy assemblies to comfortable working heights. Available in portable foot-pumped wheeled carts and stationary heavy-duty configurations.\n\nConstructed with heavy pinch-resistant scissor arms, chrome-plated hydraulic rams, overload bypass valves, and controlled lowering triggers.',
    buyingGuide: [
      'Confirm tabletop dimensions (length x width), minimum lowered height, and maximum raised working elevation.',
      'Check rated capacity against both concentrated die weights and uniformly distributed pallet loads.',
      'Ensure locking swivel castors with wheel guards and mechanical maintenance support chocks are used before servicing.',
      'Select single-scissor tables for heavy everyday assembly heights or double-scissor lifts when tall vertical reach is required on a short wheelbase.',
    ],
    applications: [
      'Tool-room die changing on injection moulding and stamping presses',
      'Workstation height adjustment along assembly conveyors',
      'Packaging, palletizing, and inspection bench workflows',
      'Material feeding into CNC machining centers and shears',
      'Warehouse order picking and vehicle tailgate transfers',
    ],
    keySpecs: {
      'Capacity Range': '300 kg, 500 kg, 1000 kg, 2000 kg',
      'Operation': 'Hydraulic Foot Pump / Electric Electro-Hydraulic Option',
      'Safety': 'Overload Relief Valve & Swivel Brake Castors',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice Eligible',
    },
    faqs: [
      {
        question: 'Can portable hydraulic scissor lift tables handle concentrated mould dies?',
        answer:
          'Yes, provided the die weight remains within rated SWL and is centered on the steel platform deck. Reinforced thick-plate tops are built for tool-room transfers.',
      },
      {
        question: 'How is lowering speed controlled safely?',
        answer:
          'A precision hand-lever release valve regulates hydraulic return flow for smooth, controlled lowering even under maximum load.',
      },
      {
        question: 'Are custom platform sizes or AC power-pack models available?',
        answer:
          'Yes, share your required platform dimensions, closed height, and maximum lift height with our team for a custom quotation.',
      },
    ],
  },
  'hydraulic-floor-crane': {
    slug: 'hydraulic-floor-crane',
    seoTitle: 'Hydraulic Floor Crane & Hand Crane',
    seoDescription:
      'Mobile hydraulic shop floor cranes and manual hand cranes (500 kg to 2 Ton) with 4-position telescopic boom & foldable legs. Ready stock & India dispatch.',
    h1: 'Mobile Hydraulic Floor Cranes & Hand Cranes',
    intro:
      'Mobile hydraulic floor cranes (also known as portable shop cranes or manual hand cranes) from Bala Enterprise allow one technician to lift engines, motors, gearboxes, and heavy components wherever overhead EOT cranes cannot reach. Featuring multi-position telescopic jibs, forged swivel crane hooks, and compact manoeuvrable chassis legs.\n\nIdeal for automotive garages, pump repair workshops, maintenance contractors, and machinery assembly floors needing reliable crane equipment at an economical workshop crane price.',
    buyingGuide: [
      'Check capacity derating across telescopic boom extensions — full rated capacity applies at the shortest boom hole and drops as reach extends.',
      'Measure under-machine clearance against straddle leg height and inner wheel width so the base rolls beneath pallets or machine frames.',
      'Decide between foldable storage legs (saves floor space) vs heavy rigid counterbalanced legs where under-clearance is tight.',
      'Verify boom maximum hook height plus sling length exceeds the required lift height.',
    ],
    applications: [
      'Automotive engine pulling and commercial gearbox overhauls',
      'Industrial pump, compressor, and electric motor workshop lifting',
      'Machine bed loading where overhead EOT girders do not reach',
      'Agricultural equipment and diesel generator maintenance',
      'Alang marine component servicing and fabrication bays',
    ],
    keySpecs: {
      'Capacity Range': '500 kg, 1 Ton, 2 Ton',
      'Boom Extension': '4-Position Telescopic Jib Boom',
      'Mobility': 'Heavy Castors with Safety Rear Brakes',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice Eligible',
    },
    faqs: [
      {
        question: 'Why does rated lifting capacity change when extending a floor crane boom?',
        answer:
          'Longer boom reach increases leverage moment on the hydraulic ram and chassis legs. Always match the pin setting (e.g., 2 Ton, 1.5 Ton, 1 Ton, 0.5 Ton) with your actual load before lifting.',
      },
      {
        question: 'Can a hydraulic floor crane fold for compact workshop storage?',
        answer:
          'Foldable shop crane models allow the front base legs to fold upright quickly, freeing up valuable workshop floor space between jobs.',
      },
      {
        question: 'Do you ship floor cranes across India outside Gujarat?',
        answer:
          'Yes, cranes are securely packed in knockdown or semi-assembled crates and dispatched across India via major industrial transporters.',
      },
    ],
  },
  'electric-winch': {
    slug: 'electric-winch',
    seoTitle: 'Electric Winch & Hoist Winch Price',
    seoDescription:
      'Industrial KCD hoist winches, clutch construction winches & 12V truck/Jeep recovery winches (500 kg to 6 Ton+). 220V/415V/12V options & fast quote.',
    h1: 'Electric Winches, Hoist Winches & Recovery Winches',
    intro:
      'Bala Enterprise manufactures and supplies KCD single/three-phase construction hoist winches, long-spool clutch winches, and high-torque 12V DC recovery winches for Jeeps and utility trucks covering capacities from 500 kg up to 13,500 lbs (6.1 Ton).\n\nEngineered for steep construction hoists, horizontal hauling, marine slipway pulling, off-road vehicle recovery, and tall multi-floor material lifting with long wire-rope drum storage.',
    buyingGuide: [
      'Separate horizontal pulling force from vertical dead-load lifting capacity — vertical hoisting puts maximum static stress on gearbox and brake.',
      'Select voltage matching site power: 220V Single Phase or 415V Three Phase for KCD/clutch site winches, vs 12V DC battery winches for recovery trucks & jeeps.',
      'Specify total wire rope length and drum diameter needed (30m standard on KCD vs up to 500m on long-spool clutch winches).',
      'Inspect electromagnetic braking and wired/wireless remote control options before tower or scaffolding installation.',
    ],
    applications: [
      'Multi-storey construction material hoisting (monkey crane / builder hoists)',
      'Industrial horizontal pulling, furnace & kiln door hauling',
      'Off-road 4x4 Jeep, SUV, and breakdown recovery truck mounting',
      'Marine dockyard, barge mooring, and Alang ship-yard pulling',
      'Deep shaft and long-span cable/pipe pulling projects',
    ],
    keySpecs: {
      'Capacity Range': '500 kg to 2000 kg (KCD) / Up to 13,500 lbs (12V Jeep)',
      'Power Options': '220V AC / 415V 3-Phase / 12V DC Battery',
      'Wire Rope Length': '15m to 500m Spooling (Model Dependent)',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice Eligible',
    },
    faqs: [
      {
        question: 'What is the difference between a 220V KCD winch and a 440V/415V KCD winch?',
        answer:
          '220V single-phase KCD winches plug into standard residential or site 1-phase outlets for flexible construction sites, while 415V three-phase winches deliver cooler continuous duty and higher lifting torque in factories.',
      },
      {
        question: 'How is a Clutch Winch different from a standard KCD winch?',
        answer:
          'Clutch winches incorporate a manual clutch disengagement drum holding long wire ropes (such as 100m to 500m), enabling rapid line pay-out and long-distance pulling.',
      },
      {
        question: 'Are 12V Jeep recovery winches waterproofed for off-road recovery?',
        answer:
          '12V DC Jeep winches (4500 lbs to 13500 lbs) use heavy sealed solenoids, remote pendants, and multi-stage planetary gearboxes engineered for rugged field recovery.',
      },
    ],
  },
  'hand-winch': {
    slug: 'hand-winch',
    seoTitle: 'Manual Hand Winch & JSW Winch Price India',
    seoDescription:
      'Self-locking JSW worm-gear and brake hand winches (500 kg, 1200-2600 lbs, 1 Ton & 2 Ton). Heavy steel frame, smooth cranking & GST billing.',
    h1: 'Manual Hand Winches & Self-Locking Winches',
    intro:
      'Reliable wherever electric power is unsafe or unavailable, manual hand winches and JSW worm-gear winches provide automatic load-holding braking and mechanical crank advantage from 500 kg (1200 lbs) up to 2 Ton capacity.\n\nIdeal for boat trailers, wellhead rigs, manual conveyor tensioning, agricultural hauling, and portable maintenance mounts.',
    buyingGuide: [
      'Choose worm-gear (JSW series) hand winches for positive self-locking load hold and slower, safer controlled lowering.',
      'Check horizontal pulling rating vs true vertical lifting load — apply an extra safety factor when lifting suspended loads.',
      'Verify drum steel wire rope capacity (typically 15-25 meters of 6-8 mm rope) and mounting bolt footprint.',
      'Inspect ratchet/pawl direction and handle clearance at the mounting bracket before bolting down.',
    ],
    applications: [
      'Marine boat trailers, barge ramps, and small dockyards',
      'Rural water-pump & tube-well erection and servicing',
      'Utility trailer recovery and farm implement hauling',
      'Factory door counterweights and conveyor belt tensioning',
      'Field telecom and solar structural rigging without electricity',
    ],
    keySpecs: {
      'Capacity Range': '500 kg, 1200 lbs, 1800 lbs, 2600 lbs, 1 Ton, 2 Ton',
      'Mechanism': 'Self-Locking Brake / Worm Gear Hand Crank',
      'Body Material': 'Heavy-Gauge Powder-Coated / Painted Steel',
      'Minimum Order Quantity': '1 Unit',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice Eligible',
    },
    faqs: [
      {
        question: 'Does a manual JSW hand winch hold the load automatically when I release the crank?',
        answer:
          'Yes, self-locking worm-gear and automatic friction brake hand winches prevent back-drive when the operator stops cranking, keeping loads held safely.',
      },
      {
        question: 'Are rated pounds (1200 lbs / 1800 lbs / 2600 lbs) measured for rolling load or dead vertical lift?',
        answer:
          'Standard hand winch lb ratings reflect straight-line rolling/pulling force on first drum layer; vertical lifting limits are lower, so always consult our sales team with exact load orientation.',
      },
      {
        question: 'Can wire rope be supplied pre-spooled on the drum?',
        answer:
          'Yes, let our sales desk know your required steel wire rope diameter and length and we can quote with or without fitted rope and swivel hook.',
      },
    ],
  },
  'motors-and-accessories': {
    slug: 'motors-and-accessories',
    seoTitle: 'Crane Motors, Ventilation Fans & Spares',
    seoDescription:
      'Industrial high-torque crane motors, heavy ventilation exhaust fans & material handling accessories by Bala Enterprise, Bhavnagar. Get instant quote.',
    h1: 'Crane Motors, Industrial Fans & Accessories',
    intro:
      'Complete your workshop and overhead crane installations with high-torque crane-duty electric motors, heavy-duty industrial ventilation fans, and dependable replacement accessories supplied by Bala Enterprise, Bhavnagar.\n\nOur electric motors feature high starting torque and low-noise copper windings engineered for frequent crane start-stop duty, while axial industrial ventilation fans keep fabrication shops and enclosed factory bays well ventilated.',
    buyingGuide: [
      'Match crane motor HP/kW rating, RPM speed, mounting frame, and brake voltage to your hoist or end-carriage gearbox.',
      'Select axial ventilation fan diameter and airflow capacity (CFM) according to workshop bay volume and welding fume load.',
      'Confirm single-phase (220V) vs three-phase (415V) plant power availability before ordering.',
    ],
    applications: [
      'Overhead EOT crane hoist and long-travel end-carriage drive replacements',
      'Welding, foundry, and machine-shop exhaust ventilation',
      'Winch motor replacements and heavy workshop airflow circulation',
      'GIDC factory maintenance and industrial spare-part stocking',
    ],
    keySpecs: {
      'Product Range': 'Crane Duty Motors, Axial Ventilation Fans & Components',
      'Duty & Build': 'High Starting Torque Copper Winding / Heavy Steel Housing',
      'Minimum Order Quantity': '1 Piece',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': 'GST Tax Invoice Eligible',
    },
    faqs: [
      {
        question: 'Why do crane motors differ from standard industrial induction motors?',
        answer:
          'Crane-duty motors are built for S4 intermittent start-stop cycles, high starting torque under load, and rapid thermal dissipation paired with electromagnetic brakes.',
      },
      {
        question: 'Can Bala Enterprise supply compatible spare motors and accessories pan-India?',
        answer:
          'Yes, we dispatch industrial crane motors, ventilation fans, and spare accessories from Bhavnagar to industrial buyers across Gujarat and India.',
      },
    ],
  },
  'eot-crane': {
    slug: 'eot-crane',
    seoTitle: 'EOT Crane Manufacturer & Crane Price',
    seoDescription:
      'Custom Single & Double Girder EOT cranes (1 Ton to 50 Ton) by Bala Enterprise, Bhavnagar. Factory load tested, GST invoice & pan-India crane dispatch.',
    h1: 'EOT Cranes (Single & Double Girder Overhead Cranes)',
    intro:
      'Bala Enterprise designs and fabricates heavy-duty Single Girder, Double Girder, and Underslung EOT (Electric Overhead Traveling) cranes tailored to your exact workshop span, bay height, and duty cycle from 1 Ton up to 50 Ton.\n\nEach overhead crane assembly is paired with precision-machined end carriages, heavy-duty wire rope hoists or electric chain hoists, and factory load verification before dispatch across Gujarat and India.',
    buyingGuide: [
      'Confirm Safe Working Load (1 Ton to 50 Ton), bay span between runway columns, and required hook lifting height.',
      'Choose Single Girder EOT Cranes for economical 1T–15T bays or Double Girder Box Cranes for heavy 5T–50T high-duty production floors.',
      'Select control preferences: wired pendant station, wireless radio remote control, and VFD variable-speed soft-start drives.',
    ],
    applications: [
      'Steel rolling mills, fabrication sheds, and heavy engineering bays',
      'GIDC industrial manufacturing lines and assembly workshops',
      'Alang marine engineering yards, Foundries, and stone/granite plants',
      'Power plants, transformer workshops, and logistics terminals',
    ],
    keySpecs: {
      'Capacity Range': '1 Ton to 50 Ton (Custom Engineered)',
      'Configurations': 'Single Girder, Double Girder & Underslung EOT',
      'Hoist Integration': 'CD1 Wire Rope Hoist / Heavy Crab Trolley',
      'Minimum Order Quantity': '1 Complete Crane System',
      'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
      'Billing & Tax': '18% GST Tax Invoice Included',
    },
    faqs: [
      {
        question: 'How is EOT crane price calculated for my factory?',
        answer:
          'EOT crane price depends on rated tonnage (1T to 50T), crane span width, lifting height, duty class, hoist type, and whether runway rails/DSL busbar are included.',
      },
      {
        question: 'Do you fabricate custom-span EOT cranes in Gujarat?',
        answer:
          'Yes, our Bhavnagar GIDC workshop fabricates custom EOT cranes, girders, and end carriages with 100% factory load testing and pan-India dispatch.',
      },
    ],
  },
};

export function getCategorySeoProfile(category: {
  slug: string;
  name: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  h1?: string;
  intro?: string;
  buyingGuide?: string[];
  applications?: string[];
  keySpecs?: Record<string, string>;
  faqs?: FaqEntry[];
}): CategorySeoProfile {
  const curatedFallback = CATEGORY_SEO_PROFILES[category.slug];

  const cleanName = sanitizeTradeIndiaText(category.name);
  const seoTitle =
    category.seoTitle?.trim() ||
    curatedFallback?.seoTitle ||
    trimMetaText(`${cleanName} Price India & Supplier`, 42);
  const seoDescription =
    category.seoDescription?.trim() ||
    curatedFallback?.seoDescription ||
    trimMetaText(
      `Buy heavy-duty ${cleanName} from Bala Enterprise, Bhavnagar, Gujarat. Verified specifications, GST invoice, and pan-India industrial dispatch.`,
      155
    );
  const h1 = category.h1?.trim() || curatedFallback?.h1 || `${cleanName} Manufacturer & Supplier`;
  const intro =
    category.intro?.trim() ||
    curatedFallback?.intro ||
    category.description?.trim() ||
    `${cleanName} equipment engineered and supplied by Bala Enterprise in Bhavnagar, Gujarat for industrial workshops, fabrication bays, and warehouses across India.`;

  return {
    slug: category.slug,
    seoTitle,
    seoDescription,
    h1,
    intro,
    buyingGuide:
      category.buyingGuide && category.buyingGuide.length > 0
        ? category.buyingGuide
        : curatedFallback?.buyingGuide || [
            `Confirm required load capacity and operating frequency before selecting ${cleanName.toLowerCase()}.`,
            'Verify factory floor power supply (220V single phase vs 415V three phase) or manual clearance.',
            'Inspect mounting footprint, brake protection, and beam/rack clearances.',
          ],
    applications:
      category.applications && category.applications.length > 0
        ? category.applications
        : curatedFallback?.applications || [
            'GIDC manufacturing workshops and fabrication floors',
            'Warehouses, dispatch docks, and logistics yards',
            'Plant maintenance and marine machinery servicing',
          ],
    keySpecs:
      category.keySpecs && Object.keys(category.keySpecs).length > 0
        ? category.keySpecs
        : curatedFallback?.keySpecs || {
            'Category': cleanName,
            'Minimum Order Quantity': '1 Unit',
            'Dispatch Hub': 'Bhavnagar, Gujarat (Pan-India Delivery)',
            'Billing & Tax': 'GST Tax Invoice Eligible',
          },
    faqs:
      category.faqs && category.faqs.length > 0
        ? category.faqs
        : curatedFallback?.faqs || [
            {
              question: `How can I request a price quotation for ${cleanName}?`,
              answer: `Click Send Enquiry on any ${cleanName} model or contact our Bhavnagar sales desk with your required capacity and delivery pincode.`,
            },
            {
              question: 'Do you provide GST invoices and pan-India delivery?',
              answer:
                'Yes, Bala Enterprise issues 100% GST tax invoices and dispatches heavy equipment across Gujarat and pan-India industrial hubs.',
            },
          ],
  };
}

function titleAlreadyContainsCapacity(name: string, capacityLabel: string): boolean {
  if (!capacityLabel) return true;
  const normName = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normCap = capacityLabel.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!normCap) return true;
  if (normName.includes(normCap)) return true;

  // Also check primary number + unit token e.g. "2 Ton" inside "Chain Block 2Ton"
  const numUnit = capacityLabel.toLowerCase().match(/(\d+(?:\.\d+)?)\s*(ton|kg|lbs)/);
  if (numUnit) {
    const pattern = new RegExp(`\\b${numUnit[1].replace('.', '\\.')}\\s*${numUnit[2]}`, 'i');
    if (pattern.test(name)) return true;
  }
  return false;
}

function detectPowerSource(
  name: string,
  specs: Record<string, string>,
  categorySlug: string,
  explicit?: string
): string {
  if (explicit && explicit.trim()) return sanitizeTradeIndiaText(explicit);
  const specPower =
    specs['Power Source'] ||
    specs['Power Supply'] ||
    specs['Power'] ||
    specs['Voltage'] ||
    specs['Operation'];
  if (specPower) return specPower;

  const combined = `${name} ${Object.values(specs).join(' ')}`.toLowerCase();
  if (/\b12v\b|\b12 volt\b|jeep winch/i.test(combined)) return '12V DC Battery Operated';
  if (/\b220v\b|\b220 volt\b|\b230v\b|single phase|pa-\d|pa \d/i.test(combined))
    return '220V Single Phase Electric';
  if (/\b440v\b|\b440 volt\b|\b415v\b|three phase|cd1|hhbb|dhs/i.test(combined))
    return '415V - 440V Three Phase Electric';
  if (categorySlug === 'hand-winch' || (categorySlug === 'chain-block' && !/electric|dhs|hhbb/i.test(combined)) || categorySlug === 'manual-geared-trolley') {
    return 'Manual Hand Operated';
  }
  if (categorySlug === 'manual-stacker' || categorySlug === 'hand-pallet-truck' || categorySlug === 'hydraulic-scissor-lift-table' || categorySlug === 'hydraulic-floor-crane') {
    return 'Manual Hydraulic Pump';
  }
  if (/electric|winch|hoist|motor|fan/i.test(combined)) return 'Electric (AC)';
  return 'Industrial Heavy Duty';
}

function detectAvailabilityLabel(status?: string): string {
  switch (status) {
    case 'in_stock':
      return 'In Stock (Ready to Dispatch)';
    case 'made_to_order':
      return 'Made to Order';
    case 'out_of_stock':
      return 'Currently Out of Stock';
    default:
      return 'Ready Stock / Confirm with Sales';
  }
}

export function buildProductSeoEnrichment(product: ProductLikeInput): ProductSeoEnrichment {
  const cleanName = sanitizeTradeIndiaText(product.name);
  const categoryObj =
    product.category && typeof product.category === 'object'
      ? (product.category as { name?: string; slug?: string })
      : undefined;
  const categoryName = sanitizeTradeIndiaText(categoryObj?.name || 'Material Handling Equipment');
  const categorySlug = categoryObj?.slug || '';

  const rawSpecs =
    product.specifications instanceof Map
      ? Object.fromEntries(product.specifications.entries())
      : product.specifications && typeof product.specifications === 'object'
        ? (product.specifications as Record<string, unknown>)
        : {};
  const sanitizedSpecs = sanitizeSpecifications(rawSpecs, cleanName);

  const rawCapCandidate =
    product.capacity ||
    sanitizedSpecs['Lifting Capacity'] ||
    sanitizedSpecs['Capacity'] ||
    sanitizedSpecs['Load Capacity'] ||
    '';
  const cleanedCap = cleanCapacityValue(rawCapCandidate, cleanName);
  const capacityLabel = cleanedCap.capacity
    ? cleanedCap.capacity
    : product.capacity && product.capacityUnit && !product.capacity.toLowerCase().includes(product.capacityUnit.toLowerCase())
      ? `${product.capacity} ${product.capacityUnit}`
      : sanitizeTradeIndiaText(product.capacity || '');

  const powerSource = detectPowerSource(cleanName, sanitizedSpecs, categorySlug, product.powerSource);
  const catProfile = CATEGORY_SEO_PROFILES[categorySlug];

  const usageApplication = sanitizeTradeIndiaText(
    product.usageApplication ||
      sanitizedSpecs['Usage/Application'] ||
      sanitizedSpecs['Usage'] ||
      sanitizedSpecs['Application'] ||
      (catProfile ? catProfile.applications[0] : 'Factory Material Handling, Warehouse & Industrial Lifting')
  );

  const minOrderQuantity = sanitizeTradeIndiaText(
    product.minOrderQuantity ||
      sanitizedSpecs['Minimum Order Quantity'] ||
      sanitizedSpecs['MOQ'] ||
      '1 Unit'
  );

  const deliveryLabel =
    product.leadTimeDays !== undefined && product.leadTimeDays > 0
      ? `${product.leadTimeDays} Working Days`
      : sanitizeTradeIndiaText(sanitizedSpecs['Delivery Time'] || '2 - 7 Working Days (Pan-India)');

  const availabilityLabel = detectAvailabilityLabel(product.availabilityStatus);

  // Smart H1 without capacity duplication
  const capPrefix =
    capacityLabel && !titleAlreadyContainsCapacity(cleanName, capacityLabel)
      ? `${capacityLabel} `
      : '';
  const h1 = sanitizeTradeIndiaText(product.h1) || `${capPrefix}${cleanName}`;

  // Concise keyword-first core phrase (used for primary keyword & <title>)
  const conciseCore = h1.split(/\s*\|\s*/)[0].split(/,\s*/)[0].trim();
  const primaryKeyword =
    sanitizeTradeIndiaText(product.primaryKeyword) || conciseCore.toLowerCase();

  const alternateCodes = generateAlternateModelCodes(cleanName, product.modelNumber);

  const supportingKeywords =
    Array.isArray(product.supportingKeywords) && product.supportingKeywords.length > 0
      ? product.supportingKeywords.map((kw) => sanitizeTradeIndiaText(kw)).filter(Boolean)
      : Array.from(
          new Set(
            [
              `${primaryKeyword} price`,
              `${primaryKeyword} price in india`,
              `${primaryKeyword} supplier gujarat`,
              `${categoryName.toLowerCase()} bhavnagar`,
              `${primaryKeyword} specifications`,
              ...alternateCodes.slice(0, 3),
            ].filter(Boolean)
          )
        );

  // Smart <=42 char core title (layout appends ` | Bala Enterprise`)
  const titleBase =
    `${conciseCore} Price`.length <= 42
      ? `${conciseCore} Price`
      : conciseCore.length <= 42
        ? conciseCore
        : h1;
  const defaultTitleCore = trimMetaText(
    titleBase.replace(/\s*\|\s*Bala Enterprise$/i, ''),
    42
  )
    .replace(/…$/, '')
    .replace(/[,:\-–&|]+$/, '')
    .trim();
  const seoTitle =
    sanitizeTradeIndiaText(product.seoTitle).replace(/\s*\|\s*Bala Enterprise$/i, '') ||
    defaultTitleCore;

  // Smart 120-155 char unique meta description
  const customSeoDesc = sanitizeTradeIndiaText(product.seoDescription);
  let seoDescription = customSeoDesc;
  if (!seoDescription || seoDescription.length < 120 || seoDescription.length > 160) {
    const priceSnippet =
      product.priceDisplay && product.priceDisplay !== 'Price on Request'
        ? ` Price ${product.priceDisplay}.`
        : '';
    const capPart =
      capacityLabel && !cleanName.toLowerCase().includes(capacityLabel.toLowerCase())
        ? ` (${capacityLabel})`
        : '';
    const draft = `Buy ${conciseCore}${capPart} from Bala Enterprise, Bhavnagar.${priceSnippet} ${powerSource}, MOQ ${minOrderQuantity}, 18% GST invoice & pan-India dispatch.`;
    seoDescription = trimMetaText(draft.replace(/\s+/g, ' ').trim(), 155);
  }

  // AEO Featured Snippet / AI Overview direct 40-60 word plain-English answer
  const customAeo = sanitizeTradeIndiaText(product.aeoAnswer);
  const priceFact =
    product.priceDisplay && product.priceDisplay !== 'Price on Request'
      ? `Indicative price starts at ${product.priceDisplay} with`
      : 'Available with';
  const aeoAnswer =
    customAeo && customAeo.length >= 40
      ? customAeo
      : `${h1} is an industrial ${categoryName.toLowerCase()} supplied by Bala Enterprise (Bhavnagar GIDC, Gujarat)${capacityLabel ? ` rated for ${capacityLabel}` : ''} with ${powerSource.toLowerCase()} operation. ${priceFact} MOQ ${minOrderQuantity}, workshop load check, 18% GST invoice, and ${deliveryLabel} pan-India dispatch.`;

  const rawShortIntro = sanitizeTradeIndiaText(product.shortIntro || product.shortDescription || '');
  const shortIntro =
    rawShortIntro && !/aEUR|â€”/.test(rawShortIntro) && rawShortIntro.length >= 60
      ? rawShortIntro
      : `${h1} is built and supplied by Bala Enterprise, Bhavnagar, Gujarat for ${usageApplication.toLowerCase()}. Engineered with ${powerSource.toLowerCase()} drive, tested structural safety, and pan-India road dispatch.`;

  // Build substantive overview paragraphs when DB fullDescription is absent or generic 1-line boilerplate
  const rawFullDesc = sanitizeTradeIndiaText(product.fullDescription || '', true);
  const isGenericBoilerplate =
    !rawFullDesc ||
    rawFullDesc.length < 180 ||
    /manufactured by Bala Enterprise\.\s*(?:Features high durability|Heavy-duty build quality)/i.test(
      rawFullDesc
    );

  const overviewParagraphs: string[] = [];
  if (rawFullDesc && !isGenericBoilerplate) {
    overviewParagraphs.push(...rawFullDesc.split(/\n+/).filter(Boolean));
  } else {
    const modelNote = product.modelNumber ? ` (Model: ${product.modelNumber})` : '';
    const priceNote =
      product.priceDisplay && product.priceDisplay !== 'Price on Request'
        ? ` Indicative guide pricing starts around ${product.priceDisplay} (excluding applicable GST and freight).`
        : '';
    overviewParagraphs.push(
      `The ${h1}${modelNote} is an industrial-grade ${categoryName.toLowerCase()} built for dependable performance in manufacturing units, fabrication workshops, and warehouses across India.${capacityLabel ? ` Rated at ${capacityLabel} capacity` : ' Built for heavy industrial duty'} with ${powerSource.toLowerCase()} actuation, it ensures controlled load lifting, reliable brake hold, and operator safety.${priceNote}`
    );
    overviewParagraphs.push(
      `Engineered for continuous shop-floor service, this ${categoryName.toLowerCase()} excels at ${usageApplication.toLowerCase()}. Every unit undergoes functional brake, gear, and hook inspection at our Bhavnagar GIDC workshop before industrial crate or protective dispatch.`
    );
    overviewParagraphs.push(
      `Bala Enterprise fulfills single and bulk B2B orders with Minimum Order Quantity of ${minOrderQuantity}, dispatch within ${deliveryLabel}, compatible spare-part support, and an official 18% GST tax invoice for full Input Tax Credit.`
    );
  }

  // Streamlined commercial trade attributes tailored to Bala Enterprise (zero bloated filler)
  const indiaMartAttributes: IndiaMartAttribute[] = [
    { label: 'Category', value: categoryName },
    ...(product.modelNumber ? [{ label: 'Model No.', value: product.modelNumber }] : []),
    ...(alternateCodes.length > 1
      ? [{ label: 'Alternate Codes', value: alternateCodes.join(', ') }]
      : []),
    ...(capacityLabel ? [{ label: 'Rated Capacity', value: capacityLabel }] : []),
    { label: 'Power / Drive', value: powerSource },
    { label: 'Recommended Usage', value: usageApplication },
    { label: 'Minimum Order Qty', value: minOrderQuantity },
    { label: 'Availability', value: availabilityLabel },
    { label: 'Dispatch Time', value: deliveryLabel },
    ...(product.warrantyMonths !== undefined
      ? [{ label: 'Warranty', value: `${product.warrantyMonths} Months` }]
      : sanitizedSpecs['Warranty']
        ? [{ label: 'Warranty', value: sanitizedSpecs['Warranty'] }]
        : []),
    { label: 'Dispatch & Billing', value: 'Bhavnagar GIDC, Gujarat · 18% GST Invoice' },
  ];

  // Filter overlapping commercial keys and mismatched wire-rope noise out of Technical Data Sheet
  const isChainOnly = /\bchain\b/i.test(cleanName) && !/wire\s*rope/i.test(cleanName);
  const normalizedCapLower = capacityLabel.toLowerCase().replace(/\s+/g, ' ').trim();
  const filteredSpecEntries = Object.entries(sanitizedSpecs).filter(([key, value]) => {
    const lowerKey = key.toLowerCase().trim();
    if (COMMERCIAL_DUPLICATE_SPEC_KEYS.has(lowerKey)) return false;
    if (
      isChainOnly &&
      (lowerKey === 'drum capacity' ||
        lowerKey === 'wire rope diameter' ||
        lowerKey === 'rope diameter')
    ) {
      return false;
    }
    if (
      lowerKey === 'supporting load' &&
      normalizedCapLower &&
      String(value).toLowerCase().replace(/^up to\s+/i, '').replace(/\s+/g, ' ').trim() ===
        normalizedCapLower
    ) {
      return false;
    }
    return true;
  });
  const technicalSpecs: Array<[string, string]> =
    filteredSpecEntries.length > 0
      ? filteredSpecEntries
      : [
          ['Rated Capacity', capacityLabel || 'Heavy Industrial Duty'],
          ['Drive / Operation', powerSource],
          ...(product.span ? [['Span / Width', product.span] as [string, string]] : []),
          ['Primary Application', usageApplication],
          ['Pre-Dispatch Verification', 'Workshop functional & brake check in Bhavnagar'],
        ];

  const applications =
    product.applications && product.applications.length > 0
      ? product.applications
      : catProfile?.applications || [
          usageApplication,
          'GIDC factory bays and heavy engineering assembly floors',
          'Warehouse pallet staging and dispatch docks',
          'Plant maintenance, equipment installation, and rigging',
        ];

  const faqs: FaqEntry[] =
    product.faqs && product.faqs.length > 0
      ? product.faqs
      : [
          {
            question: `What is the price and MOQ for ${conciseCore}?`,
            answer:
              product.priceDisplay && product.priceDisplay !== 'Price on Request'
                ? `${conciseCore} starts around ${product.priceDisplay} with a Minimum Order Quantity (MOQ) of ${minOrderQuantity}. Request a quote with your quantity and delivery city for final pricing including GST and freight.`
                : `Minimum Order Quantity for ${conciseCore} is ${minOrderQuantity}. Submit the quick quote form or call our Bhavnagar desk for today's price and stock availability.`,
          },
          {
            question: `What power supply and load capacity does ${conciseCore} support?`,
            answer: `It operates via ${powerSource}${capacityLabel ? ` with a rated load capacity of ${capacityLabel}` : ''}. Contact our engineers if you require custom wire-rope length, chain drop, or single/three-phase options.`,
          },
          {
            question: `How fast does Bala Enterprise dispatch ${conciseCore}?`,
            answer: `Typical dispatch from our Bhavnagar GIDC facility takes ${deliveryLabel} via pan-India industrial road transport with 18% GST tax invoice billing.`,
          },
          {
            question: `Do you supply GST invoices and replacement spares?`,
            answer:
              'Yes. Every machine supplied by Bala Enterprise includes a proper GST B2B invoice for Input Tax Credit along with ongoing spare-part and technical guidance.',
          },
        ];

  return {
    cleanName,
    capacityLabel,
    h1,
    primaryKeyword,
    supportingKeywords,
    seoTitle,
    seoDescription,
    aeoAnswer,
    shortIntro,
    overviewParagraphs,
    sanitizedSpecs,
    technicalSpecs,
    indiaMartAttributes,
    applications,
    faqs,
    powerSource,
    usageApplication,
    minOrderQuantity,
    deliveryLabel,
    availabilityLabel,
  };
}

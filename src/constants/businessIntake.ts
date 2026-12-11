import type { PreferredLanguage } from '../types/auth.types';
import type {
  BrandTone,
  CustomerLanguage,
  CustomerType,
  PrimaryGoal,
  ServiceArea,
  WorkingHours
} from '../types/tenant.types';

export const INDUSTRY_CATEGORIES = [
  'Retail / Kirana',
  'Wholesale / Trading',
  'Finance / NBFC',
  'Manufacturing / Textiles',
  'Services / Agency',
  'Medical / Clinic',
  'Real Estate / Other'
] as const;

/** Categories saved by earlier app versions, mapped onto the current list. */
const LEGACY_CATEGORIES: Record<string, string> = {
  'Retail & Kirana': 'Retail / Kirana',
  'Wholesale & Trading': 'Wholesale / Trading',
  'Finance & Loan Services': 'Finance / NBFC',
  Manufacturing: 'Manufacturing / Textiles',
  'Textiles & Apparel': 'Manufacturing / Textiles',
  'Services & Agency': 'Services / Agency',
  'Medical & Clinic': 'Medical / Clinic'
};

export function normalizeIndustryCategory(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed || trimmed === 'General') return INDUSTRY_CATEGORIES[0];
  return LEGACY_CATEGORIES[trimmed] ?? trimmed;
}

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

export const PRICE_RANGE_OPTIONS: Array<ChipOption<string>> = [
  { value: 'Under ₹500', label: 'Under ₹500' },
  { value: '₹500 – ₹5,000', label: '₹500 – ₹5K' },
  { value: '₹5,000 – ₹50,000', label: '₹5K – ₹50K' },
  { value: '₹50,000 – ₹5 lakh', label: '₹50K – ₹5L' },
  { value: 'Above ₹5 lakh', label: '₹5L+' }
];

export const CUSTOMER_TYPE_OPTIONS: Array<ChipOption<CustomerType>> = [
  { value: 'B2C', label: 'Consumers (B2C)' },
  { value: 'B2B', label: 'Businesses (B2B)' },
  { value: 'BOTH', label: 'Both' }
];

export const SERVICE_AREA_OPTIONS: Array<ChipOption<ServiceArea>> = [
  { value: 'LOCAL', label: 'Local / my city' },
  { value: 'STATE', label: 'Across my state' },
  { value: 'PAN_INDIA', label: 'Pan-India' }
];

export const PRIMARY_GOAL_OPTIONS: Array<ChipOption<PrimaryGoal>> = [
  { value: 'MORE_LEADS', label: 'More leads via Meta Ads' },
  { value: 'WHATSAPP_CLOSING', label: 'Auto WhatsApp sales closing' },
  { value: 'PAYMENT_RECOVERY', label: 'Payment / EMI recovery' },
  { value: 'REPEAT_ORDERS', label: 'Repeat orders' }
];

export const CUSTOMER_LANGUAGE_OPTIONS: Array<ChipOption<CustomerLanguage>> = [
  { value: 'ta_en', label: 'Tamil + English' },
  { value: 'tanglish', label: 'Tanglish' },
  { value: 'hi', label: 'Hindi' },
  { value: 'en', label: 'English' }
];

export const BRAND_TONE_OPTIONS: Array<ChipOption<BrandTone>> = [
  { value: 'FRIENDLY_LOCAL', label: 'Friendly local' },
  { value: 'PROFESSIONAL', label: 'Professional' },
  { value: 'URGENT_OFFER', label: 'Urgent / offer-driven' }
];

export const WORKING_HOURS_OPTIONS: Array<ChipOption<string> & { hours: WorkingHours }> = [
  { value: 'MON_SAT_0930_1930', label: 'Mon–Sat · 9:30–7:30', hours: { days: 'MON_SAT', open: '09:30', close: '19:30' } },
  { value: 'ALL_DAYS_0800_2130', label: 'All days · 8–9:30 PM', hours: { days: 'ALL_DAYS', open: '08:00', close: '21:30' } },
  { value: 'MON_SAT_1000_1800', label: 'Mon–Sat · 10–6', hours: { days: 'MON_SAT', open: '10:00', close: '18:00' } },
  { value: 'MON_FRI_1000_1900', label: 'Mon–Fri · 10–7', hours: { days: 'MON_FRI', open: '10:00', close: '19:00' } }
];

export function workingHoursKey(hours: WorkingHours | null | undefined): string | null {
  if (!hours) return null;
  return WORKING_HOURS_OPTIONS.find(
    (o) => o.hours.days === hours.days && o.hours.open === hours.open && o.hours.close === hours.close
  )?.value ?? null;
}

interface IndustrySmartDefaults {
  customerType: CustomerType;
  serviceArea: ServiceArea;
  primaryGoal: PrimaryGoal;
  brandTone: BrandTone;
  workingHours: WorkingHours;
  productsHint: string;
}

const hours = (key: string): WorkingHours => WORKING_HOURS_OPTIONS.find((o) => o.value === key)!.hours;

/** Pre-selected answers per category; the owner only taps to change what is wrong. */
export const INDUSTRY_SMART_DEFAULTS: Record<string, IndustrySmartDefaults> = {
  'Retail / Kirana': {
    customerType: 'B2C',
    serviceArea: 'LOCAL',
    primaryGoal: 'REPEAT_ORDERS',
    brandTone: 'FRIENDLY_LOCAL',
    workingHours: hours('ALL_DAYS_0800_2130'),
    productsHint: 'e.g. Rice, dal, oil, snacks, daily essentials'
  },
  'Wholesale / Trading': {
    customerType: 'B2B',
    serviceArea: 'STATE',
    primaryGoal: 'WHATSAPP_CLOSING',
    brandTone: 'PROFESSIONAL',
    workingHours: hours('MON_SAT_0930_1930'),
    productsHint: 'e.g. FMCG cartons, hardware, electricals in bulk'
  },
  'Finance / NBFC': {
    customerType: 'B2C',
    serviceArea: 'LOCAL',
    primaryGoal: 'PAYMENT_RECOVERY',
    brandTone: 'PROFESSIONAL',
    workingHours: hours('MON_SAT_1000_1800'),
    productsHint: 'e.g. Gold loans, two-wheeler loans, personal loans'
  },
  'Manufacturing / Textiles': {
    customerType: 'B2B',
    serviceArea: 'PAN_INDIA',
    primaryGoal: 'WHATSAPP_CLOSING',
    brandTone: 'PROFESSIONAL',
    workingHours: hours('MON_SAT_0930_1930'),
    productsHint: 'e.g. Cotton sarees, knitwear, machined parts'
  },
  'Services / Agency': {
    customerType: 'BOTH',
    serviceArea: 'LOCAL',
    primaryGoal: 'MORE_LEADS',
    brandTone: 'PROFESSIONAL',
    workingHours: hours('MON_SAT_1000_1800'),
    productsHint: 'e.g. Digital marketing, interior design, salon services'
  },
  'Medical / Clinic': {
    customerType: 'B2C',
    serviceArea: 'LOCAL',
    primaryGoal: 'REPEAT_ORDERS',
    brandTone: 'FRIENDLY_LOCAL',
    workingHours: hours('MON_SAT_0930_1930'),
    productsHint: 'e.g. General consultation, dental care, lab tests'
  },
  'Real Estate / Other': {
    customerType: 'BOTH',
    serviceArea: 'LOCAL',
    primaryGoal: 'MORE_LEADS',
    brandTone: 'PROFESSIONAL',
    workingHours: hours('MON_SAT_0930_1930'),
    productsHint: 'e.g. Plots, apartments, rentals'
  }
};

export function smartDefaultsFor(category: string): IndustrySmartDefaults {
  return INDUSTRY_SMART_DEFAULTS[category] ?? INDUSTRY_SMART_DEFAULTS['Real Estate / Other']!;
}

export function defaultCustomerLanguages(preferredLanguage: PreferredLanguage, state: string): CustomerLanguage[] {
  if (preferredLanguage === 'ta') return ['ta_en', 'tanglish'];
  if (preferredLanguage === 'hi') return ['hi', 'en'];
  if (preferredLanguage === 'en') return ['en'];
  if (/tamil|chennai|coimbatore|madurai|trichy|salem|tirupur|erode|puducherry/i.test(state)) return ['tanglish', 'en'];
  return ['en'];
}

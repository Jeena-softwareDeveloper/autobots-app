import type { IntegrationCatalogItem } from '../types/integrations.types';

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/-/g, '_');
}

const INDUSTRY_APP_KEYS: Record<string, readonly string[]> = {
  'wholesale & trading': [
    'whatsapp',
    'facebook_leads',
    'meta_ads',
    'gmail',
    'google_sheets',
    'zoho_invoice',
    'zoho_books',
    'zoho_crm',
    'hubspot',
    'google_contacts',
    'razorpay',
    'google_drive'
  ],
  'retail & kirana': [
    'whatsapp',
    'google_my_business',
    'instagram_business',
    'meta_ads',
    'facebook_pages',
    'shopify',
    'woocommerce',
    'google_sheets',
    'gmail',
    'razorpay',
    'zoho_books',
    'google_drive'
  ],
  manufacturing: [
    'whatsapp',
    'gmail',
    'google_sheets',
    'google_drive',
    'zoho_books',
    'zoho_invoice',
    'zoho_crm',
    'hubspot',
    'facebook_leads',
    'meta_ads',
    'slack',
    'google_contacts'
  ],
  'textiles & apparel': [
    'whatsapp',
    'instagram_business',
    'facebook_pages',
    'meta_ads',
    'shopify',
    'woocommerce',
    'google_sheets',
    'gmail',
    'razorpay',
    'google_drive',
    'facebook_leads'
  ],
  'services & agency': [
    'whatsapp',
    'gmail',
    'google_calendar',
    'calendly',
    'meta_ads',
    'facebook_leads',
    'instagram_business',
    'hubspot',
    'zoho_crm',
    'slack',
    'google_sheets',
    'google_drive',
    'razorpay',
    'stripe'
  ],
  'medical & clinic': [
    'whatsapp',
    'google_calendar',
    'google_my_business',
    'zoho_bookings',
    'calendly',
    'google_forms',
    'gmail',
    'google_sheets',
    'google_contacts',
    'razorpay',
    'instagram_business',
    'facebook_pages'
  ]
};

const DEFAULT_CORE_KEYS: readonly string[] = [
  'whatsapp',
  'meta_ads',
  'instagram_business',
  'facebook_pages',
  'facebook_leads',
  'gmail',
  'google_sheets',
  'google_drive',
  'google_my_business',
  'shopify',
  'hubspot',
  'razorpay'
];

const KEYWORD_BOOST_RULES: Array<{ pattern: RegExp; keys: readonly string[] }> = [
  {
    pattern: /clinic|medical|dental|hospital|doctor|pharma|health|salon|spa|beauty|appointment|booking/i,
    keys: ['whatsapp', 'google_calendar', 'google_my_business', 'zoho_bookings', 'calendly', 'google_forms', 'razorpay']
  },
  {
    pattern: /shop|store|ecom|online|cloth|saree|apparel|fashion|boutique|grocery|kirana|retail|mart/i,
    keys: ['whatsapp', 'instagram_business', 'shopify', 'woocommerce', 'meta_ads', 'razorpay', 'google_my_business']
  },
  {
    pattern: /wholesale|trading|factory|manufactur|dealer|distributor|export|supplier|hardware|steel|textile/i,
    keys: ['whatsapp', 'facebook_leads', 'zoho_invoice', 'zoho_books', 'zoho_crm', 'google_sheets', 'gmail']
  },
  {
    pattern: /puncture|punture|tyre|tire|mechanic|garage|auto|bike|car|workshop|repair|service|plumber|electrician/i,
    keys: ['whatsapp', 'google_my_business', 'google_calendar', 'razorpay', 'google_contacts', 'instagram_business', 'meta_ads']
  },
  {
    pattern: /agency|consult|marketing|design|software|it|freelance|media/i,
    keys: ['whatsapp', 'gmail', 'google_calendar', 'calendly', 'meta_ads', 'hubspot', 'slack', 'stripe']
  },
  {
    pattern: /food|restaurant|cafe|bakery|hotel|catering|sweet/i,
    keys: ['whatsapp', 'google_my_business', 'instagram_business', 'facebook_pages', 'meta_ads', 'razorpay']
  },
  {
    pattern: /academy|tuition|school|college|course|coach|training|institute/i,
    keys: ['whatsapp', 'google_forms', 'google_calendar', 'calendly', 'telegram_bot', 'razorpay', 'gmail']
  }
];

export function buildSuggestedAppsForBusiness(
  catalog: IntegrationCatalogItem[],
  business?: {
    businessCategory?: string | null;
    businessDetails?: string | null;
    businessName?: string | null;
  } | null
): IntegrationCatalogItem[] {
  const categoryKey = (business?.businessCategory ?? '').trim().toLowerCase();
  const combinedText = [
    business?.businessCategory ?? '',
    business?.businessDetails ?? '',
    business?.businessName ?? ''
  ].join(' ');

  const orderedPriority: string[] = [];
  const seenPriority = new Set<string>();

  const pushKey = (key: string): void => {
    const normalized = normalizeKey(key);
    if (!seenPriority.has(normalized)) {
      seenPriority.add(normalized);
      orderedPriority.push(normalized);
    }
  };

  const industryKeys = INDUSTRY_APP_KEYS[categoryKey];
  if (industryKeys) {
    industryKeys.forEach(pushKey);
  }

  for (const rule of KEYWORD_BOOST_RULES) {
    if (rule.pattern.test(combinedText)) {
      rule.keys.forEach(pushKey);
    }
  }

  DEFAULT_CORE_KEYS.forEach(pushKey);

  const byCanonicalKey = new Map<string, IntegrationCatalogItem>();
  for (const item of catalog) {
    byCanonicalKey.set(normalizeKey(item.appKey), item);
  }

  const results: IntegrationCatalogItem[] = [];
  const addedKeys = new Set<string>();

  for (const key of orderedPriority) {
    const matched = byCanonicalKey.get(key);
    if (matched && !addedKeys.has(matched.appKey)) {
      addedKeys.add(matched.appKey);
      results.push(matched);
    }
  }

  return results;
}

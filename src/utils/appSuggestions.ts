import type { IntegrationCatalogItem } from '../types/integrations.types';

/**
 * Primary v1.0 Growth Stack focused on Meta Ads -> WhatsApp Lead Qualification -> Sale.
 * Secondary 770+ integrations are reserved behind the "More coming in v2" teaser.
 */
export const CORE_V1_APP_KEYS = new Set<string>([
  'meta_ads',
  'whatsapp'
]);

export const ESSENTIAL_SMB_APP_KEYS = CORE_V1_APP_KEYS;

const CORE_ORDER = ['meta_ads', 'whatsapp'];

export function buildSuggestedAppsForBusiness(
  catalog: IntegrationCatalogItem[],
  _business?: {
    businessCategory?: string | null;
    businessDetails?: string | null;
    businessName?: string | null;
  } | null,
  blueprintAppKeys: string[] = []
): IntegrationCatalogItem[] {
  const order = [...blueprintAppKeys, ...CORE_ORDER.filter((key) => !blueprintAppKeys.includes(key))];
  const core = catalog
    .filter(
      (item) =>
        item.connected || CORE_V1_APP_KEYS.has(item.appKey) || blueprintAppKeys.includes(item.appKey)
    )
    .sort((a, b) => {
      if (a.connected !== b.connected) {
        return a.connected ? -1 : 1;
      }
      const idxA = order.indexOf(a.appKey);
      const idxB = order.indexOf(b.appKey);
      const rankA = idxA >= 0 ? idxA : 999;
      const rankB = idxB >= 0 ? idxB : 999;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return (a.suggestionRank ?? 999) - (b.suggestionRank ?? 999);
    });

  return core;
}

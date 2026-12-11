import type { IntegrationCatalogItem } from '../types/integrations.types';

/**
 * The primary growth stack is whatever the server registry marks `isCore`; the remaining
 * compiled integrations stay behind the "More coming in v2" teaser.
 */
export function isCoreApp(item: Pick<IntegrationCatalogItem, 'isCore'> | null | undefined): boolean {
  return item?.isCore === true;
}

export function buildSuggestedAppsForBusiness(
  catalog: IntegrationCatalogItem[],
  _business?: {
    businessCategory?: string | null;
    businessDetails?: string | null;
    businessName?: string | null;
  } | null,
  blueprintAppKeys: string[] = []
): IntegrationCatalogItem[] {
  return catalog
    .filter((item) => item.connected || isCoreApp(item) || blueprintAppKeys.includes(item.appKey))
    .sort((a, b) => {
      if (a.connected !== b.connected) {
        return a.connected ? -1 : 1;
      }
      const idxA = blueprintAppKeys.indexOf(a.appKey);
      const idxB = blueprintAppKeys.indexOf(b.appKey);
      const rankA = idxA >= 0 ? idxA : isCoreApp(a) ? blueprintAppKeys.length : 999;
      const rankB = idxB >= 0 ? idxB : isCoreApp(b) ? blueprintAppKeys.length : 999;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return (a.suggestionRank ?? 999) - (b.suggestionRank ?? 999);
    });
}

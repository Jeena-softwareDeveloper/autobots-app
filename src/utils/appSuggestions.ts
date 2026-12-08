import type { IntegrationCatalogItem } from '../types/integrations.types';

/**
 * Return AI-suggested integrations stored in the backend database (`TenantAiProfile`)
 * for the active tenant workspace, ordered by AI relevance rank.
 */
export function buildSuggestedAppsForBusiness(
  catalog: IntegrationCatalogItem[],
  _business?: {
    businessCategory?: string | null;
    businessDetails?: string | null;
    businessName?: string | null;
  } | null
): IntegrationCatalogItem[] {
  const aiSuggested = catalog
    .filter((item) => Boolean(item.isSuggested))
    .sort((a, b) => (a.suggestionRank ?? 999) - (b.suggestionRank ?? 999));

  if (aiSuggested.length > 0) {
    return aiSuggested;
  }

  return catalog
    .filter((item) => item.connected || (item.isEnabled && item.hasPlatformCredentials))
    .slice(0, 12);
}

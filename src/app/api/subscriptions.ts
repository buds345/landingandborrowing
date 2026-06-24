import { SubscriptionTierConfig, SubscriptionTier } from '../../types/subscription';
import { apiFetch } from '../../api/client';

export const getSubscriptionTiers = async (): Promise<SubscriptionTierConfig[]> => {
  const data = await apiFetch('/api/subscription-tiers');
  return data.tiers || [];
};

export const getSubscriptionTier = async (id: SubscriptionTier): Promise<SubscriptionTierConfig> => {
  const tiers = await getSubscriptionTiers();
  const found = tiers.find((t: SubscriptionTierConfig) => t.id === id);
  if (!found) throw new Error(`Tier ${id} not found`);
  return found;
};

export const updateSubscriptionTier = async (
  id: SubscriptionTier,
  updates: Partial<SubscriptionTierConfig>
): Promise<SubscriptionTierConfig> => {
  const data = await apiFetch(`/api/subscription-tiers/${id}`, { method: 'PUT', body: JSON.stringify(updates) });
  return data.tier;
};

export const resetSubscriptionTiers = async (): Promise<void> => {
  await apiFetch('/api/subscription-tiers/reset', { method: 'POST' });
};

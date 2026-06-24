import React, { useEffect, useState } from 'react';
import { getSubscriptionTiers } from '../../api/subscriptions';
import { SubscriptionTierConfig, SubscriptionTier, TIER_LIST } from '../../../types/subscription';
import { CheckCircle, Gift, Zap, Star, Crown } from 'lucide-react';

interface SubscriptionTierSelectorProps {
  selectedTier: SubscriptionTier | null;
  onSelectTier: (tier: SubscriptionTier) => void;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  gift: Gift,
  zap: Zap,
  star: Star,
  crown: Crown,
};

export function SubscriptionTierSelector({ selectedTier, onSelectTier }: SubscriptionTierSelectorProps) {
  const [tiersData, setTiersData] = useState<SubscriptionTierConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSubscriptionTiers();
      const map = Object.fromEntries(data.map((t) => [t.id, t]));
      const ordered = TIER_LIST.map((id) => map[id]).filter(Boolean) as SubscriptionTierConfig[];
      setTiersData(ordered);
    } catch (err) {
      console.error('Failed to load subscription tiers', err);
      setError('Could not load plans. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-600 text-sm">Loading plans…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4 text-center px-4">
        <p className="text-red-500 text-sm">{error}</p>
        <button
          onClick={load}
          className="px-5 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 w-full">
      {/* Header */}
      <div className="text-center mb-4">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">Choose Your Plan</h2>
        <p className="text-gray-600 text-sm">Select the perfect subscription tier for your needs</p>
      </div>

      {/* Grid: 2 columns on mobile, 4 on large screens */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        {tiersData.map((tier) => {
          const Icon = iconMap[tier.icon] ?? Star;
          const isSelected = selectedTier === tier.id;

          return (
            <button
              key={tier.id}
              onClick={() => onSelectTier(tier.id)}
              className={`relative flex flex-col p-3 sm:p-5 rounded-2xl border-2 transition-all duration-200 text-left w-full ${
                isSelected
                  ? 'border-blue-600 bg-blue-50 shadow-lg scale-[1.02]'
                  : 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-md'
              }`}
            >
              {/* Selected check */}
              {isSelected && (
                <div className="absolute top-2 right-2">
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                </div>
              )}

              {/* Plan name */}
              <div className="flex items-center gap-1.5 mb-2">
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 flex-shrink-0" />
                <h3 className="text-xs sm:text-base font-bold text-gray-900 leading-tight">{tier.name}</h3>
              </div>

              {/* Price */}
              <div className="mb-2">
                <div className="text-lg sm:text-2xl font-extrabold text-gray-900 leading-tight">
                  {tier.price === 0 ? 'Free' : `R${tier.price.toFixed(0)}`}
                </div>
                <div className="text-[9px] sm:text-xs text-gray-500">
                  {tier.price === 0 ? 'Forever free' : `/${tier.billingCycle}`}
                </div>
              </div>

              {/* Stats */}
              <div className="space-y-1 pb-2 mb-2 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] sm:text-xs text-gray-500">Items:</span>
                  <span className="text-[9px] sm:text-xs font-semibold text-gray-900">{tier.maxItems}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] sm:text-xs text-gray-500">Duration:</span>
                  <span className="text-[9px] sm:text-xs font-semibold text-gray-900">{tier.loanDurationDays}d</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] sm:text-xs text-gray-500">Ads:</span>
                  <span className="text-[9px] sm:text-xs font-semibold text-gray-900">{tier.hasAds ? 'Yes' : 'No'}</span>
                </div>
              </div>

              {/* Features (top 2 only on mobile) */}
              <ul className="space-y-0.5">
                {tier.features.slice(0, 2).map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-1 text-[9px] sm:text-xs text-gray-700">
                    <span className="text-blue-600 flex-shrink-0 mt-0.5">✓</span>
                    <span className="line-clamp-2 leading-tight">{feature}</span>
                  </li>
                ))}
                {tier.features.length > 2 && (
                  <li className="text-[9px] sm:text-xs text-gray-400 italic">
                    +{tier.features.length - 2} more
                  </li>
                )}
              </ul>
            </button>
          );
        })}
      </div>

      {/* Footer note */}
      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-xl">
        <p className="text-[10px] sm:text-sm text-blue-900 text-center">
          <span className="font-semibold">Free tier includes:</span> 72-hour loan duration, up to 5 items, community access only
        </p>
      </div>
    </div>
  );
}

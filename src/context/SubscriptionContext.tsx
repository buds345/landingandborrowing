import React, { createContext, useContext, useEffect, useState } from 'react';
import { getSubscriptionTier } from '../app/api/subscriptions';

export type SubscriptionTier = 'free' | 'basic' | 'pro' | 'premium';

interface TierConfig {
  id: string;
  maxItems: number;
  loanDurationDays?: number;
  firstNotificationDaysBefore?: number;
  secondNotificationDaysBefore?: number;
  hasAds?: boolean;
}

interface SubscriptionContextType {
  tierId: string;
  config: TierConfig | null;
  canAddItem: (currentCount: number) => boolean;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const SubscriptionProvider: React.FC<{ children: React.ReactNode; user?: any }> = ({ children }) => {
  const { user } = require('./AuthContext').useAuth(); // lazy to avoid circular
  const [tierId, setTierId] = useState<string>(user?.subscriptionTier || 'free');
  const [config, setConfig] = useState<TierConfig | null>(null);

  useEffect(() => {
    const id = user?.subscriptionTier || 'free';
    setTierId(id);
    let mounted = true;
    getSubscriptionTier(id as any)
      .then((t) => {
        if (mounted) setConfig(t as TierConfig);
      })
      .catch(() => {
        // keep null config; callers should fallback
      });
    return () => {
      mounted = false;
    };
  }, [user?.subscriptionTier]);

  const canAddItem = (currentCount: number) => {
    if (!config) return currentCount < 5; // fallback
    return currentCount < (config.maxItems ?? 5);
  };

  return (
    <SubscriptionContext.Provider value={{ tierId, config, canAddItem }}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription must be used within SubscriptionProvider');
  return ctx;
};

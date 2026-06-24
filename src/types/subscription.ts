export type SubscriptionTier = 'free' | 'basic' | 'pro' | 'premium';

export interface SubscriptionTierConfig {
  id: SubscriptionTier;
  name: string;
  description: string;
  price: number;
  billingCycle: 'monthly' | 'annually';
  maxItems: number;
  loanDurationDays: number;
  firstNotificationDaysBefore: number;
  secondNotificationDaysBefore: number;
  hasAds: boolean;
  features: string[];
  color: string;
  icon: 'star' | 'zap' | 'crown' | 'gift';
}

export const SUBSCRIPTION_TIERS: Record<SubscriptionTier, SubscriptionTierConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    description: 'Get started with the basics',
    price: 0,
    billingCycle: 'monthly',
    maxItems: 5,
    loanDurationDays: 3,
    firstNotificationDaysBefore: 2,
    secondNotificationDaysBefore: 0.042, // 1 hour in days
    hasAds: true,
    features: [
      'Up to 5 items',
      '72-hour loan duration',
      'Basic support',
      'Community access',
    ],
    color: 'stone',
    icon: 'gift',
  },
  basic: {
    id: 'basic',
    name: 'Basic',
    description: 'For regular users',
    price: 89,
    billingCycle: 'monthly',
    maxItems: 10,
    loanDurationDays: 90,
    firstNotificationDaysBefore: 60,
    secondNotificationDaysBefore: 1,
    hasAds: false,
    features: [
      'Up to 10 items',
      '3-month loan duration',
      'Priority support',
      'No advertisements',
    ],
    color: 'brown',
    icon: 'zap',
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    description: 'For power users',
    price: 179,
    billingCycle: 'monthly',
    maxItems: 50,
    loanDurationDays: 180,
    firstNotificationDaysBefore: 150,
    secondNotificationDaysBefore: 1,
    hasAds: false,
    features: [
      'Up to 50 items',
      '6-month loan duration',
      '24/7 support',
      'Advanced analytics',
    ],
    color: 'purple',
    icon: 'star',
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    description: 'Unlimited possibilities',
    price: 359,
    billingCycle: 'monthly',
    maxItems: 100,
    loanDurationDays: 365,
    firstNotificationDaysBefore: 330,
    secondNotificationDaysBefore: 1,
    hasAds: false,
    features: [
      'Up to 100 items',
      '12-month loan duration',
      'Dedicated support',
      'Custom integrations',
      'API access',
    ],
    color: 'yellow',
    icon: 'crown',
  },
};

export const TIER_LIST: SubscriptionTier[] = ['free', 'basic', 'pro', 'premium'];

// Shared types for user tier system (client and server)
export type UserTierLevel = 'GENERAL' | 'REGULAR' | 'VIP' | 'VVIP';

export interface UserTier {
  id: string;
  user_id: string | null;
  user_email: string;
  tier_level: UserTierLevel;
  assigned_at: string;
  valid_from: string;
  valid_until: string | null;
  tier_notes: string | null;
  metadata: any;
}

export interface TierBenefit {
  id: string;
  tier_level: UserTierLevel;
  benefit_name: string;
  benefit_description: string;
  benefit_value: string;
  priority: number;
}

// Helper functions for client-side use
export const getTierDisplayName = (tier: UserTierLevel): string => {
  const names: Record<UserTierLevel, string> = {
    GENERAL: 'General',
    REGULAR: 'Regular',
    VIP: 'VIP',
    VVIP: 'VVIP',
  };
  return names[tier];
};

export const getTierBadgeColor = (tier: UserTierLevel) => {
  const colors: Record<UserTierLevel, { bg: string; text: string; border: string }> = {
    GENERAL: {
      bg: 'bg-gray-50',
      text: 'text-gray-700',
      border: 'border-gray-200',
    },
    REGULAR: {
      bg: 'bg-blue-50',
      text: 'text-blue-700',
      border: 'border-blue-200',
    },
    VIP: {
      bg: 'bg-purple-50',
      text: 'text-purple-700',
      border: 'border-purple-200',
    },
    VVIP: {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      border: 'border-amber-200',
    },
  };
  return colors[tier];
};

export const getTierDiscount = (tier: UserTierLevel): number => {
  const discounts: Record<UserTierLevel, number> = {
    GENERAL: 0,
    REGULAR: 0.05,
    VIP: 0.1,
    VVIP: 0.15,
  };
  return discounts[tier];
};

export const getTierBgGradient = (tier: UserTierLevel): string => {
  const gradients: Record<UserTierLevel, string> = {
    GENERAL: 'from-gray-100 to-gray-50',
    REGULAR: 'from-blue-100 to-blue-50',
    VIP: 'from-purple-100 to-purple-50',
    VVIP: 'from-amber-100 to-amber-50',
  };
  return gradients[tier];
};

import React from 'react';
import { getTierDisplayName, getTierBadgeColor, getTierDiscount, type UserTierLevel } from '@/types/userTier';
import { StarRounded } from '@mui/icons-material';

interface UserTierBadgeProps {
  tier: UserTierLevel;
  showDiscount?: boolean;
  className?: string;
}

export function UserTierBadge({
  tier,
  showDiscount = false,
  className = '',
}: UserTierBadgeProps) {
  const displayName = getTierDisplayName(tier);
  const { bg, text, border } = getTierBadgeColor(tier);
  const discount = getTierDiscount(tier);

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${bg} ${text} ${border} text-sm font-medium ${className}`}
    >
      {tier !== 'GENERAL' && (
        <StarRounded className="text-xs" />
      )}
      <span>{displayName}</span>
      {showDiscount && discount > 0 && (
        <span className="ml-1 opacity-75">({Math.round(discount * 100)}% off)</span>
      )}
    </div>
  );
}

interface UserTierInfoProps {
  tier: UserTierLevel;
  email: string;
  showBenefits?: boolean;
  benefits?: Array<{
    benefit_name: string;
    benefit_description?: string;
    benefit_value?: string;
  }>;
}

export function UserTierInfo({
  tier,
  email: _email,
  showBenefits = true,
  benefits = [],
}: UserTierInfoProps) {
  const displayName = getTierDisplayName(tier);
  const discount = getTierDiscount(tier);

  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-emerald-600 font-medium">Customer Tier</p>
          <p className="text-sm text-emerald-900 font-semibold mt-1">{displayName}</p>
          {discount > 0 && (
            <p className="text-xs text-emerald-700 mt-1">
              ✓ {Math.round(discount * 100)}% discount applied
            </p>
          )}
        </div>
        <UserTierBadge tier={tier} />
      </div>

      {showBenefits && benefits.length > 0 && (
        <div className="mt-3 pt-3 border-t border-emerald-200">
          <p className="text-xs font-medium text-emerald-700 mb-2">Benefits:</p>
          <ul className="space-y-1">
            {benefits.map((benefit, idx) => (
              <li key={idx} className="text-xs text-emerald-800 flex items-start gap-2">
                <span className="text-emerald-600 mt-0.5">→</span>
                <span>
                  {benefit.benefit_name}
                  {benefit.benefit_value && ` (${benefit.benefit_value})`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface CustomerTierStatsProps {
  tier: UserTierLevel;
}

export function CustomerTierStats({ tier }: CustomerTierStatsProps) {
  const tiers = [
    { level: 'GENERAL' as UserTierLevel, label: 'General', minBookings: 0 },
    { level: 'REGULAR' as UserTierLevel, label: 'Regular', minBookings: 2 },
    { level: 'VIP' as UserTierLevel, label: 'VIP', minBookings: 5 },
    { level: 'VVIP' as UserTierLevel, label: 'Elite VIP', minBookings: 10 },
  ];

  const currentIndex = tiers.findIndex((t) => t.level === tier);

  return (
    <div className="space-y-3">
      {tiers.map((tierInfo, idx) => {
        const isActive = idx === currentIndex;
        const isFuture = idx > currentIndex;

        return (
          <div
            key={tierInfo.level}
            className={`p-3 rounded-lg border transition-colors ${
              isActive
                ? 'bg-emerald-50 border-emerald-300'
                : isFuture
                  ? 'bg-gray-50 border-gray-300'
                  : 'bg-emerald-100 border-emerald-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`font-medium text-sm ${
                  isActive
                    ? 'text-emerald-900'
                    : isFuture
                      ? 'text-gray-700'
                      : 'text-emerald-800'
                }`}
              >
                {tierInfo.label}
              </span>
              {isActive && (
                <span className="text-xs px-2 py-1 rounded-full bg-emerald-600 text-white font-semibold">
                  Current
                </span>
              )}
            </div>
            {tierInfo.minBookings > 0 && (
              <p className="text-xs text-gray-600 mt-1">
                {tierInfo.minBookings}+ successful bookings
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

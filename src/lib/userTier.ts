import { supabaseAdmin } from './supabase';
import { type UserTierLevel, type UserTier, type TierBenefit } from '@/types/userTier';

// Server-only functions for user tier management

/**
 * Get user tier by email
 */
export async function getUserTierByEmail(email: string): Promise<UserTier | null> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('user_tiers')
      .select('*')
      .eq('user_email', email)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      console.error('[getUserTierByEmail] Supabase error:', error);
    }
    return data as UserTier | null;
  }

  return null;
}

/**
 * Create or update user tier
 */
export async function setUserTier(params: {
  user_email: string;
  user_id?: string | null;
  tier_level: UserTierLevel;
  assigned_by?: string;
  valid_until?: Date | null;
  tier_notes?: string;
  metadata?: any;
}): Promise<UserTier | null> {
  if (!supabaseAdmin) return null;

  try {
    const { data, error } = await supabaseAdmin
      .from('user_tiers')
      .upsert({
        user_id: params.user_id || null,
        user_email: params.user_email,
        tier_level: params.tier_level,
        assigned_by: params.assigned_by || 'system',
        valid_until: params.valid_until || null,
        tier_notes: params.tier_notes || null,
        metadata: params.metadata || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_email' })
      .select('*')
      .single();
    
    if (error) throw error;
    return data as UserTier;
  } catch (error) {
    console.error('[setUserTier] Database error:', error);
    return null;
  }
}

/**
 * Get tier benefits for a specific tier level
 */
export async function getTierBenefits(tier_level: UserTierLevel): Promise<TierBenefit[]> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('tier_benefits')
      .select('*')
      .eq('tier_level', tier_level);

    if (error) {
      console.error('[getTierBenefits] Supabase error:', error);
      return [];
    }
    return data as TierBenefit[];
  }

  return [];
}

/**
 * Determine user tier based on booking history
 * Auto-promote users based on number of successful bookings
 */
export async function determineUserTierFromHistory(email: string): Promise<UserTierLevel> {
  if (!supabaseAdmin) return 'GENERAL';

  try {
    // Count successful bookings
    const { data: bookings, error } = await supabaseAdmin
      .from('bookings_index')
      .select('*', { count: 'exact' })
      .eq('user_email', email)
      .eq('payment_status', 'success');

    if (error) throw error;
    const bookingCount = bookings?.length || 0;

    // Auto-tier logic
    if (bookingCount >= 10) return 'VVIP';
    if (bookingCount >= 5) return 'VIP';
    if (bookingCount >= 2) return 'REGULAR';
    return 'GENERAL';
  } catch (error) {
    console.error('[determineUserTierFromHistory] Database error:', error);
    return 'GENERAL';
  }
}

/**
 * Get tier discount percentage
 */
export function getTierDiscount(tier: UserTierLevel): number {
  const discounts: Record<UserTierLevel, number> = {
    GENERAL: 0,
    REGULAR: 0.05,    // 5%
    VIP: 0.15,        // 15%
    VVIP: 0.20,       // 20%
  };
  return discounts[tier] || 0;
}

/**
 * Get tier priority (lower number = higher priority)
 */
export function getTierPriority(tier: UserTierLevel): number {
  const priorities: Record<UserTierLevel, number> = {
    VVIP: 1,
    VIP: 2,
    REGULAR: 3,
    GENERAL: 4,
  };
  return priorities[tier] || 4;
}

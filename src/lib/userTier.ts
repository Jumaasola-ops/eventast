import { getPg, supabase } from './supabase';
import { type UserTierLevel, type UserTier, type TierBenefit } from '@/types/userTier';

// Server-only functions for user tier management

/**
 * Get user tier by email
 */
export async function getUserTierByEmail(email: string): Promise<UserTier | null> {
  if (supabase) {
    const { data, error } = await supabase
      .from('user_tiers')
      .select('*')
      .eq('user_email', email)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      console.error('[getUserTierByEmail] Supabase error:', error);
    }
    return data as UserTier | null;
  }

  const pg = getPg();
  if (!pg) return null;

  try {
    const client = await pg.connect();
    try {
      const result = await client.query(
        `SELECT * FROM user_tiers 
         WHERE user_email = $1 
         AND (valid_until IS NULL OR valid_until > NOW())
         LIMIT 1`,
        [email]
      );
      return (result.rows[0] as UserTier) || null;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('[getUserTierByEmail] Database error:', error);
    return null;
  }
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
  const pg = getPg();
  if (!pg) return null;

  try {
    const client = await pg.connect();
    try {
      const result = await client.query(
        `INSERT INTO user_tiers (
          user_id, user_email, tier_level, assigned_by, valid_until, tier_notes, metadata
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_email) DO UPDATE SET
          tier_level = EXCLUDED.tier_level,
          assigned_by = EXCLUDED.assigned_by,
          valid_until = EXCLUDED.valid_until,
          tier_notes = EXCLUDED.tier_notes,
          metadata = EXCLUDED.metadata,
          updated_at = NOW()
        RETURNING *`,
        [
          params.user_id || null,
          params.user_email,
          params.tier_level,
          params.assigned_by || 'system',
          params.valid_until || null,
          params.tier_notes || null,
          params.metadata || null,
        ]
      );
      return (result.rows[0] as UserTier) || null;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('[setUserTier] Database error:', error);
    return null;
  }
}

/**
 * Get tier benefits for a specific tier level
 */
export async function getTierBenefits(tier_level: UserTierLevel): Promise<TierBenefit[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('tier_benefits')
      .select('*')
      .eq('tier_level', tier_level);

    if (error) {
      console.error('[getTierBenefits] Supabase error:', error);
      return [];
    }
    return data as TierBenefit[];
  }

  const pg = getPg();
  if (!pg) return [];

  try {
    const client = await pg.connect();
    try {
      const result = await client.query(
        `SELECT * FROM tier_benefits WHERE tier_level = $1`,
        [tier_level]
      );
      return result.rows as TierBenefit[];
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('[getTierBenefits] Database error:', error);
    return [];
  }
}

/**
 * Determine user tier based on booking history
 * Auto-promote users based on number of successful bookings
 */
export async function determineUserTierFromHistory(email: string): Promise<UserTierLevel> {
  const pg = getPg();
  if (!pg) return 'GENERAL';

  try {
    const client = await pg.connect();
    try {
      // Count successful bookings
      const result = await client.query(
        `SELECT COUNT(*) as booking_count 
         FROM bookings_index 
         WHERE user_email = $1 
         AND payment_status = 'success'`,
        [email]
      );

      const bookingCount = parseInt(result.rows[0]?.booking_count || '0', 10);

      // Auto-tier logic
      if (bookingCount >= 10) return 'VVIP';
      if (bookingCount >= 5) return 'VIP';
      if (bookingCount >= 2) return 'REGULAR';
      return 'GENERAL';
    } finally {
      client.release();
    }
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

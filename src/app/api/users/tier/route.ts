import { NextRequest, NextResponse } from 'next/server';
import {
  getUserTierByEmail,
  setUserTier,
  getTierBenefits,
  determineUserTierFromHistory,
} from '@/lib/userTier';
import type { UserTierLevel } from '@/types/userTier';

/**
 * GET /api/users/tier
 * Get the current tier for a user by email
 * Query params: email
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const userTier = await getUserTierByEmail(email);
    
    if (!userTier) {
      // If no explicit tier, try to determine from booking history
      const autoTier = await determineUserTierFromHistory(email);
      const benefits = await getTierBenefits(autoTier);
      
      return NextResponse.json({
        tier: {
          user_email: email,
          tier_level: autoTier,
          assigned_at: new Date().toISOString(),
          valid_from: new Date().toISOString(),
          valid_until: null,
        },
        benefits,
        isAuto: true,
      });
    }

    const benefits = await getTierBenefits(userTier.tier_level);

    return NextResponse.json({
      tier: userTier,
      benefits,
      isAuto: false,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch user tier';
    console.error('[GET /api/users/tier]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/users/tier
 * Set or update a user's tier (admin only)
 * Body: { email, tier_level, valid_until?, tier_notes?, metadata? }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      email,
      tier_level,
      valid_until,
      tier_notes,
      metadata,
      user_id,
    } = body || {};

    if (!email || !tier_level) {
      return NextResponse.json(
        { error: 'Email and tier_level are required' },
        { status: 400 }
      );
    }

    // Validate tier level
    const validTiers: UserTierLevel[] = ['GENERAL', 'REGULAR', 'VIP', 'VVIP'];
    if (!validTiers.includes(tier_level)) {
      return NextResponse.json(
        {
          error: `Invalid tier level. Must be one of: ${validTiers.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const userTier = await setUserTier({
      user_email: email,
      user_id,
      tier_level,
      assigned_by: 'admin',
      valid_until: valid_until ? new Date(valid_until) : null,
      tier_notes,
      metadata,
    });

    if (!userTier) {
      return NextResponse.json(
        { error: 'Failed to set user tier' },
        { status: 500 }
      );
    }

    const benefits = await getTierBenefits(tier_level);

    return NextResponse.json({
      message: `User tier updated to ${tier_level}`,
      tier: userTier,
      benefits,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to set user tier';
    console.error('[POST /api/users/tier]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

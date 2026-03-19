import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, supabaseAdmin } from '@/lib/supabase';
import { getTokenFromRequest, verifyToken } from '@/lib/jwt';

// List public fundraisers with aggregated totals (raised + supporters)
export async function GET(req: NextRequest) {
  try {
    if (!supabaseAdmin) {
      return NextResponse.json({ fundraisers: [] }, { status: 200 });
    }

    await ensureBaseTables();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim();
    const category = (searchParams.get('category') || '').trim();
    const limit = Math.min(Number(searchParams.get('limit')) || 24, 50);

    // Fetch fundraisers
    let query = supabaseAdmin
      .from('fundraisers')
      .select('id, title, slug, category, goal_amount, currency, cover_image_url, status')
      .eq('status', 'live')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (q) {
      query = query.or(`title.ilike.%${q}%,story.ilike.%${q}%`);
    }

    if (category) {
      query = query.eq('category', category);
    }

    const { data: fundraisers, error: fundraisersError } = await query;

    if (fundraisersError) throw fundraisersError;

    // Fetch donations for each fundraiser to calculate totals
    let fundraisersWithTotals = [];
    if (fundraisers && fundraisers.length > 0) {
      const fundraiserIds = fundraisers.map((f: any) => f.id);
      const { data: donations, error: _donationsError } = await supabaseAdmin
        .from('fundraiser_donations')
        .select('fundraiser_id, amount')
        .in('fundraiser_id', fundraiserIds);

      // Calculate totals by fundraiser
      const totalsByFundraiser: Record<string, { raised_amount: number; supporters: number }> = {};
      if (donations) {
        donations.forEach((d: any) => {
          if (!totalsByFundraiser[d.fundraiser_id]) {
            totalsByFundraiser[d.fundraiser_id] = { raised_amount: 0, supporters: 0 };
          }
          totalsByFundraiser[d.fundraiser_id].raised_amount += Number(d.amount) || 0;
          totalsByFundraiser[d.fundraiser_id].supporters += 1;
        });
      }

      fundraisersWithTotals = fundraisers.map((f: any) => ({
        ...f,
        raised_amount: totalsByFundraiser[f.id]?.raised_amount || 0,
        supporters: totalsByFundraiser[f.id]?.supporters || 0,
      }));
    }

    return NextResponse.json({ fundraisers: fundraisersWithTotals }, { status: 200 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to load fundraisers';
    console.error('[GET /api/fundraise]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Create a new fundraiser (requires authenticated organizer)
export async function POST(req: NextRequest) {
  try {
    const token = getTokenFromRequest(req);
    const payload = token ? verifyToken(token) : null;

    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!supabaseAdmin) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });

    await ensureBaseTables();
    const body = await req.json();
    const {
      title,
      story,
      goalAmount,
      currency = 'KES',
      category,
      coverImageUrl,
      status = 'draft',
    } = body || {};

    if (!title || typeof title !== 'string' || !goalAmount || typeof goalAmount !== 'number') {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const safeGoal = Math.max(0, Math.round(goalAmount * 100) / 100);
    if (!Number.isFinite(safeGoal) || safeGoal <= 0) {
      return NextResponse.json({ error: 'Goal amount must be greater than zero' }, { status: 400 });
    }

    function slugify(s: string) {
      return s
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
    }

    const baseSlug = slugify(title);
    let slug = baseSlug || `fundraiser-${Date.now()}`;
    let suffix = 1;

    // Ensure slug uniqueness
    while (true) {
      const { data: existing, error: checkError } = await supabaseAdmin
        .from('fundraisers')
        .select('id')
        .eq('slug', slug)
        .limit(1);

      if (checkError) throw checkError;
      if (!existing || existing.length === 0) break;
      slug = `${baseSlug}-${suffix++}`;
    }

    const { data: fundraiser, error: insertError } = await supabaseAdmin
      .from('fundraisers')
      .insert({
        organizer_id: payload.userId,
        organizer_email: payload.userEmail,
        title,
        slug,
        category: category || null,
        story: story || null,
        goal_amount: safeGoal,
        currency,
        cover_image_url: coverImageUrl || null,
        status,
        metadata: {},
      })
      .select('*')
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({ fundraiser }, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to create fundraiser';
    console.error('[POST /api/fundraise]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


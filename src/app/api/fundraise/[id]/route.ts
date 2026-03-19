import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, supabaseAdmin } from '@/lib/supabase';

// Get a single fundraiser with aggregated totals
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    if (!supabaseAdmin) {
      return NextResponse.json({ fundraiser: null }, { status: 200 });
    }

    await ensureBaseTables();

    // Fetch fundraiser
    const { data: fundraiser, error: fundraiserError } = await supabaseAdmin
      .from('fundraisers')
      .select('*')
      .or(`id.eq.${id},slug.eq.${id}`)
      .limit(1)
      .single();

    if (fundraiserError || !fundraiser) {
      return NextResponse.json({ fundraiser: null }, { status: 404 });
    }

    // Fetch donations to calculate totals
    const { data: donations } = await supabaseAdmin
      .from('fundraiser_donations')
      .select('amount')
      .eq('fundraiser_id', fundraiser.id);

    // Calculate raised amount and supporters
    const raisedAmount = donations?.reduce((sum: number, d: any) => sum + (Number(d.amount) || 0), 0) || 0;
    const supporters = donations?.length || 0;

    const result = {
      ...fundraiser,
      raised_amount: raisedAmount,
      supporters,
    };

    return NextResponse.json({ fundraiser: result }, { status: 200 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to load fundraiser';
    console.error('[GET /api/fundraise/[id]]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


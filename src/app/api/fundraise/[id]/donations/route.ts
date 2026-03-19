import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, supabaseAdmin } from '@/lib/supabase';

// Internal-only key for recording donations from payment flows / webhooks
const { INTERNAL_API_KEY } = process.env;

// List recent public donations for a fundraiser
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    if (!supabaseAdmin) {
      return NextResponse.json({ donations: [] }, { status: 200 });
    }

    await ensureBaseTables();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 50);

    // Fetch fundraiser first
    const { data: fundraiser, error: fundraiserError } = await supabaseAdmin
      .from('fundraisers')
      .select('id')
      .or(`id.eq.${id},slug.eq.${id}`)
      .limit(1)
      .single();

    if (fundraiserError || !fundraiser) {
      return NextResponse.json({ donations: [] }, { status: 200 });
    }

    // Fetch donations
    const { data: donations, error: donationsError } = await supabaseAdmin
      .from('fundraiser_donations')
      .select('id, created_at, donor_name, donor_message, amount, currency')
      .eq('fundraiser_id', fundraiser.id)
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (donationsError) {
      console.error('[GET /api/fundraise/[id]/donations]', donationsError);
      return NextResponse.json({ donations: [] }, { status: 200 });
    }

    return NextResponse.json({ donations: donations || [] }, { status: 200 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to load donations';
    console.error('[GET /api/fundraise/[id]/donations]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Record a donation after a successful payment.
// This should be called from secure server-side flows (e.g., payment webhooks),
// not directly from the browser.
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    if (!INTERNAL_API_KEY) {
      return NextResponse.json({ error: 'Internal API not configured' }, { status: 500 });
    }

    const apiKey = req.headers.get('x-internal-secret');
    if (!apiKey || apiKey !== INTERNAL_API_KEY) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!supabaseAdmin) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });

    await ensureBaseTables();
    const body = await req.json();
    const {
      amount,
      currency = 'KES',
      donorName,
      donorMessage,
      country,
      paymentProvider,
      paymentReference,
      isPublic = true,
    } = body || {};

    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    const safeAmount = Math.max(0, Math.round(amount * 100) / 100);

    // Find fundraiser
    const { data: fundraiser, error: fundraiserError } = await supabaseAdmin
      .from('fundraisers')
      .select('id')
      .or(`id.eq.${id},slug.eq.${id}`)
      .limit(1)
      .single();

    if (fundraiserError || !fundraiser) {
      return NextResponse.json({ error: 'Fundraiser not found' }, { status: 404 });
    }

    // Insert donation
    const { data: donation, error: insertError } = await supabaseAdmin
      .from('fundraiser_donations')
      .insert({
        fundraiser_id: fundraiser.id,
        donor_name: donorName || null,
        donor_message: donorMessage || null,
        amount: safeAmount,
        currency,
        country: country || null,
        payment_provider: paymentProvider || null,
        payment_reference: paymentReference || null,
        is_public: Boolean(isPublic),
      })
      .select('id, created_at, donor_name, donor_message, amount, currency')
      .single();

    if (insertError) {
      console.error('[POST /api/fundraise/[id]/donations] Insert error:', insertError);
      throw insertError;
    }

    return NextResponse.json({ donation }, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to record donation';
    console.error('[POST /api/fundraise/[id]/donations]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


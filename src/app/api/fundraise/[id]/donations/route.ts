import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '@/lib/supabase';

// Internal-only key for recording donations from payment flows / webhooks
const { INTERNAL_API_KEY } = process.env;

// List recent public donations for a fundraiser
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const pg = getPg();
    if (!pg) {
      return NextResponse.json({ donations: [] }, { status: 200 });
    }

    await ensureBaseTables();
    const client = await pg.connect();
    try {
      const { searchParams } = new URL(req.url);
      const limit = Math.min(Number(searchParams.get('limit')) || 20, 50);

      const sql = `
        SELECT
          d.id,
          d.created_at,
          d.donor_name,
          d.donor_message,
          d.amount,
          d.currency
        FROM fundraiser_donations d
        JOIN fundraisers f
          ON f.id = d.fundraiser_id
        WHERE (f.id = $1 OR f.slug = $1)
          AND d.is_public = true
        ORDER BY d.created_at DESC
        LIMIT $2
      `;

      const result = await client.query(sql, [id, limit]);
      return NextResponse.json({ donations: result.rows }, { status: 200 });
    } finally {
      client.release();
    }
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

    const pg = getPg();
    if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });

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

    const client = await pg.connect();
    try {
      const fundraiserRes = await client.query('SELECT id FROM fundraisers WHERE id = $1 OR slug = $1 LIMIT 1', [id]);
      if (fundraiserRes.rowCount === 0) {
        return NextResponse.json({ error: 'Fundraiser not found' }, { status: 404 });
      }
      const fundraiserId = fundraiserRes.rows[0].id;

      const insert = await client.query(
        `INSERT INTO fundraiser_donations (
          fundraiser_id,
          donor_name,
          donor_message,
          amount,
          currency,
          country,
          payment_provider,
          payment_reference,
          is_public
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
        RETURNING id, created_at, donor_name, donor_message, amount, currency`,
        [
          fundraiserId,
          donorName || null,
          donorMessage || null,
          safeAmount,
          currency,
          country || null,
          paymentProvider || null,
          paymentReference || null,
          Boolean(isPublic),
        ]
      );

      return NextResponse.json({ donation: insert.rows[0] }, { status: 201 });
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to record donation';
    console.error('[POST /api/fundraise/[id]/donations]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}



import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '@/lib/supabase';

// Get a single fundraiser with aggregated totals
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const pg = getPg();
    if (!pg) {
      return NextResponse.json({ fundraiser: null }, { status: 200 });
    }

    await ensureBaseTables();
    const client = await pg.connect();
    try {
      const sql = `
        SELECT
          f.*,
          COALESCE(SUM(d.amount), 0) AS raised_amount,
          COUNT(d.*) AS supporters
        FROM fundraisers f
        LEFT JOIN fundraiser_donations d
          ON d.fundraiser_id = f.id
        WHERE f.id = $1 OR f.slug = $1
        GROUP BY f.id
        LIMIT 1
      `;
      const result = await client.query(sql, [id]);
      if (result.rowCount === 0) {
        return NextResponse.json({ fundraiser: null }, { status: 404 });
      }
      return NextResponse.json({ fundraiser: result.rows[0] }, { status: 200 });
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to load fundraiser';
    console.error('[GET /api/fundraise/[id]]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}



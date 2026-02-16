import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '@/lib/supabase';
import { getTokenFromRequest, verifyToken } from '@/lib/jwt';

// List public fundraisers with aggregated totals (raised + supporters)
export async function GET(req: NextRequest) {
  try {
    const pg = getPg();
    if (!pg) {
      return NextResponse.json({ fundraisers: [] }, { status: 200 });
    }

    await ensureBaseTables();
    const client = await pg.connect();
    try {
      const { searchParams } = new URL(req.url);
      const q = (searchParams.get('q') || '').trim();
      const category = (searchParams.get('category') || '').trim();
      const limit = Math.min(Number(searchParams.get('limit')) || 24, 50);

      const values: any[] = ['live'];
      const where: string[] = ['f.status = $1'];

      if (q) {
        values.push(`%${q.toLowerCase()}%`);
        where.push(`(lower(f.title) LIKE $${values.length} OR lower(f.story) LIKE $${values.length})`);
      }

      if (category) {
        values.push(category);
        where.push(`f.category = $${values.length}`);
      }

      values.push(limit);

      const sql = `
        SELECT
          f.id,
          f.title,
          f.slug,
          f.category,
          f.goal_amount,
          f.currency,
          f.cover_image_url,
          f.status,
          COALESCE(SUM(d.amount), 0) AS raised_amount,
          COUNT(d.*) AS supporters
        FROM fundraisers f
        LEFT JOIN fundraiser_donations d
          ON d.fundraiser_id = f.id
        WHERE ${where.join(' AND ')}
        GROUP BY f.id
        ORDER BY f.created_at DESC
        LIMIT $${values.length}
      `;

      const result = await client.query(sql, values);
      return NextResponse.json({ fundraisers: result.rows }, { status: 200 });
    } finally {
      client.release();
    }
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

    const pg = getPg();
    if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });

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

    const client = await pg.connect();
    try {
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
        const existing = await client.query('SELECT 1 FROM fundraisers WHERE slug = $1 LIMIT 1', [slug]);
        if (existing.rowCount === 0) break;
        slug = `${baseSlug}-${suffix++}`;
      }

      const insert = await client.query(
        `INSERT INTO fundraisers (
          organizer_id,
          organizer_email,
          title,
          slug,
          category,
          story,
          goal_amount,
          currency,
          cover_image_url,
          status,
          metadata
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        RETURNING *`,
        [
          payload.userId,
          payload.userEmail,
          title,
          slug,
          category || null,
          story || null,
          safeGoal,
          currency,
          coverImageUrl || null,
          status,
          {},
        ]
      );

      const fundraiser = insert.rows[0];
      return NextResponse.json({ fundraiser }, { status: 201 });
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to create fundraiser';
    console.error('[POST /api/fundraise]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}



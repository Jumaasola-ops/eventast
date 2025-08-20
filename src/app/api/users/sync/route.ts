import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '../../../../lib/supabase';

// Upserts a user record into the database and ensures base tables exist.
// Body: { externalId?: string, email?: string, name?: string, phone?: string, imageUrl?: string, role?: string }
// Returns: { user: {...} }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const externalId = typeof body.externalId === 'string' ? body.externalId : undefined;
    const email = typeof body.email === 'string' ? body.email : undefined;
    const name = typeof body.name === 'string' ? body.name : undefined;
    const phone = typeof body.phone === 'string' ? body.phone : undefined;
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl : undefined;
    const role = typeof body.role === 'string' ? body.role : undefined;

    if (!email && !externalId) {
      return NextResponse.json({ error: 'email or externalId is required' }, { status: 400 });
    }

    await ensureBaseTables();
    const pg = getPg();
    if (!pg) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }

    await pg.connect();
    try {
      // Prefer upsert by email when provided (unique constraint), otherwise fallback to externalId lookup
      if (email) {
        const res = await pg.query(
          `insert into users (external_id, email, name, phone, image_url, role)
           values ($1, $2, $3, $4, $5, coalesce($6, 'attendee'))
           on conflict (email) do update set
             external_id = excluded.external_id,
             name = excluded.name,
             phone = excluded.phone,
             image_url = excluded.image_url,
             role = coalesce(excluded.role, users.role),
             updated_at = now()
           returning id, created_at, updated_at, external_id, email, name, phone, image_url, role`,
          [externalId ?? null, email, name ?? null, phone ?? null, imageUrl ?? null, role ?? null]
        );
        const user = res.rows[0];
        return NextResponse.json({ user }, { status: 200 });
      }

      // No email: try to find existing by external_id, else insert
      const found = await pg.query(`select id, created_at, updated_at, external_id, email, name, phone, image_url, role from users where external_id = $1 limit 1`, [externalId]);
      if (found.rowCount && found.rows[0]) {
        const row = found.rows[0];
        const upd = await pg.query(
          `update users set
             name = coalesce($2, name),
             phone = coalesce($3, phone),
             image_url = coalesce($4, image_url),
             role = coalesce($5, role),
             updated_at = now()
           where id = $1
           returning id, created_at, updated_at, external_id, email, name, phone, image_url, role`,
          [row.id, name ?? null, phone ?? null, imageUrl ?? null, role ?? null]
        );
        return NextResponse.json({ user: upd.rows[0] }, { status: 200 });
      }

      const ins = await pg.query(
        `insert into users (external_id, email, name, phone, image_url, role)
         values ($1, $2, $3, $4, $5, coalesce($6, 'attendee'))
         returning id, created_at, updated_at, external_id, email, name, phone, image_url, role`,
        [externalId ?? null, null, name ?? null, phone ?? null, imageUrl ?? null, role ?? null]
      );
      return NextResponse.json({ user: ins.rows[0] }, { status: 201 });
    } finally {
      await pg.end();
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to sync user';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

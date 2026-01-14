import { NextRequest, NextResponse } from "next/server";
import { ensureBaseTables, getPg } from '@/lib/supabase';

// POST body: { externalId?: string, email?: string, name?: string, imageUrl?: string }
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      externalId?: string;
      email?: string;
      name?: string;
      imageUrl?: string;
    };

    const externalId = body.externalId ? String(body.externalId) : null;
    const email = body.email ? String(body.email) : null;
    const name = body.name ? String(body.name) : null;
    const imageUrl = body.imageUrl ? String(body.imageUrl) : null;

    await ensureBaseTables();
    const pg = getPg();
    if (!pg) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

    const client = await pg.connect();
    try {
      // Prefer upsert by email when available; otherwise insert/update by external_id fallback
      let res;
      if (email) {
        res = await client.query(
          `insert into users (external_id, email, name, image_url)
           values ($1, $2, $3, $4)
           on conflict (email) do update set
             external_id = excluded.external_id,
             name = excluded.name,
             image_url = excluded.image_url,
             updated_at = now()
           returning id, created_at, updated_at, external_id, email, name, phone, image_url, role, coalesce(status,'active') as status`,
          [externalId, email, name, imageUrl]
        );
      } else if (externalId) {
        // No email: try update-first by external_id; if not found, insert a new row with null email
        const upd = await client.query(
          `update users set name = coalesce($2, name), image_url = coalesce($3, image_url), updated_at = now()
           where external_id = $1
           returning id, created_at, updated_at, external_id, email, name, phone, image_url, role, coalesce(status,'active') as status`,
          [externalId, name, imageUrl]
        );
        if (upd.rowCount > 0) {
          res = upd;
        } else {
          res = await client.query(
            `insert into users (external_id, email, name, image_url)
             values ($1, $2, $3, $4)
             returning id, created_at, updated_at, external_id, email, name, phone, image_url, role, coalesce(status,'active') as status`,
            [externalId, null, name, imageUrl]
          );
        }
      } else {
        return NextResponse.json({ error: "externalId or email required" }, { status: 400 });
      }

      return NextResponse.json({ user: res.rows[0] }, { status: 200 });
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "User sync error";
    console.error('[POST /api/users/sync]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

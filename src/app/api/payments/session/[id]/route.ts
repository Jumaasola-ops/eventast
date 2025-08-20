import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '../../../../../lib/supabase';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pg = getPg();
  if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
  await pg.connect();
  try {
    await ensureBaseTables();
    const res = await pg.query('select id, status, provider_reference, authorization_url from payments_sessions where id = $1 limit 1', [id]);
    if (res.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ session: res.rows[0] });
  } finally {
    await pg.end();
  }
}



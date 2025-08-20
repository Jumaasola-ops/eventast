import { NextRequest, NextResponse } from 'next/server';
import { supabase, ensureBaseTables, getPg } from '../../../../lib/supabase';
import { getBookingByCode as getMemoryBookingByCode, getEvent as getMemoryEvent } from '../../../../lib/db';

export async function GET(_: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!code) return NextResponse.json({ error: 'Missing code' }, { status: 400 });

  if (supabase) {
    try {
      await ensureBaseTables();
      const pg = getPg();
      if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
      await pg.connect();
      try {
        const idx = await pg.query('select * from bookings_index where code = $1 limit 1', [code]);
        if (idx.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
        type Row = {
          code: string;
          event_id: string;
          user_email: string;
          user_name: string | null;
          tier: string;
          price: string | number;
          quantity: number;
          total: string | number;
          payment_method?: string | null;
          payment_status?: string | null;
          payment_reference?: string | null;
        };
        const row = idx.rows[0] as Row;
        const { data: event, error } = await supabase.from('events').select('*').eq('id', row.event_id).single();
        if (error || !event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
        return NextResponse.json({ booking: {
          code: row.code,
          userEmail: row.user_email,
          userName: row.user_name,
          tier: row.tier,
          price: Number(row.price),
          quantity: Number(row.quantity),
          total: Number(row.total),
          eventId: String(row.event_id),
          paymentMethod: row.payment_method ?? null,
          paymentStatus: row.payment_status ?? null,
          paymentReference: row.payment_reference ?? null
        }, event });
      } finally {
        await pg.end();
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch booking';
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  const mem = getMemoryBookingByCode(code);
  if (!mem) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const event = getMemoryEvent(mem.eventId);
  return NextResponse.json({ booking: mem, event });
}



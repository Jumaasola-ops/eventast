import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent, createBooking as createMemoryBooking } from '../../../lib/db';
import { sendTicketEmail } from '../../../lib/email';
import { supabase, ensureBaseTables, ensurePerEventTables, getPg } from '../../../lib/supabase';

function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`.toUpperCase();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { eventId, userEmail, userName, tier, price, quantity } = body || {};
    if (!eventId || !userEmail || !tier || typeof price !== 'number' || typeof quantity !== 'number') {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (supabase) {
      await ensureBaseTables();
      const { data: event, error } = await supabase.from('events').select('*').eq('id', eventId).single();
      if (error || !event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

      const code = uid('TKT');
      await ensurePerEventTables(eventId);

      // Insert into per-event bookings table via Postgres client
      const safeId = String(eventId).replace(/[^a-zA-Z0-9_-]/g, '');
      const bookingsTable = `e_${safeId}_bookings`;
      const pg = getPg();
      if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
      await pg.connect();
      try {
        const total = Math.max(0, Math.round(price * quantity * 100)) / 100;
        await pg.query(
          `insert into ${bookingsTable} (user_email, user_name, tier, price, quantity, total, code, status, payment_status)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [userEmail, userName ?? null, tier, price, quantity, total, code, 'confirmed', 'success']
        );

        // Index into global table for lookup by code
        await pg.query(
          `insert into bookings_index (code, event_id, user_email, user_name, tier, price, quantity, total, payment_status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (code) do nothing`,
          [code, eventId, userEmail, userName ?? null, tier, price, quantity, total, 'success']
        );

        await sendTicketEmail({
          to: userEmail,
          event: { title: event.title, date: event.date, time: event.time, venue: event.venue },
          booking: { code, tier, quantity, total },
        });

        return NextResponse.json({ booking: { code, userEmail, userName, tier, price, quantity, total } }, { status: 201 });
      } finally {
        await pg.end();
      }
    }

    // Fallback: in-memory store
    const memEvent = getMemoryEvent(String(eventId));
    if (!memEvent) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    const booking = createMemoryBooking({ eventId: memEvent.id, userEmail, userName, tier, price, quantity });
    await sendTicketEmail({
      to: userEmail,
      event: { title: memEvent.title, date: memEvent.date, time: memEvent.time, venue: memEvent.venue },
      booking: { code: booking.code, tier: booking.tier, quantity: booking.quantity, total: booking.total },
    });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to create booking';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent, createBooking as createMemoryBooking } from '@/lib/db';
import { sendTicketEmail } from '@/lib/emailTemplates';
import { ensureBaseTables, ensurePerEventTables, getPg } from '@/lib/supabase';

function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`.toUpperCase();
}

function generateTicketCode(transactionId?: string): string {
  // Start with E_AST prefix
  // If transaction ID provided, use first 6 chars
  // Add 4-char random suffix for uniqueness
  const txnPart = transactionId ? transactionId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() : Math.random().toString(36).slice(2, 6).toUpperCase();
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `E_AST_${txnPart}_${randomSuffix}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { eventId, userEmail, userName, tier, price, quantity } = body || {};
    if (!eventId || !userEmail || !tier || typeof price !== 'number' || typeof quantity !== 'number') {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const pg = getPg();
    if (pg) {
      await ensureBaseTables();
      const pgClient = await pg.connect();
      try {
        const eventResult = await pgClient.query('SELECT * FROM events WHERE id = $1', [eventId]);
        if (eventResult.rows.length === 0) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
        const event = eventResult.rows[0];

        const code = generateTicketCode();
        await ensurePerEventTables(eventId);

        // Insert into per-event bookings table via Postgres client
        const safeId = String(eventId).replace(/[^a-zA-Z0-9_-]/g, '');
        const bookingsTable = `e_${safeId}_bookings`;
        const total = Math.max(0, Math.round(price * quantity * 100)) / 100;
        await pgClient.query(
          `insert into ${bookingsTable} (user_email, user_name, tier, price, quantity, total, code, status, payment_status)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [userEmail, userName ?? null, tier, price, quantity, total, code, 'confirmed', 'success']
        );

        // Index into global table for lookup by code
        await pgClient.query(
          `insert into bookings_index (code, event_id, user_email, user_name, tier, price, quantity, total, payment_status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (code) do nothing`,
          [code, eventId, userEmail, userName ?? null, tier, price, quantity, total, 'success']
        );

        await sendTicketEmail({
          to: userEmail,
          event: { title: event.title, date: event.date, time: event.time, venue: event.venue },
          booking: { code, tier, quantity, total },
          customerName: userName || userEmail,
          transactionId: code,
        });

        return NextResponse.json({ booking: { code, userEmail, userName, tier, price, quantity, total } }, { status: 201 });
      } finally {
        pgClient.release();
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

import { NextRequest, NextResponse } from 'next/server';
import { createBooking as createMemoryBooking } from '@/lib/db';
import { sendTicketEmail } from '@/lib/emailTemplates';
import { ensureBaseTables, ensurePerEventTables, getPg } from '@/lib/supabase';

function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`.toUpperCase();
}

export async function GET(_req: NextRequest) {
  try {
    await ensureBaseTables();
    const pg = getPg();
    if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });

    const client = await pg.connect();
    try {
      const res = await client.query(
        `SELECT code, created_at, event_id, user_email, user_name, tier, price, quantity, total, payment_status, payment_method, payment_reference
         FROM bookings_index
         ORDER BY created_at DESC`
      );

      const bookings = res.rows.map((row: any) => ({
        code: String(row.code),
        createdAt: String(row.created_at),
        eventId: String(row.event_id),
        userEmail: String(row.user_email),
        userName: row.user_name ? String(row.user_name) : null,
        tier: String(row.tier),
        price: Number(row.price),
        quantity: Number(row.quantity),
        total: Number(row.total),
        paymentStatus: row.payment_status ? String(row.payment_status) : null,
        paymentMethod: row.payment_method ? String(row.payment_method) : null,
        paymentReference: row.payment_reference ? String(row.payment_reference) : null,
      }));

      return NextResponse.json(bookings);
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to fetch bookings';
    console.error('[GET /api/bookings]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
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

        const code = uid('TKT');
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

        return NextResponse.json({ booking: { code, eventId, userEmail, userName, tier, price, quantity, total } }, { status: 201 });
      } finally {
        pgClient.release();
      }
    }

    // Fallback to in-memory
    const mem = createMemoryBooking({ eventId, userEmail, userName, tier, price, quantity });
    await sendTicketEmail({
      to: userEmail,
      event: { title: 'Event', date: '', time: '', venue: '' },
      booking: { code: mem.code, tier: mem.tier, quantity: mem.quantity, total: mem.total },
      customerName: userName || userEmail,
      transactionId: mem.code,
    });
    return NextResponse.json({ booking: mem }, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to create booking';
    console.error('[POST /api/bookings]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

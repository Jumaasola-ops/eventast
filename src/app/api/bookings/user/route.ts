import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '@/lib/supabase';

type EventRow = {
  id: string;
  title: string;
  date: string;
  time?: string | null;
  venue: string;
  banner_url?: string | null;
  category?: string | null;
};

type BookingIdxRow = {
  code: string;
  created_at: string;
  event_id: string;
  user_email: string;
  user_name: string | null;
  tier: string;
  price: string | number;
  quantity: number;
  total: string | number;
  payment_status?: string | null;
  payment_method?: string | null;
  payment_reference?: string | null;
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');
    if (!email) return NextResponse.json({ error: 'email is required' }, { status: 400 });

    await ensureBaseTables();
    const pg = getPg();
    if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });

    const client = await pg.connect();
    try {
      const res = await client.query(
        `select code, created_at, event_id, user_email, user_name, tier, price, quantity, total, payment_status, payment_method, payment_reference
         from bookings_index
         where user_email = $1
         order by created_at desc`,
        [email]
      );

      const eventIds = Array.from(new Set(res.rows.map((r: BookingIdxRow) => String(r.event_id))));
      const eventsById: Record<string, EventRow> = {};
      if (eventIds.length) {
        const eventsResult = await client.query(
          'SELECT id, title, date, time, venue, banner_url, category FROM events WHERE id = ANY($1)',
          [eventIds]
        );
        eventsResult.rows.forEach((e: any) => { const row = e as unknown as EventRow; eventsById[String(row.id)] = row; });
      }

      const bookings = res.rows.map((r: BookingIdxRow) => ({
        code: String(r.code),
        createdAt: String(r.created_at),
        eventId: String(r.event_id),
        userEmail: String(r.user_email),
        userName: r.user_name ? String(r.user_name) : null,
        tier: String(r.tier),
        price: Number(r.price),
        quantity: Number(r.quantity),
        total: Number(r.total),
        paymentStatus: r.payment_status ? String(r.payment_status) : null,
        paymentMethod: r.payment_method ? String(r.payment_method) : null,
        paymentReference: r.payment_reference ? String(r.payment_reference) : null,
        event: eventsById[String(r.event_id)] ?? null,
      }));

      return NextResponse.json({ bookings });
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to fetch user bookings';
    console.error('[GET /api/bookings/user]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

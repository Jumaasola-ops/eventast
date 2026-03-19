import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, ensureBaseTables } from '@/lib/supabase';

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

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }

    await ensureBaseTables();

    // Fetch bookings for user
    const { data: bookingsData, error: bookingsError } = await supabaseAdmin
      .from('bookings_index')
      .select('code, created_at, event_id, user_email, user_name, tier, price, quantity, total, payment_status, payment_method, payment_reference')
      .eq('user_email', email)
      .order('created_at', { ascending: false });

    if (bookingsError) {
      console.error('[GET /backend/bookings/user] Bookings query error:', bookingsError);
      throw bookingsError;
    }

    const bookings = bookingsData || [];
    const eventIds = Array.from(new Set(bookings.map((b: any) => String(b.event_id))));
    const eventsById: Record<string, EventRow> = {};

    // Fetch event details if there are bookings
    if (eventIds.length > 0) {
      const { data: events, error: eventsError } = await supabaseAdmin
        .from('events')
        .select('id, title, date, time, venue, banner_url, category')
        .in('id', eventIds);

      if (eventsError) {
        console.error('[GET /backend/bookings/user] Events query error:', eventsError);
      } else if (events) {
        events.forEach((e: any) => {
          eventsById[String(e.id)] = e as EventRow;
        });
      }
    }

    const formatted = bookings.map((r: any) => ({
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

    return NextResponse.json({ bookings: formatted });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to fetch user bookings';
    console.error('[GET /backend/bookings/user] Error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

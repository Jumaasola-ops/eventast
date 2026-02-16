import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '@/lib/supabase';

/**
 * GET /backend/bookings/[code]
 * 
 * Lookup a booking by its unique code for QR scanning verification.
 * Returns booking details including event info for display.
 * 
 * Query params:
 * - checkIn (optional): Pass true to mark ticket as scanned/checked in
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const url = new URL(req.url);
    const shouldCheckIn = url.searchParams.get('checkIn') === 'true';

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ error: 'Invalid code' }, { status: 400 });
    }

    const pg = getPg();
    if (!pg) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }

    const client = await pg.connect();
    try {
      await ensureBaseTables();

      // 1. Lookup booking in bookings_index
      const bookingRes = await client.query(
        `SELECT code, event_id, user_email, user_name, tier, price, quantity, total, payment_status, checked_in_at
         FROM bookings_index
         WHERE code = $1
         LIMIT 1`,
        [code.toUpperCase()]
      );

      interface BookingRow {
        code: string;
        event_id: string;
        user_email: string;
        user_name: string | null;
        tier: string;
        price: number;
        quantity: number;
        total: number;
        payment_status: string;
        checked_in_at: string | null;
      }

      const booking = bookingRes.rows[0] as BookingRow | undefined;

      if (!booking) {
        return NextResponse.json(
          { error: 'Booking not found' },
          { status: 404 }
        );
      }

      // 2. Lookup event details
      const eventRes = await client.query(
        `SELECT id, title, date, time, venue, category, description, banner_url, capacity, organizer, contact
         FROM events
         WHERE id = $1
         LIMIT 1`,
        [booking.event_id]
      );

      interface EventRow {
        id: string;
        title: string;
        date: string;
        time: string | null;
        venue: string;
        category: string | null;
        description: string | null;
        banner_url: string | null;
        capacity: number | null;
        organizer: string | null;
        contact: string | null;
      }

      const event = eventRes.rows[0] as EventRow | undefined;

      if (!event) {
        return NextResponse.json(
          { error: 'Event not found' },
          { status: 404 }
        );
      }

      // 3. Check if already checked in
      const alreadyCheckedIn = !!booking.checked_in_at;

      // 4. If checkIn flag is set, update check-in status
      if (shouldCheckIn && !alreadyCheckedIn) {
        const now = new Date().toISOString();
        await client.query(
          `UPDATE bookings_index
           SET checked_in_at = $1, updated_at = now()
           WHERE code = $2`,
          [now, code.toUpperCase()]
        );

        return NextResponse.json(
          {
            booking: {
              code: booking.code,
              userEmail: booking.user_email,
              userName: booking.user_name,
              tier: booking.tier,
              price: booking.price,
              quantity: booking.quantity,
              total: booking.total,
              paymentStatus: booking.payment_status,
              checkedInAt: now,
              alreadyWasCheckedIn: false,
            },
            event: {
              id: event.id,
              title: event.title,
              date: event.date,
              time: event.time,
              venue: event.venue,
              category: event.category,
              organizer: event.organizer,
              banner_url: event.banner_url,
            },
            checkInResult: {
              success: true,
              message: 'Ticket checked in successfully',
              previouslyCheckedIn: false,
            },
          },
          { status: 200 }
        );
      } else if (shouldCheckIn && alreadyCheckedIn) {
        // Already checked in
        return NextResponse.json(
          {
            booking: {
              code: booking.code,
              userEmail: booking.user_email,
              userName: booking.user_name,
              tier: booking.tier,
              price: booking.price,
              quantity: booking.quantity,
              total: booking.total,
              paymentStatus: booking.payment_status,
              checkedInAt: booking.checked_in_at,
              alreadyWasCheckedIn: true,
            },
            event: {
              id: event.id,
              title: event.title,
              date: event.date,
              time: event.time,
              venue: event.venue,
              category: event.category,
              organizer: event.organizer,
              banner_url: event.banner_url,
            },
            checkInResult: {
              success: true,
              message: 'Ticket already checked in',
              previouslyCheckedIn: true,
              checkedInAt: booking.checked_in_at,
            },
          },
          { status: 200 }
        );
      }

      // 5. Return booking details (for lookup without check-in)
      return NextResponse.json(
        {
          booking: {
            code: booking.code,
            userEmail: booking.user_email,
            userName: booking.user_name,
            tier: booking.tier,
            price: booking.price,
            quantity: booking.quantity,
            total: booking.total,
            paymentStatus: booking.payment_status,
            checkedInAt: booking.checked_in_at,
          },
          event: {
            id: event.id,
            title: event.title,
            date: event.date,
            time: event.time,
            venue: event.venue,
            category: event.category,
            organizer: event.organizer,
            banner_url: event.banner_url,
          },
        },
        { status: 200 }
      );
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to lookup booking';
    console.error('[GET /backend/bookings/[code]]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

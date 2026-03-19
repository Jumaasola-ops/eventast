import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, ensureBaseTables } from '@/lib/supabase';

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

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }

    await ensureBaseTables();

    // 1. Lookup booking in bookings_index
    const { data: bookings, error: bookingError } = await supabaseAdmin
      .from('bookings_index')
      .select('code, event_id, user_email, user_name, tier, price, quantity, total, payment_status, checked_in_at')
      .eq('code', code.toUpperCase())
      .limit(1);

    if (bookingError || !bookings || bookings.length === 0) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    const booking = bookings[0] as any;

    // 2. Lookup event details
    const { data: events, error: eventError } = await supabaseAdmin
      .from('events')
      .select('id, title, date, time, venue, category, description, banner_url, capacity, organizer, contact')
      .eq('id', booking.event_id)
      .limit(1);

    if (eventError || !events || events.length === 0) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      );
    }

    const event = events[0] as any;

    // 3. Check if already checked in
    const alreadyCheckedIn = !!booking.checked_in_at;

    // 4. If checkIn flag is set, update check-in status
    if (shouldCheckIn && !alreadyCheckedIn) {
      const now = new Date().toISOString();
      const { error: updateError } = await supabaseAdmin
        .from('bookings_index')
        .update({
          checked_in_at: now,
          updated_at: now,
        })
        .eq('code', code.toUpperCase());

      if (updateError) {
        console.error('[GET /backend/bookings/[code]] Check-in update error:', updateError);
        throw updateError;
      }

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
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to lookup booking';
    console.error('[GET /backend/bookings/[code]]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

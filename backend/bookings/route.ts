import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent, createBooking as createMemoryBooking } from '@/lib/db';
import { sendTicketEmail } from '@/lib/emailTemplates';
import { supabaseAdmin, ensureBaseTables } from '@/lib/supabase';

function generateTicketCode(transactionId?: string): string {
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

    if (!supabaseAdmin) {
      console.log('[POST /backend/bookings] Supabase not configured, using in-memory store');
      const memEvent = getMemoryEvent(String(eventId));
      if (!memEvent) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
      const booking = createMemoryBooking({ eventId: memEvent.id, userEmail, userName, tier, price, quantity });
      await sendTicketEmail({
        to: userEmail,
        event: { title: memEvent.title, date: memEvent.date, time: memEvent.time, venue: memEvent.venue },
        booking: { code: booking.code, tier: booking.tier, quantity: booking.quantity, total: booking.total },
      });
      return NextResponse.json({ booking }, { status: 201 });
    }

    await ensureBaseTables();

    // Get event from Supabase
    const { data: events, error: eventError } = await supabaseAdmin
      .from('events')
      .select('*')
      .eq('id', eventId)
      .limit(1);

    if (eventError || !events || events.length === 0) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const event = events[0];
    const code = generateTicketCode();
    const total = Math.max(0, Math.round(price * quantity * 100)) / 100;

    // Insert into global bookings index
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from('bookings_index')
      .insert([{
        code,
        event_id: eventId,
        user_email: userEmail,
        user_name: userName ?? null,
        tier,
        price,
        quantity,
        total,
        payment_status: 'success',
        payment_method: 'direct',
      }])
      .select()
      .limit(1);

    if (bookingError || !booking) {
      console.error('[POST /backend/bookings] Booking insert error:', bookingError);
      throw new Error('Failed to create booking');
    }

    // Send ticket email
    await sendTicketEmail({
      to: userEmail,
      event: { title: event.title, date: event.date, time: event.time, venue: event.venue },
      booking: { code, tier, quantity, total },
      customerName: userName || userEmail,
      transactionId: code,
    });

    return NextResponse.json({ 
      booking: { code, userEmail, userName, tier, price, quantity, total, paymentStatus: 'success' } 
    }, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to create booking';
    console.error('[POST /backend/bookings] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { createBooking as createMemoryBooking } from '@/lib/db';
import { sendTicketEmail } from '@/lib/emailTemplates';
import { supabaseAdmin, ensureBaseTables } from '@/lib/supabase';

function generateTicketCode(transactionId?: string): string {
  const txnPart = transactionId ? transactionId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() : Math.random().toString(36).slice(2, 6).toUpperCase();
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `E_AST_${txnPart}_${randomSuffix}`;
}

export async function GET(_req: NextRequest) {
  try {
    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }

    await ensureBaseTables();

    const { data: bookings, error } = await supabaseAdmin
      .from('bookings_index')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[GET /api/bookings] Supabase error:', error);
      throw error;
    }

    const formatted = (bookings || []).map((row: any) => ({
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

    return NextResponse.json(formatted);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to fetch bookings';
    console.error('[GET /api/bookings] Error:', msg);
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

    if (!supabaseAdmin) {
      console.log('[POST /api/bookings] Supabase not configured, using in-memory store');
      const mem = createMemoryBooking({ eventId, userEmail, userName, tier, price, quantity });
      await sendTicketEmail({
        to: userEmail,
        event: { title: 'Event', date: '', time: '', venue: '' },
        booking: { code: mem.code, tier: mem.tier, quantity: mem.quantity, total: mem.total },
        customerName: userName || userEmail,
        transactionId: mem.code,
      });
      return NextResponse.json({ booking: mem }, { status: 201 });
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
    const { data: bookings, error: bookingError } = await supabaseAdmin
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
      .select();

    if (bookingError || !bookings) {
      console.error('[POST /api/bookings] Insert error:', bookingError);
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
      booking: { code, eventId, userEmail, userName, tier, price, quantity, total, paymentStatus: 'success' } 
    }, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to create booking';
    console.error('[POST /api/bookings] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

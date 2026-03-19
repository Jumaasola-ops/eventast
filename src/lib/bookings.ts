import { ensureBaseTables, ensurePerEventTables, supabaseAdmin, supabase } from './supabase';
import { sendTicketEmail } from './emailTemplates';
import { cachedQuery, clearCachePattern } from './cache';

function generateTicketCode(transactionId?: string): string {
  // Start with E_AST prefix
  // If transaction ID provided, use first 6 chars
  // Add 4-char random suffix for uniqueness
  const txnPart = transactionId ? transactionId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() : Math.random().toString(36).slice(2, 6).toUpperCase();
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `E_AST_${txnPart}_${randomSuffix}`;
}

export type FinalizeResult = {
  booking: {
    code: string;
    userEmail: string;
    userName: string | null;
    tier: string;
    userTier: string;
    price: number;
    quantity: number;
    total: number;
    eventId: string;
    paymentMethod: string | null;
    paymentStatus: string | null;
    paymentReference: string | null;
  };
};

export async function finalizeBookingFromSession(params: {
  providerReference: string;
  paymentStatus: 'success' | 'failed';
  paymentMethod: 'paystack' | 'mpesa';
}): Promise<FinalizeResult | null> {
  if (!supabaseAdmin) throw new Error('Database not configured');
  
  try {
    await ensureBaseTables();

    // Load session by provider reference
    const { data: sessionData, error: sessionError } = await supabaseAdmin
      .from('payments_sessions')
      .select('*')
      .eq('provider_reference', params.providerReference)
      .limit(1)
      .single();
    
    if (sessionError || !sessionData) return null;
    type SessionRow = {
      id: string;
      event_id: string;
      user_email: string;
      user_name: string | null;
      tier: string;
      price: number | string;
      quantity: number;
      total: number | string;
      status: string;
    };
    const session = sessionData as unknown as SessionRow;

    // If already completed, return existing booking lookup if present
    if (session.status === 'completed') {
      // Best-effort: try to fetch booking from index if any code matches metadata
      const { data: bookings, error: idxError } = await supabaseAdmin
        .from('bookings_index')
        .select('*')
        .eq('user_email', session.user_email)
        .eq('event_id', session.event_id)
        .order('created_at', { ascending: false })
        .limit(1);
      
      if (!idxError && bookings && bookings.length > 0) {
        type BookingIdxRow = {
          code: string;
          user_email: string;
          user_name: string | null;
          tier: string;
          price: number | string;
          quantity: number | string;
          total: number | string;
          event_id: string;
          payment_method?: string | null;
          payment_status?: string | null;
          payment_reference?: string | null;
        };
        const row = bookings[0] as unknown as BookingIdxRow;
        return {
          booking: {
            code: String(row.code),
            userEmail: String(row.user_email),
            userName: (row.user_name ?? null) as string | null,
            tier: String(row.tier),
            userTier: String(row.tier),
            price: Number(row.price),
            quantity: Number(row.quantity),
            total: Number(row.total),
            eventId: String(row.event_id),
            paymentMethod: (row.payment_method ?? null) as string | null,
            paymentStatus: (row.payment_status ?? null) as string | null,
            paymentReference: (row.payment_reference ?? null) as string | null,
          },
        };
      }
      return null;
    }

    // If failed, mark session and return
    if (params.paymentStatus === 'failed') {
      await supabaseAdmin
        .from('payments_sessions')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', session.id);
      return null;
    }

    const eventId = String(session.event_id);
    await ensurePerEventTables(eventId);

    const code = generateTicketCode(params.providerReference);
    const price = Number(session.price);
    const quantity = Number(session.quantity);
    const total = Number(session.total);

    // Index into global table
    await supabaseAdmin
      .from('bookings_index')
      .insert({
        code,
        event_id: eventId,
        user_email: session.user_email,
        user_name: session.user_name ?? null,
        tier: session.tier,
        price,
        quantity,
        total,
        payment_method: params.paymentMethod,
        payment_status: 'success',
        payment_reference: params.providerReference,
      });

    // Mark session completed
    await supabaseAdmin
      .from('payments_sessions')
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', session.id);

    // Clear booking-related cache after creation
    clearCachePattern('booking');
    clearCachePattern('bookings');

    // Fetch event for email with caching (5-minute TTL)
    let eventTitle = '';
    let eventDate: string | undefined = undefined;
    let eventTime: string | undefined = undefined;
    let eventVenue: string | undefined = undefined;
    if (supabase) {
      const cachedEvent = await cachedQuery(
        'event',
        [eventId],
        async () => {
          const { data: event } = await supabase!.from('events').select('*').eq('id', eventId).single();
          return event;
        },
        5 * 60 * 1000 // 5-minute cache TTL
      );
      if (cachedEvent) {
        type EventRow = { title?: string; date?: string; time?: string | null; venue?: string };
        const ev = cachedEvent as unknown as EventRow;
        eventTitle = String(ev.title ?? '');
        eventDate = ev.date ?? undefined;
        eventTime = ev.time ?? undefined;
        eventVenue = ev.venue ?? undefined;
      }
    }

    await sendTicketEmail({
      to: String(session.user_email),
      event: { title: eventTitle, date: eventDate, time: eventTime, venue: eventVenue },
      booking: { code, tier: String(session.tier), quantity, total },
      customerName: session.user_name || String(session.user_email),
      transactionId: params.providerReference,
    });

    return {
      booking: {
        code,
        userEmail: String(session.user_email),
        userName: (session.user_name ?? null) as string | null,
        tier: String(session.tier),
        userTier: String(session.tier),
        price,
        quantity,
        total,
        eventId,
        paymentMethod: params.paymentMethod,
        paymentStatus: 'success',
        paymentReference: params.providerReference,
      },
    };
  } catch (error) {
    console.error('[finalizeBookingFromSession] Error:', error);
    throw error;
  }
}



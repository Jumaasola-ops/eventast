import { ensureBaseTables, ensurePerEventTables, getPg, supabase } from './supabase';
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
  const pg = getPg();
  if (!pg) throw new Error('Database not configured');
  await pg.connect();
  try {
    await ensureBaseTables();

    // Load session by provider reference
    const sessRes = await pg.query(
      'select * from payments_sessions where provider_reference = $1 limit 1',
      [params.providerReference]
    );
    if (sessRes.rowCount === 0) return null;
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
    const session = sessRes.rows[0] as unknown as SessionRow;

    // If already completed, return existing booking lookup if present
    if (session.status === 'completed') {
      // Best-effort: try to fetch booking from index if any code matches metadata
      const idx = await pg.query('select * from bookings_index where user_email = $1 and event_id = $2 order by created_at desc limit 1', [
        session.user_email,
        session.event_id,
      ]);
      if (idx.rowCount > 0) {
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
        const row = idx.rows[0] as unknown as BookingIdxRow;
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
      await pg.query('update payments_sessions set status = $1, updated_at = now() where id = $2', [
        'failed',
        session.id,
      ]);
      return null;
    }

    const eventId = String(session.event_id);
    await ensurePerEventTables(eventId);
    const safeId = eventId.replace(/[^a-zA-Z0-9_-]/g, '');
    const bookingsTable = `e_${safeId}_bookings`;

    const code = generateTicketCode(params.providerReference);
    const price = Number(session.price);
    const quantity = Number(session.quantity);
    const total = Number(session.total);

    // Insert into per-event bookings
    await pg.query(
      `insert into ${bookingsTable} (user_email, user_name, tier, price, quantity, total, code, status, payment_method, payment_status, payment_reference)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        session.user_email,
        session.user_name ?? null,
        session.tier,
        price,
        quantity,
        total,
        code,
        'confirmed',
        params.paymentMethod,
        'success',
        params.providerReference,
      ]
    );

    // Index into global table
    await pg.query(
      `insert into bookings_index (code, event_id, user_email, user_name, tier, price, quantity, total, payment_method, payment_status, payment_reference)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (code) do nothing`,
      [
        code,
        eventId,
        session.user_email,
        session.user_name ?? null,
        session.tier,
        price,
        quantity,
        total,
        params.paymentMethod,
        'success',
        params.providerReference,
      ]
    );

    // Mark session completed
    await pg.query('update payments_sessions set status = $1, updated_at = now() where id = $2', [
      'completed',
      session.id,
    ]);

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
  } finally {
    await pg.end();
  }
}



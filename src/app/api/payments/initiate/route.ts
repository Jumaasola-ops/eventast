import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '@/lib/supabase';
import { getSiteUrl, mpesaStkPush, normalizePhoneKE, paystackInitialize } from '@/lib/payments';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      eventId,
      userEmail,
      userName,
      tier,
      price,
      quantity,
      paymentMethod,
      phone, // for mpesa
    } = body || {};

    if (!eventId || !userEmail || !tier || typeof price !== 'number' || typeof quantity !== 'number' || !paymentMethod) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const pg = getPg();
    if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    const client = await pg.connect();
    try {
      await ensureBaseTables();
      const total = Math.max(0, Math.round(price * quantity * 100)) / 100;
      const siteUrl = getSiteUrl();

      // Create payments session row
      const sessRes = await client.query(
        `insert into payments_sessions (event_id, user_email, user_name, tier, price, quantity, total, payment_method, status, metadata)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         returning *`,
        [eventId, userEmail, userName ?? null, tier, price, quantity, total, paymentMethod, 'initiated', { }]
      );
      type SessionRow = { id: string };
      const session = sessRes.rows[0] as unknown as SessionRow;

      if (paymentMethod === 'paystack') {
        const reference = `PSK_${session.id}`;
        const init = await paystackInitialize({
          amount: total,
          email: userEmail,
          reference,
          callbackUrl: siteUrl ? `${siteUrl}/payments/return/paystack` : undefined,
          metadata: { sessionId: session.id, eventId },
        });
        await client.query('update payments_sessions set provider_reference = $1, authorization_url = $2, updated_at = now() where id = $3', [
          reference,
          init.authorization_url,
          session.id,
        ]);
        return NextResponse.json({ payment: { provider: 'paystack', authorizationUrl: init.authorization_url, reference } }, { status: 201 });
      }

      if (paymentMethod === 'mpesa') {
        if (!phone) return NextResponse.json({ error: 'Phone required for M-Pesa' }, { status: 400 });
        const normalized = normalizePhoneKE(String(phone));
        const callbackUrl = siteUrl ? `${siteUrl}/backend/payments/webhook/mpesa` : `${req.nextUrl.origin}/backend/payments/webhook/mpesa`;
        const { CheckoutRequestID } = await mpesaStkPush({
          amount: total,
          phone: normalized,
          accountReference: String(eventId),
          transactionDesc: `${tier}-${quantity}`,
          callbackUrl,
        });
        await client.query('update payments_sessions set provider_reference = $1, updated_at = now() where id = $2', [
          CheckoutRequestID,
          session.id,
        ]);
        return NextResponse.json({ payment: { provider: 'mpesa', reference: CheckoutRequestID } }, { status: 201 });
      }

      return NextResponse.json({ error: 'Unsupported payment method' }, { status: 400 });
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to initiate payment';
    console.error('[POST /api/payments/initiate]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

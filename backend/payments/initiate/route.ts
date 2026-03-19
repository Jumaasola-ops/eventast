import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, ensureBaseTables } from '@/lib/supabase';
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

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 500 });
    }

    await ensureBaseTables();
    const total = Math.max(0, Math.round(price * quantity * 100)) / 100;
    const siteUrl = getSiteUrl();

    // Create payments session row
    const { data: sessions, error: insertError } = await supabaseAdmin
      .from('payments_sessions')
      .insert([{
        event_id: eventId,
        user_email: userEmail,
        user_name: userName ?? null,
        tier,
        price,
        quantity,
        total,
        payment_method: paymentMethod,
        status: 'initiated',
        metadata: {},
      }])
      .select();

    if (insertError || !sessions || sessions.length === 0) {
      console.error('[POST /backend/payments/initiate] Insert error:', insertError);
      throw new Error('Failed to create payment session');
    }

    type SessionRow = { id: string };
    const session = sessions[0] as unknown as SessionRow;

    if (paymentMethod === 'paystack') {
      const reference = `PSK_${session.id}`;
      const init = await paystackInitialize({
        amount: total,
        email: userEmail,
        reference,
        callbackUrl: siteUrl ? `${siteUrl}/payments/return/paystack` : undefined,
        metadata: { sessionId: session.id, eventId },
      });

      // Update payment session with provider reference
      await supabaseAdmin
        .from('payments_sessions')
        .update({
          provider_reference: reference,
          authorization_url: init.authorization_url,
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.id);

      return NextResponse.json({ 
        payment: { provider: 'paystack', authorizationUrl: init.authorization_url, reference } 
      }, { status: 201 });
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

      // Update payment session with provider reference
      await supabaseAdmin
        .from('payments_sessions')
        .update({
          provider_reference: CheckoutRequestID,
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.id);

      return NextResponse.json({ 
        payment: { provider: 'mpesa', reference: CheckoutRequestID } 
      }, { status: 201 });
    }

    return NextResponse.json({ error: 'Unsupported payment method' }, { status: 400 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to initiate payment';
    console.error('[POST /backend/payments/initiate] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}




import { NextRequest, NextResponse } from 'next/server';
import { verifyPaystackSignature } from '../../../../../lib/payments';
import { finalizeBookingFromSession } from '../../../../../lib/bookings';

export async function POST(req: NextRequest) {
  const raw = await req.text();
  const signature = req.headers.get('x-paystack-signature');
  if (!verifyPaystackSignature(raw, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }
  type PaystackWebhook = { event?: string; data?: { reference?: string } };
  const event = JSON.parse(raw) as PaystackWebhook;
  if (event?.event !== 'charge.success' && event?.event !== 'transfer.success') {
    return NextResponse.json({ ok: true });
  }
  if (!event.data) return NextResponse.json({ ok: true });
  const reference = String(event.data.reference || '');
  if (!reference) return NextResponse.json({ ok: true });
  const result = await finalizeBookingFromSession({
    providerReference: reference,
    paymentStatus: 'success',
    paymentMethod: 'paystack',
  });
  return NextResponse.json({ ok: true, booking: result?.booking || null });
}



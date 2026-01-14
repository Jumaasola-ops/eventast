import { NextRequest, NextResponse } from 'next/server';
import { paystackVerify } from '@/lib/payments';
import { finalizeBookingFromSession } from '@/lib/bookings';

export async function POST(req: NextRequest) {
  try {
    const { reference } = (await req.json()) as { reference?: string };
    if (!reference) return NextResponse.json({ error: 'Missing reference' }, { status: 400 });
    const verified = await paystackVerify(reference);
    if (!verified.success) return NextResponse.json({ ok: false }, { status: 200 });
    const result = await finalizeBookingFromSession({ providerReference: reference, paymentStatus: 'success', paymentMethod: 'paystack' });
    return NextResponse.json({ ok: true, booking: result?.booking || null });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Verify failed';
    console.error('[POST /api/payments/verify/paystack]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

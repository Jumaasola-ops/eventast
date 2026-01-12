import { NextRequest, NextResponse } from 'next/server';
import { finalizeBookingFromSession } from '../../../../../lib/bookings';

// Safaricom sends JSON callbacks with ResultCode
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const stk = body?.Body?.stkCallback;
    if (!stk) return NextResponse.json({ ok: true });
    const resultCode = Number(stk.ResultCode ?? 1);
    const checkoutId = String(stk.CheckoutRequestID ?? '');
    if (!checkoutId) return NextResponse.json({ ok: true });

    if (resultCode === 0) {
      const result = await finalizeBookingFromSession({
        providerReference: checkoutId,
        paymentStatus: 'success',
        paymentMethod: 'mpesa',
      });
      return NextResponse.json({ ok: true, booking: result?.booking || null });
    }
    // mark as failed
    await finalizeBookingFromSession({
      providerReference: checkoutId,
      paymentStatus: 'failed',
      paymentMethod: 'mpesa',
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}



/**
 * M-Pesa Callback Handler
 * Processes Safaricom STK Push callbacks
 * Confirms bookings and sends tickets only after successful payment
 */

import { NextRequest, NextResponse } from 'next/server';
import { getPg } from '@/lib/supabase';
import { finalizeBookingFromSession } from '@/lib/bookings';

interface StkCallback {
  MerchantRequestID?: string;
  CheckoutRequestID?: string;
  ResultCode?: number;
  ResultDesc?: string;
  CallbackMetadata?: {
    Item?: Array<{
      Name?: string;
      Value?: string | number;
    }>;
  };
}

interface CallbackPayload {
  Body?: {
    stkCallback?: StkCallback;
  };
}

export async function POST(req: NextRequest) {
  const requestBody = await req.json() as CallbackPayload;
  const callback = requestBody?.Body?.stkCallback;

  // Always return 200 to Safaricom immediately
  // Process callback asynchronously to avoid timeout
  processCallback(callback).catch((error) => {
    console.error('[M-Pesa Callback Error]', error);
  });

  return NextResponse.json({ ok: true });
}

/**
 * Process the callback asynchronously
 * This ensures we always return 200 to Safaricom immediately
 */
async function processCallback(callback: StkCallback | undefined) {
  try {
    if (!callback) {
      console.warn('[M-Pesa Callback] No callback data received');
      return;
    }

    const checkoutRequestId = callback.CheckoutRequestID;
    const resultCode = callback.ResultCode ?? 1;
    const resultDesc = callback.ResultDesc || 'Unknown';

    if (!checkoutRequestId) {
      console.warn('[M-Pesa Callback] No CheckoutRequestID provided');
      return;
    }

    console.log('[M-Pesa Callback Received]', {
      checkoutRequestId,
      resultCode,
      resultDesc,
    });

    if (resultCode === 0) {
      // ✅ PAYMENT SUCCESSFUL - Use standard finalization flow
      const result = await finalizeBookingFromSession({
        providerReference: checkoutRequestId,
        paymentStatus: 'success',
        paymentMethod: 'mpesa',
      });

      if (result) {
        console.log('[M-Pesa Payment Success]', {
          checkoutRequestId,
          bookingCode: result.booking.code,
          amount: result.booking.total,
        });
      } else {
        console.warn('[M-Pesa Finalization] No session found for checkout request', {
          checkoutRequestId,
        });
      }
    } else {
      // ⟳ PAYMENT FAILED - Mark session as failed
      console.log('[M-Pesa Payment Failed]', {
        checkoutRequestId,
        resultCode,
        resultDesc,
      });

      const pg = getPg();
      if (pg) {
        const client = await pg.connect();
        try {
          await client.query(
            'UPDATE payments_sessions SET status = $1, updated_at = now() WHERE provider_reference = $2',
            ['failed', checkoutRequestId]
          );
          console.log('[Payment Session Updated] Status set to failed', { checkoutRequestId });
        } catch (err) {
          console.error('[M-Pesa] Failed to update payment session status:', err);
        } finally {
          client.release();
        }
      }
    }
  } catch (error) {
    console.error('[M-Pesa Callback Processing Error]', error);
  }
}



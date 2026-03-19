/**
 * M-Pesa Payment Query Endpoint
 * GET /api/payments/mpesa/query/:checkoutRequestId
 * 
 * Queries the payment status from Safaricom and updates the database
 */

import { NextRequest, NextResponse } from 'next/server';
import { queryPaymentStatus } from '@/lib/mpesa/query';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ checkoutRequestId: string }> }
) {
  try {
    const { checkoutRequestId } = await context.params;

    if (!checkoutRequestId) {
      return NextResponse.json(
        { error: 'checkoutRequestId is required' },
        { status: 400 }
      );
    }

    console.log('[Payment Query] Checking status for:', checkoutRequestId);

    // Query from Safaricom
    const queryResponse = await queryPaymentStatus(checkoutRequestId);

    // Get payment record from database
    if (!supabaseAdmin) {
      return NextResponse.json(
        { error: 'Database not configured' },
        { status: 500 }
      );
    }

    const { data: payments, error: queryError } = await supabaseAdmin
      .from('payments')
      .select('id, status, phone_number, amount, event_id, ticket_id, booking_id')
      .eq('checkout_request_id', checkoutRequestId);

    type PaymentRow = {
      id: string;
      status: string;
      phone_number: string;
      amount: number;
      event_id: string;
      ticket_id: string;
      booking_id: string;
    };

    const payment = payments?.[0] as PaymentRow | undefined;

    if (queryError || !payment) {
      return NextResponse.json(
        {
          error: 'Payment not found',
          safaricomStatus: queryResponse,
        },
        { status: 404 }
      );
    }

    // Update payment status if successful
    if (queryResponse.resultCode === 0 && payment.status !== 'PAID') {
      await supabaseAdmin
        .from('payments')
        .update({
          status: 'PAID',
          updated_at: new Date().toISOString(),
        })
        .eq('id', payment.id);

      console.log(`[Payment Query] Updated payment ${payment.id} to PAID`);
    }

    return NextResponse.json({
      payment: {
        id: payment.id,
        checkoutRequestId,
        status: queryResponse.resultCode === 0 ? 'PAID' : payment.status,
        amount: payment.amount,
        phoneNumber: payment.phone_number,
      },
      safaricomStatus: {
        resultCode: queryResponse.resultCode,
        resultDesc: queryResponse.resultDesc,
        responseCode: queryResponse.responseCode,
        responseDescription: queryResponse.responseDescription,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Payment Query Error]', message);

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

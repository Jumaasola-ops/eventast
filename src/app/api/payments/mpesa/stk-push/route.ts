/**
 * M-Pesa STK Push Initiation Endpoint
 * POST /api/mpesa/stk-push
 * 
 * Request body:
 * {
 *   "phoneNumber": "0712345678" or "+254712345678",
 *   "amount": 500,
 *   "eventId": "uuid",
 *   "ticketId": "uuid",
 *   "description": "Event Ticket Purchase"
 * }
 */

import { NextRequest, NextResponse } from 'next/server';
import { initiateStkPush } from '@/lib/mpesa/stk-push';
import { isValidPhoneNumber } from '@/lib/mpesa/utils';
import { getPg } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      phoneNumber,
      amount,
      eventId,
      ticketId,
      description = 'Event Ticket',
    } = body || {};

    // Validate required fields
    if (!phoneNumber) {
      return NextResponse.json(
        { error: 'phoneNumber is required' },
        { status: 400 }
      );
    }
    if (typeof amount !== 'number' || amount < 1) {
      return NextResponse.json(
        { error: 'amount must be a number >= 1' },
        { status: 400 }
      );
    }
    if (!eventId) {
      return NextResponse.json(
        { error: 'eventId is required' },
        { status: 400 }
      );
    }
    if (!ticketId) {
      return NextResponse.json(
        { error: 'ticketId is required' },
        { status: 400 }
      );
    }

    // Validate phone number format
    if (!isValidPhoneNumber(phoneNumber)) {
      return NextResponse.json(
        { error: 'Invalid Kenyan phone number format' },
        { status: 400 }
      );
    }

    // Initiate STK Push
    const stkResponse = await initiateStkPush({
      amount,
      phoneNumber,
      eventId,
      ticketId,
      accountReference: ticketId,
      transactionDescription: description,
    });

    // Save payment record to database
    const pg = getPg();
    if (!pg) {
      console.error('[STK Push] Database not configured');
      return NextResponse.json(
        { error: 'Database configuration error' },
        { status: 500 }
      );
    }

    await pg.connect();
    try {
      const paymentRes = await pg.query(
        `INSERT INTO payments 
         (phone_number, amount, event_id, ticket_id, 
          checkout_request_id, merchant_request_id, 
          status, payment_method, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, status`,
        [
          phoneNumber,
          amount,
          eventId,
          ticketId,
          stkResponse.checkoutRequestId,
          stkResponse.merchantRequestId,
          'PENDING',
          'mpesa',
          JSON.stringify({
            description,
            initiatedAt: new Date().toISOString(),
            responseCode: stkResponse.responseCode,
          }),
        ]
      );

      interface PaymentInsertRow {
        id: string;
        status: string;
      }

      const payment = paymentRes.rows[0] as PaymentInsertRow | undefined;

      if (!payment) {
        return NextResponse.json(
          { error: 'Failed to create payment record' },
          { status: 500 }
        );
      }

      console.log('[STK Push Initiated]', {
        paymentId: payment.id,
        checkoutRequestId: stkResponse.checkoutRequestId,
        amount,
        phoneNumber,
      });

      return NextResponse.json(
        {
          success: true,
          payment: {
            id: payment.id,
            checkoutRequestId: stkResponse.checkoutRequestId,
            merchantRequestId: stkResponse.merchantRequestId,
            status: 'PENDING',
            message: stkResponse.customerMessage,
          },
        },
        { status: 201 }
      );
    } finally {
      await pg.end();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[STK Push Error]', message);

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

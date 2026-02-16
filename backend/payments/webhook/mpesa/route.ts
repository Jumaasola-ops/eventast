/**
 * M-Pesa Callback Handler
 * Processes Safaricom STK Push callbacks
 * Confirms bookings and sends tickets only after successful payment
 */

import { NextRequest, NextResponse } from 'next/server';
import { getPg } from '@/lib/supabase';
import { sendTicketEmail } from '@/lib/email';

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

/**
 * Extract M-Pesa receipt number from callback metadata
 */
function extractMpesaReceipt(
  metadata: StkCallback['CallbackMetadata'] | undefined
): string | null {
  if (!metadata?.Item) return null;

  const receiptItem = metadata.Item.find(
    (item) => item.Name === 'MpesaReceiptNumber'
  );
  return receiptItem ? String(receiptItem.Value) : null;
}

/**
 * Extract transaction amount from callback metadata
 */
function extractAmount(
  metadata: StkCallback['CallbackMetadata'] | undefined
): number | null {
  if (!metadata?.Item) return null;

  const amountItem = metadata.Item.find(
    (item) => item.Name === 'Amount'
  );
  return amountItem ? Number(amountItem.Value) : null;
}

/**
 * Extract phone number from callback metadata (reserved for future use)
 */
function _extractPhoneNumber(
  metadata: StkCallback['CallbackMetadata'] | undefined
): string | null {
  if (!metadata?.Item) return null;

  const phoneItem = metadata.Item.find(
    (item) => item.Name === 'PhoneNumber'
  );
  return phoneItem ? String(phoneItem.Value) : null;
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
    const merchantRequestId = callback.MerchantRequestID;
    const resultCode = callback.ResultCode ?? 1;
    const resultDesc = callback.ResultDesc || 'Unknown';

    if (!checkoutRequestId) {
      console.warn('[M-Pesa Callback] No CheckoutRequestID provided');
      return;
    }

    console.log('[M-Pesa Callback Received]', {
      checkoutRequestId,
      merchantRequestId,
      resultCode,
      resultDesc,
    });

    const pg = getPg();
    if (!pg) {
      console.error('[M-Pesa Callback] Database not configured');
      return;
    }

    const client = await pg.connect();
    try {
      // Fetch the payment record (idempotency check)
      const paymentRes = await client.query(
        `SELECT id, status, callback_processed_at, phone_number, amount, 
                event_id, ticket_id, booking_id, metadata
         FROM payments 
         WHERE checkout_request_id = $1 
         LIMIT 1`,
        [checkoutRequestId]
      );

      interface PaymentRow {
        id: string;
        status: string;
        callback_processed_at: string | null;
        phone_number: string;
        amount: number;
        event_id: string;
        ticket_id: string;
        booking_id: string;
        metadata: Record<string, unknown>;
      }

      const payment = paymentRes.rows[0] as PaymentRow | undefined;

      if (!payment) {
        console.warn(
          `[M-Pesa Callback] No payment found for checkoutRequestId: ${checkoutRequestId}`
        );
        return;
      }

      // Idempotency: skip if already processed
      if (payment.callback_processed_at) {
        console.log(
          `[M-Pesa Callback] Already processed at ${payment.callback_processed_at}`
        );
        return;
      }

      if (resultCode === 0) {
        // ✅ PAYMENT SUCCESSFUL
        const mpesaReceipt = extractMpesaReceipt(callback.CallbackMetadata);
        const extractedAmount = extractAmount(callback.CallbackMetadata);

        console.log('[M-Pesa Payment Success]', {
          checkoutRequestId,
          mpesaReceipt,
          amount: extractedAmount,
        });

        // Update payment status
        await client.query(
          `UPDATE payments 
           SET status = 'PAID', 
               mpesa_receipt_number = $1,
               callback_processed_at = NOW(),
               metadata = jsonb_set(metadata, '{callback}', $2)
           WHERE id = $3`,
          [
            mpesaReceipt,
            JSON.stringify({
              ...payment.metadata,
              callback: {
                resultCode,
                resultDesc,
                mpesaReceipt,
                processedAt: new Date().toISOString(),
              },
            }),
            payment.id,
          ]
        );

        // ✅ CONFIRM BOOKING
        if (payment.booking_id) {
          await client.query(
            `UPDATE bookings 
             SET status = 'confirmed', 
                 payment_status = 'paid',
                 updated_at = NOW()
             WHERE id = $1`,
            [payment.booking_id]
          );

          console.log(`[Booking Confirmed] ID: ${payment.booking_id}`);
        }

        // ✅ SEND TICKET EMAIL
        if (payment.ticket_id) {
          try {
            // Fetch ticket and user details
            const ticketRes = await client.query(
              `SELECT t.code, t.qr_code, e.title as event_title, e.date as event_date,
                      u.email, u.name
               FROM tickets t
               LEFT JOIN events e ON t.event_id = e.id
               LEFT JOIN users u ON t.user_id = u.id
               WHERE t.id = $1`,
              [payment.ticket_id]
            );

            interface TicketRow {
              code: string;
              qr_code: string;
              event_title: string;
              event_date: string;
              email: string;
              name: string;
            }

            const ticket = ticketRes.rows[0] as TicketRow | undefined;

            if (ticket && ticket.email) {
              await sendTicketEmail({
                to: ticket.email,
                event: {
                  title: ticket.event_title,
                  date: ticket.event_date,
                },
                booking: {
                  code: ticket.code,
                  tier: 'standard',
                  quantity: 1,
                  total: payment.amount,
                },
              });

              console.log(`[Ticket Email Sent] to ${ticket.email}`);
            }
          } catch (emailError) {
            console.error('[Email Send Error]', emailError);
            // Don't fail the entire callback if email fails
          }
        }
      } else {
        // ❌ PAYMENT FAILED
        console.log('[M-Pesa Payment Failed]', {
          checkoutRequestId,
          resultCode,
          resultDesc,
        });

        await client.query(
          `UPDATE payments 
           SET status = 'FAILED',
               callback_processed_at = NOW(),
               metadata = jsonb_set(metadata, '{callback}', $1)
           WHERE id = $2`,
          [
            JSON.stringify({
              ...payment.metadata,
              callback: {
                resultCode,
                resultDesc,
                failedAt: new Date().toISOString(),
              },
            }),
            payment.id,
          ]
        );
      }
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('[M-Pesa Callback Processing Error]', error);
  }
}



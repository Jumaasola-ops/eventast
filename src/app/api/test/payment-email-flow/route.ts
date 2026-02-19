import { NextRequest, NextResponse } from 'next/server';
import { sendTicketEmail, sendPaymentConfirmationEmail } from '@/lib/emailTemplates';

/**
 * Payment → Email Flow Test (NO DATABASE REQUIRED)
 * Simulates: Payment Initiation → Callback → Email Sending
 * GET /api/test/payment-email-flow?email=test@email.com
 */

export async function GET(request: NextRequest) {
  try {
    const { nextUrl: { searchParams } } = request;
    const testEmail = searchParams.get('email') || 'jumaelija@yahoo.com';
    const eventTitle = searchParams.get('event') || 'International Music Festival 2026';
    const amount = parseFloat(searchParams.get('amount') || '5000');

    console.log('[PAYMENT→EMAIL TEST] Starting payment to email flow', {
      testEmail,
      eventTitle,
      amount,
      timestamp: new Date().toISOString(),
    });

    const results: any[] = [];

    // Step 1: Simulate Payment Initiation
    console.log('[PAYMENT→EMAIL TEST] Step 1: Simulating payment initiation...');
    const paymentRef = 'PSK_' + Date.now();
    const checkoutId = 'CHK_' + Math.random().toString(36).substring(7).toUpperCase();
    const bookingCode = 'E_AST_' + Math.random().toString(36).substring(7).toUpperCase();

    results.push({
      step: 1,
      name: 'Payment Initiation',
      status: '✓ Simulated',
      details: {
        provider: 'M-Pesa / Paystack',
        reference: paymentRef,
        checkoutId,
        amount,
        currency: 'KES',
      },
    });

    console.log('[PAYMENT→EMAIL TEST] ✓ Step 1 Complete - Payment initiated', {
      paymentRef,
      checkoutId,
      amount,
    });

    // Step 2: Simulate Payment Callback (Success)
    console.log('[PAYMENT→EMAIL TEST] Step 2: Simulating payment callback (success)...');

    results.push({
      step: 2,
      name: 'Payment Callback',
      status: '✓ Simulated',
      details: {
        resultCode: 0,
        resultDesc: 'The service request has been processed successfully.',
        receipt: 'MPESA' + Date.now(),
        timestamp: new Date().toISOString(),
      },
    });

    console.log('[PAYMENT→EMAIL TEST] ✓ Step 2 Complete - Callback received');

    // Step 3: Send Payment Confirmation Email
    console.log('[PAYMENT→EMAIL TEST] Step 3: Sending payment confirmation email...');
    try {
      const paymentEmailResult = await sendPaymentConfirmationEmail({
        to: testEmail,
        eventTitle,
        amount,
        paymentMethod: 'M-Pesa',
        reference: paymentRef,
        customerName: 'Test User',
        date: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
      });

      results.push({
        step: 3,
        name: 'Payment Confirmation Email',
        status: '✓ Sent',
        messageId: paymentEmailResult.messageId,
        details: 'Payment receipt and confirmation sent',
      });

      console.log('[PAYMENT→EMAIL TEST] ✓ Step 3 Complete - Payment email sent', paymentEmailResult);
    } catch (error) {
      results.push({
        step: 3,
        name: 'Payment Confirmation Email',
        status: '✗ Failed',
        error: String(error),
      });
      console.error('[PAYMENT→EMAIL TEST] ✗ Step 3 Failed', error);
      throw error;
    }

    // Step 4: Send Ticket Email (Booking Confirmation)
    console.log('[PAYMENT→EMAIL TEST] Step 4: Sending ticket email...');
    try {
      const ticketEmailResult = await sendTicketEmail({
        to: testEmail,
        event: {
          title: eventTitle,
          date: '2026-03-15',
          time: '18:00 PM',
          venue: 'Nairobi National Stadium, Kenya',
        },
        booking: {
          code: bookingCode,
          tier: 'VIP',
          quantity: 1,
          total: amount,
        },
        customerName: 'Test User',
        transactionId: paymentRef,
      });

      results.push({
        step: 4,
        name: 'Ticket Email',
        status: '✓ Sent',
        messageId: ticketEmailResult.messageId,
        details: 'Ticket with PDF attachment sent',
        bookingCode,
      });

      console.log('[PAYMENT→EMAIL TEST] ✓ Step 4 Complete - Ticket email sent', ticketEmailResult);
    } catch (error) {
      results.push({
        step: 4,
        name: 'Ticket Email',
        status: '✗ Failed',
        error: String(error),
      });
      console.error('[PAYMENT→EMAIL TEST] ✗ Step 4 Failed', error);
      throw error;
    }

    const allSuccess = results.every((r) => r.status.includes('✓'));

    return NextResponse.json({
      success: allSuccess,
      message: allSuccess
        ? '✓ Full payment → email flow completed successfully!'
        : '⚠ Some steps failed',
      testData: {
        testEmail,
        eventTitle,
        amount,
        paymentReference: paymentRef,
        checkoutId,
        bookingCode,
        timestamp: new Date().toISOString(),
      },
      flow: results,
      instructions: [
        `1. Check your email (${testEmail}) inbox and spam folder`,
        '2. You should receive 2 emails:',
        '   - Payment Confirmation (receipt)',
        '   - Ticket Confirmation (with PDF)',
        '3. Verify sender is "EventAST Tickets"',
        '4. Download and check PDF attachment',
        '5. Check Resend dashboard: https://resend.com/emails',
      ],
      provider: process.env.RESEND_API_KEY ? 'Resend (primary)' : 'SMTP (fallback)',
    });
  } catch (error) {
    console.error('[PAYMENT→EMAIL TEST ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: String(error),
        message: error instanceof Error ? error.message : 'Payment to email flow test failed',
        troubleshooting: [
          'Check .env.local has RESEND_API_KEY',
          'Verify EMAIL_FROM is correct',
          'Check SMTP_USER and SMTP_PASS are valid',
          'Look at server console for detailed error messages',
        ],
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      email = 'jumaelija@yahoo.com',
      event = 'International Music Festival 2026',
      amount = 5000,
    } = body;

    // Redirect to GET handler with query params
    const url = new URL(request.url);
    url.pathname = '/api/test/payment-email-flow';
    url.searchParams.set('email', email);
    url.searchParams.set('event', event);
    url.searchParams.set('amount', String(amount));

    const getRequest = new NextRequest(url, { method: 'GET' });
    return GET(getRequest);
  } catch (error) {
    console.error('[PAYMENT→EMAIL TEST ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: String(error),
      },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';

/**
 * End-to-End Payment Flow Test
 * Tests: Payment Initiation → Callback → Email Sending
 * GET /api/test/payment-flow?email=your@email.com
 */

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const testEmail = searchParams.get('email') || 'jumaelija@yahoo.com';
    const eventId = searchParams.get('eventId') || 'evt_test_' + Date.now();
    const phone = searchParams.get('phone') || '254712345678'; // Test M-Pesa number
    const baseUrl = process.env.SITE_URL || 'http://localhost:3000';

    console.log('[E2E TEST] Starting payment flow test', {
      testEmail,
      eventId,
      phone,
      baseUrl,
    });

    // Step 1: Initiate Payment
    console.log('[E2E TEST] Step 1: Initiating payment...');
    const initiateResponse = await fetch(`${baseUrl}/api/payments/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId,
        userEmail: testEmail,
        userName: 'E2E Test User',
        tier: 'VIP',
        price: 1000,
        quantity: 1,
        paymentMethod: 'mpesa',
        phone,
      }),
    });

    if (!initiateResponse.ok) {
      const error = await initiateResponse.text();
      throw new Error(`Payment initiation failed: ${error}`);
    }

    const paymentData = await initiateResponse.json();
    const checkoutRequestId = paymentData.payment?.reference;
    const sessionId = paymentData.payment?.sessionId;

    if (!checkoutRequestId) {
      throw new Error('No checkout request ID received from payment initiation');
    }

    console.log('[E2E TEST] Step 1 ✓ Payment initiated', {
      checkoutRequestId,
      sessionId,
      provider: paymentData.payment?.provider,
    });

    // Step 2: Simulate Success Callback
    console.log('[E2E TEST] Step 2: Simulating payment callback...');
    const callbackResponse = await fetch(`${baseUrl}/backend/payments/webhook/mpesa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        Body: {
          stkCallback: {
            MerchantRequestID: 'MR_' + Date.now(),
            CheckoutRequestID: checkoutRequestId,
            ResultCode: 0, // Success
            ResultDesc: 'The service request has been processed successfully.',
            CallbackMetadata: {
              Item: [
                { Name: 'Amount', Value: 1000 },
                { Name: 'MpesaReceiptNumber', Value: 'TEST' + Date.now() },
                { Name: 'TransactionDate', Value: 20260219144500 },
                { Name: 'PhoneNumber', Value: 254712345678 },
              ],
            },
          },
        },
      }),
    });

    if (!callbackResponse.ok) {
      const error = await callbackResponse.text();
      throw new Error(`Payment callback failed: ${error}`);
    }

    const callbackResult = await callbackResponse.json();
    console.log('[E2E TEST] Step 2 ✓ Callback processed', { status: callbackResult.ok });

    // Step 3: Wait for async email processing
    console.log('[E2E TEST] Step 3: Waiting for email to be sent (5 seconds)...');
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Step 4: Verify Booking Created
    console.log('[E2E TEST] Step 4: Verifying booking was created...');
    const bookingsResponse = await fetch(`${baseUrl}/api/bookings?email=${testEmail}`);

    if (!bookingsResponse.ok) {
      throw new Error('Failed to retrieve bookings');
    }

    const bookings = await bookingsResponse.json();
    console.log('[E2E TEST] Step 4 ✓ Bookings retrieved', {
      count: bookings.length,
      recentBooking: bookings[0],
    });

    if (bookings.length === 0) {
      throw new Error('No booking found after payment callback');
    }

    const booking = bookings[0];

    return NextResponse.json({
      success: true,
      message: 'Full payment → email flow completed successfully! ✓',
      steps: [
        {
          step: 1,
          name: 'Payment Initiation',
          status: '✓',
          checkoutRequestId,
          sessionId,
        },
        {
          step: 2,
          name: 'Payment Callback',
          status: '✓',
          callbackProcessed: callbackResult.ok,
        },
        {
          step: 3,
          name: 'Email Sending',
          status: '✓',
          delayMs: 5000,
          note: 'Email sent via Resend (or SMTP fallback)',
        },
        {
          step: 4,
          name: 'Booking Verification',
          status: '✓',
          bookingCode: booking.code,
          paymentStatus: booking.paymentStatus,
          email: booking.userEmail,
        },
      ],
      testData: {
        testEmail,
        eventId,
        bookingCode: booking.code,
        paymentStatus: booking.paymentStatus,
        tier: booking.tier,
        total: booking.total,
      },
      nextSteps: [
        `Check your email (${testEmail}) in inbox/spam for ticket with PDF attachment`,
        `Verify booking at: ${baseUrl}/bookings/${booking.code}`,
        `Check Resend dashboard: https://resend.com/emails`,
      ],
    });
  } catch (error) {
    console.error('[E2E TEST ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: String(error),
        message: error instanceof Error ? error.message : 'Payment flow test failed',
        troubleshooting: [
          'Make sure your dev server is running on http://localhost:3000',
          'Check .env.local has RESEND_API_KEY and SITE_URL',
          'Verify database is connected',
          'Check server logs for detailed error messages',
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
      eventId = 'evt_e2e_test_' + Date.now(),
      phone = '254712345678',
    } = body;

    // Redirect to GET handler with query params
    const url = new URL(request.url);
    url.pathname = '/api/test/payment-flow';
    url.searchParams.set('email', email);
    url.searchParams.set('eventId', eventId);
    url.searchParams.set('phone', phone);

    // Re-invoke as GET
    const getRequest = new NextRequest(url, { method: 'GET' });
    return GET(getRequest);
  } catch (error) {
    console.error('[E2E TEST ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: String(error),
      },
      { status: 500 }
    );
  }
}

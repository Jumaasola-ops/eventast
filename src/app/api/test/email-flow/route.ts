import { NextRequest, NextResponse } from 'next/server';
import { sendTicketEmail, sendPaymentConfirmationEmail, sendEventReminderEmail, sendCancellationEmail } from '@/lib/emailTemplates';

/**
 * Email Flow Test (NO DATABASE REQUIRED)
 * Tests the complete email sending flow without database dependencies
 * GET /api/test/email-flow?email=test@email.com&type=full
 */

export async function GET(request: NextRequest) {
  try {
    const { nextUrl: { searchParams } } = request;
    const testEmail = searchParams.get('email') || 'jumaelija@yahoo.com';
    const testType = searchParams.get('type') || 'full'; // full, ticket, payment, reminder, cancellation

    console.log('[EMAIL FLOW TEST] Starting email flow test', {
      testEmail,
      testType,
      timestamp: new Date().toISOString(),
    });

    const results: any[] = [];

    if (testType === 'full' || testType === 'ticket') {
      // Test 1: Ticket Email
      console.log('[EMAIL FLOW TEST] Sending ticket email...');
      try {
        const ticketResult = await sendTicketEmail({
          to: testEmail,
          event: {
            title: 'International Music Festival 2026',
            date: '2026-03-15',
            time: '18:00 PM',
            venue: 'Nairobi National Stadium, Kenya',
          },
          booking: {
            code: 'E_AST_' + Math.random().toString(36).substring(7).toUpperCase(),
            tier: 'VIP',
            quantity: 2,
            total: 5000,
          },
          customerName: 'Test User',
          transactionId: 'TXN_' + Date.now(),
        });

        results.push({
          name: 'Ticket Email',
          status: '✓ Sent',
          messageId: ticketResult.messageId,
          details: 'Professional ticket with PDF attachment',
        });
        console.log('[EMAIL FLOW TEST] ✓ Ticket email sent', ticketResult);
      } catch (error) {
        results.push({
          name: 'Ticket Email',
          status: '✗ Failed',
          error: String(error),
        });
        console.error('[EMAIL FLOW TEST] ✗ Ticket email failed', error);
      }
    }

    if (testType === 'full' || testType === 'payment') {
      // Test 2: Payment Confirmation Email
      console.log('[EMAIL FLOW TEST] Sending payment confirmation email...');
      try {
        const paymentResult = await sendPaymentConfirmationEmail({
          to: testEmail,
          eventTitle: 'International Music Festival 2026',
          amount: 5000,
          paymentMethod: 'M-Pesa',
          reference: 'MST' + Date.now(),
          customerName: 'Test User',
          date: new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }),
        });

        results.push({
          name: 'Payment Confirmation Email',
          status: '✓ Sent',
          messageId: paymentResult.messageId,
          details: 'Payment receipt and confirmation',
        });
        console.log('[EMAIL FLOW TEST] ✓ Payment email sent', paymentResult);
      } catch (error) {
        results.push({
          name: 'Payment Confirmation Email',
          status: '✗ Failed',
          error: String(error),
        });
        console.error('[EMAIL FLOW TEST] ✗ Payment email failed', error);
      }
    }

    if (testType === 'full' || testType === 'reminder') {
      // Test 3: Event Reminder Email
      console.log('[EMAIL FLOW TEST] Sending event reminder email...');
      try {
        const reminderResult = await sendEventReminderEmail({
          to: testEmail,
          eventTitle: 'International Music Festival 2026',
          eventDate: '2026-03-15',
          eventTime: '18:00 PM',
          eventVenue: 'Nairobi National Stadium, Kenya',
          ticketCode: 'E_AST_' + Math.random().toString(36).substring(7).toUpperCase(),
          customerName: 'Test User',
          hoursUntilEvent: 24,
        });

        results.push({
          name: 'Event Reminder Email',
          status: '✓ Sent',
          messageId: reminderResult.messageId,
          details: 'Reminder sent 24 hours before event',
        });
        console.log('[EMAIL FLOW TEST] ✓ Reminder email sent', reminderResult);
      } catch (error) {
        results.push({
          name: 'Event Reminder Email',
          status: '✗ Failed',
          error: String(error),
        });
        console.error('[EMAIL FLOW TEST] ✗ Reminder email failed', error);
      }
    }

    if (testType === 'full' || testType === 'cancellation') {
      // Test 4: Cancellation Email
      console.log('[EMAIL FLOW TEST] Sending cancellation email...');
      try {
        const cancellationResult = await sendCancellationEmail({
          to: testEmail,
          eventTitle: 'International Music Festival 2026',
          ticketCode: 'E_AST_' + Math.random().toString(36).substring(7).toUpperCase(),
          refundAmount: 5000,
          customerName: 'Test User',
          reason: 'User requested cancellation',
        });

        results.push({
          name: 'Cancellation Email',
          status: '✓ Sent',
          messageId: cancellationResult.messageId,
          details: 'Booking cancellation and refund confirmation',
        });
        console.log('[EMAIL FLOW TEST] ✓ Cancellation email sent', cancellationResult);
      } catch (error) {
        results.push({
          name: 'Cancellation Email',
          status: '✗ Failed',
          error: String(error),
        });
        console.error('[EMAIL FLOW TEST] ✗ Cancellation email failed', error);
      }
    }

    const allSuccess = results.every((r) => r.status.includes('✓'));

    return NextResponse.json({
      success: allSuccess,
      message: allSuccess
        ? `✓ All ${results.length} email(s) sent successfully!`
        : `⚠ Some emails failed. Check details below.`,
      timestamp: new Date().toISOString(),
      testEmail,
      provider: 'Resend (with SMTP fallback)',
      emails: results,
      instructions: [
        `1. Check your email (${testEmail}) inbox and spam folder`,
        '2. Look for emails from EventAST Tickets',
        '3. Verify PDF attachments for ticket email',
        '4. Check Resend dashboard: https://resend.com/emails',
      ],
      nextSteps: [
        'Once verified, test the full payment → email flow',
        'URL: GET http://localhost:3000/api/test/payment-flow?email=' + testEmail,
      ],
    });
  } catch (error) {
    console.error('[EMAIL FLOW TEST ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: String(error),
        message: error instanceof Error ? error.message : 'Email flow test failed',
        tips: [
          'Make sure .env.local has RESEND_API_KEY',
          'Check .env.local has valid SMTP credentials as fallback',
          'Verify EMAIL_FROM is set correctly',
          'Check server console for detailed error messages',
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
      type = 'full', // full, ticket, payment, reminder, cancellation
    } = body;

    // Redirect to GET handler with query params
    const url = new URL(request.url);
    url.pathname = '/api/test/email-flow';
    url.searchParams.set('email', email);
    url.searchParams.set('type', type);

    // Re-invoke as GET
    const getRequest = new NextRequest(url, { method: 'GET' });
    return GET(getRequest);
  } catch (error) {
    console.error('[EMAIL FLOW TEST ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: String(error),
      },
      { status: 500 }
    );
  }
}

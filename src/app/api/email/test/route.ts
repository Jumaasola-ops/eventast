import { NextRequest, NextResponse } from 'next/server';
import { sendTicketEmail, sendPaymentConfirmationEmail, sendEventReminderEmail } from '@/lib/emailTemplates';

/**
 * Test endpoint for Resend email integration
 * GET /api/email/test - Send test emails
 * POST /api/email/test - Send email with custom params
 */

export async function GET(request: NextRequest) {
  try {
    const { nextUrl: { searchParams } } = request;
    const testEmail = searchParams.get('email') || 'test@example.com';
    const testType = searchParams.get('type') || 'ticket';

    console.log('[TEST] Sending test email', { testEmail, testType });

    if (testType === 'ticket') {
      const result = await sendTicketEmail({
        to: testEmail,
        event: {
          title: 'Test Music Festival 2026',
          date: '2026-03-15',
          time: '18:00',
          venue: 'National Stadium, Nairobi',
        },
        booking: {
          code: 'E_AST_TEST_' + Date.now(),
          tier: 'VIP',
          quantity: 2,
          total: 5000,
        },
        customerName: 'Test User',
        transactionId: 'TXN_TEST_' + Date.now(),
      });

      return NextResponse.json({
        success: true,
        message: 'Ticket email sent successfully via Resend',
        messageId: result.messageId,
        testEmail,
        type: 'ticket',
      });
    }

    else if (testType === 'payment') {
      const result = await sendPaymentConfirmationEmail({
        to: testEmail,
        eventTitle: 'Test Music Festival 2026',
        amount: 5000,
        paymentMethod: 'M-Pesa',
        reference: 'TXN_' + Date.now(),
        customerName: 'Test User',
        date: new Date().toLocaleDateString(),
      });

      return NextResponse.json({
        success: true,
        message: 'Payment confirmation email sent successfully via Resend',
        messageId: result.messageId,
        testEmail,
        type: 'payment',
      });
    }

    else if (testType === 'reminder') {
      const result = await sendEventReminderEmail({
        to: testEmail,
        eventTitle: 'Test Music Festival 2026',
        eventDate: '2026-03-15',
        eventTime: '18:00',
        eventVenue: 'National Stadium, Nairobi',
        ticketCode: 'E_AST_TEST_' + Date.now(),
        customerName: 'Test User',
        hoursUntilEvent: 24,
      });

      return NextResponse.json({
        success: true,
        message: 'Event reminder email sent successfully via Resend',
        messageId: result.messageId,
        testEmail,
        type: 'reminder',
      });
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid email type. Use: ticket, payment, or reminder',
      availableTypes: ['ticket', 'payment', 'reminder'],
    }, { status: 400 });
  } catch (error) {
    console.error('[TEST EMAIL ERROR]', error);
    return NextResponse.json({
      success: false,
      error: String(error),
      message: error instanceof Error ? error.message : 'Failed to send test email',
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, type = 'ticket', ...params } = body;

    if (!email) {
      return NextResponse.json({
        success: false,
        error: 'Email address is required',
      }, { status: 400 });
    }

    console.log('[TEST] Sending custom email', { email, type });

    if (type === 'ticket') {
      const result = await sendTicketEmail({
        to: email,
        event: params.event || {
          title: 'Test Event',
          date: '2026-03-15',
          time: '18:00',
          venue: 'Test Venue',
        },
        booking: params.booking || {
          code: 'E_AST_' + Date.now(),
          tier: 'VIP',
          quantity: 1,
          total: 1000,
        },
        customerName: params.customerName || 'Test User',
        transactionId: params.transactionId || 'TXN_' + Date.now(),
      });

      return NextResponse.json({
        success: true,
        message: 'Ticket email sent successfully',
        messageId: result.messageId,
      });
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid email type',
    }, { status: 400 });
  } catch (error) {
    console.error('[TEST EMAIL ERROR]', error);
    return NextResponse.json({
      success: false,
      error: String(error),
    }, { status: 500 });
  }
}

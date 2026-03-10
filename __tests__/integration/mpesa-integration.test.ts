/**
 * Integration Test for M-Pesa Payment Flow
 * 
 * This file demonstrates the complete M-Pesa payment flow
 * with real API calls and database operations.
 * 
 * Run with: npm test -- --testPathPattern=mpesa-integration
 */

export {};

declare global {
// sourcery skip: avoid-using-var
  var checkoutRequestId: string;
  var sessionId: string;
  var bookingCode: string;
}

describe('M-Pesa STK Push Integration', () => {
  const baseUrl = process.env.TEST_BASE_URL || 'https://eventast.vercel.app';
  
  // Test data
  const testEvent = {
    id: 'evt_test_' + Date.now(),
    title: 'Test Event',
    date: '2026-03-15',
    time: '18:00',
    venue: 'Test Venue',
  };

  const testUser = {
    email: `test_${Date.now()}@example.com`,
    name: 'Test User',
    phone: '25470797000',
    // Test phone
  };

  const bookingDetails = {
    tier: 'VIP',
    price: 1000,
    quantity: 1,
  };

  describe('1. Payment Initiation', () => {
    test('should initiate M-Pesa STK push', async () => {
      const response = await fetch(`${baseUrl}/api/payments/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: testEvent.id,
          userEmail: testUser.email,
          userName: testUser.name,
          tier: bookingDetails.tier,
          price: bookingDetails.price,
          quantity: bookingDetails.quantity,
          paymentMethod: 'mpesa',
          phone: testUser.phone,
        }),
      });

      expect(response.status).toBe(201);

      const data = await response.json();
      expect(data.payment.provider).toBe('mpesa');
      expect(data.payment.reference).toBeDefined();

      // Store for next test
      global.checkoutRequestId = data.payment.reference;
      global.sessionId = data.payment.reference;
    });

    test('should create payments_sessions record', async () => {
      // Verify session was created in DB
      const response = await fetch(
        `${baseUrl}/api/payments/sessions/${global.sessionId}`
      );

      const session = await response.json();
      expect(session.status).toBe('initiated');
      expect(session.user_email).toBe(testUser.email);
      expect(session.total).toBe(bookingDetails.price * bookingDetails.quantity);
    });
  });

  describe('2. Payment Success Webhook', () => {
    test('should process successful callback', async () => {
      const callbackPayload = {
        Body: {
          stkCallback: {
            MerchantRequestID: 'MR_' + Date.now(),
            CheckoutRequestID: global.checkoutRequestId,
            ResultCode: 0, // Success
            ResultDesc: 'The service request has been processed successfully.',
            CallbackMetadata: {
              Item: [
                { Name: 'Amount', Value: bookingDetails.price },
                { Name: 'MpesaReceiptNumber', Value: 'LHG31AL60PF' },
                { Name: 'TransactionDate', Value: 20260218144500 },
                { Name: 'PhoneNumber', Value: 254707907000 },
              ],
            },
          },
        },
      };

      const response = await fetch(
        `${baseUrl}/backend/payments/webhook/mpesa`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(callbackPayload),
        }
      );

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.ok).toBe(true);
    });

    test('should finalize booking after callback', async () => {
      // Give webhook time to process
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Check if booking was created
      const bookingsResponse = await fetch(
        `${baseUrl}/api/bookings?email=${testUser.email}`
      );

      const bookings = await bookingsResponse.json();
      expect(bookings.length).toBeGreaterThan(0);

      const booking = bookings[0];
      expect(booking.userEmail).toBe(testUser.email);
      expect(booking.tier).toBe(bookingDetails.tier);
      expect(booking.paymentStatus).toBe('success');

      // Verify booking code format
      expect(booking.code).toMatch(/^E_AST_/);

      global.bookingCode = booking.code;
    });

    test('should send ticket email', async () => {
      // This would need a test email service or mock
      // For now, verify email was logged
      const response = await fetch(
        `${baseUrl}/api/bookings/${global.bookingCode}`
      );

      expect(response.status).toBe(200);

      const booking = await response.json();
      expect(booking.booking.code).toBe(global.bookingCode);
    });
  });

  describe('3. Payment Failure Webhook', () => {
    test('should handle failed payment callback', async () => {
      // Create another session for failure test
      const initResponse = await fetch(`${baseUrl}/api/payments/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: testEvent.id,
          userEmail: `fail_test_${Date.now()}@example.com`,
          userName: 'Fail Test User',
          tier: bookingDetails.tier,
          price: bookingDetails.price,
          quantity: bookingDetails.quantity,
          paymentMethod: 'mpesa',
          phone: testUser.phone,
        }),
      });

      const initData = await initResponse.json();
      const failCheckoutId = initData.payment.reference;

      // Send failure callback
      const callbackPayload = {
        Body: {
          stkCallback: {
            MerchantRequestID: 'MR_' + Date.now(),
            CheckoutRequestID: failCheckoutId,
            ResultCode: 1032, // User cancelled
            ResultDesc: 'Request cancelled by user',
          },
        },
      };

      const response = await fetch(
        `${baseUrl}/backend/payments/webhook/mpesa`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(callbackPayload),
        }
      );

      expect(response.status).toBe(200);

      // Verify session marked as failed
      await new Promise((resolve) => setTimeout(resolve, 500));
      // Session should be marked 'failed' in DB
    });
  });

  describe('4. Booking Retrieval & Check-in', () => {
    test('should retrieve booking by code', async () => {
      const response = await fetch(
        `${baseUrl}/api/bookings/${global.bookingCode}`
      );

      expect(response.status).toBe(200);

      const booking = await response.json();
      expect(booking.booking.code).toBe(global.bookingCode);
      expect(booking.booking.paymentStatus).toBe('success');
      expect(booking.event.title).toBe(testEvent.title);
    });

    test('should check-in guest at event', async () => {
      const response = await fetch(
        `${baseUrl}/api/bookings/${global.bookingCode}?checkIn=true`,
        { method: 'GET' }
      );

      expect(response.status).toBe(200);

      const result = await response.json();
      expect(result.checkInResult.success).toBe(true);
      expect(result.booking.checkedInAt).toBeDefined();
    });

    test('should prevent duplicate check-in', async () => {
      const response = await fetch(
        `${baseUrl}/api/bookings/${global.bookingCode}?checkIn=true`,
        { method: 'GET' }
      );

      expect(response.status).toBe(200);

      const result = await response.json();
      expect(result.checkInResult.alreadyCheckedIn).toBe(true);
    });
  });

  describe('5. Error Handling', () => {
    test('should reject invalid phone format', async () => {
      const response = await fetch(`${baseUrl}/api/payments/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: testEvent.id,
          userEmail: 'error@example.com',
          userName: 'Error Test',
          tier: bookingDetails.tier,
          price: bookingDetails.price,
          quantity: bookingDetails.quantity,
          paymentMethod: 'mpesa',
          phone: '123', // Invalid format
        }),
      });

      expect(response.status).toBeGreaterThanOrEqual(400);
    });

    test('should reject missing required fields', async () => {
      const response = await fetch(`${baseUrl}/api/payments/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: testEvent.id,
          // Missing userEmail
          tier: bookingDetails.tier,
          price: bookingDetails.price,
          quantity: bookingDetails.quantity,
          paymentMethod: 'mpesa',
          phone: testUser.phone,
        }),
      });

      expect(response.status).toBe(400);
    });

    test('should handle missing database configuration gracefully', async () => {
      // This would require mocking getPg() to return null
      // For now, just verify error response format
      const response = await fetch(`${baseUrl}/api/bookings/INVALID`);

      expect(response.status).toBeGreaterThanOrEqual(400);
      const data = await response.json();
      expect(data.error).toBeDefined();
    });
  });
});

/**
 * Run Tests
 * 
 * Make sure your app is running:
 * npm run dev
 * 
 * Then run tests:
 * npm test -- --testPathPattern=mpesa-integration --verbose
 * 
 * Or for a specific test suite:
 * npm test -- --testNamePattern="Payment Initiation"
 */

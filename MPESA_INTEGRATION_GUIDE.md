# M-Pesa STK Push Integration - Complete Guide

## Overview

This is a production-ready M-Pesa STK Push integration for event ticket payments using Safaricom's Daraja API.

**Key Features:**
- ✅ Automatic ticket confirmation after payment
- ✅ Automatic ticket email delivery
- ✅ Idempotent callback handling (no double processing)
- ✅ Token caching for performance
- ✅ Environment-agnostic (sandbox & production)
- ✅ Comprehensive logging
- ✅ Phone number validation
- ✅ Complete payment status tracking

---

## Architecture

### Directory Structure

```
src/lib/mpesa/
├── index.ts              # Main export file
├── config.ts             # Configuration & environment setup
├── auth.ts               # OAuth token generation & caching
├── utils.ts              # Utilities (formatting, timestamps, passwords)
├── stk-push.ts           # STK Push initiation logic
└── query.ts              # Payment status query

src/app/api/payments/mpesa/
├── stk-push/route.ts     # POST /api/payments/mpesa/stk-push
└── query/[checkoutRequestId]/route.ts  # GET /api/payments/mpesa/query/:id

backend/payments/webhook/mpesa/
└── route.ts              # POST /backend/payments/webhook/mpesa (Safaricom callback)

migrations/
└── 001_create_payments_table.sql  # Database schema
```

---

## Environment Variables

Add these to your `.env.local`:

```bash
# M-Pesa Daraja API
MPESA_CONSUMER_KEY=your_consumer_key_here
MPESA_CONSUMER_SECRET=your_consumer_secret_here
MPESA_SHORTCODE=174379
MPESA_PASSKEY=your_passkey_here
MPESA_CALLBACK_URL=https://yourdomain.com/backend/payments/webhook/mpesa
MPESA_ENV=sandbox  # or 'production'

# Site URL for redirects
SITE_URL=https://yourdomain.com
```

### Getting Credentials from Safaricom

1. Go to [Safaricom Daraja](https://developer.safaricom.co.ke/)
2. Create an app
3. Copy Consumer Key & Consumer Secret
4. Get your Business Shortcode from your M-Pesa account
5. Generate a Passkey for STK Push

---

## Payment Flow

### 1. Initiate Payment (Frontend → Backend)

**Endpoint:** `POST /api/payments/mpesa/stk-push`

**Request:**
```json
{
  "phoneNumber": "0712345678",
  "amount": 500,
  "eventId": "event-uuid-here",
  "ticketId": "ticket-uuid-here",
  "description": "Concert Ticket"
}
```

**Response (Success - 201):**
```json
{
  "success": true,
  "payment": {
    "id": "payment-uuid",
    "checkoutRequestId": "ws_co_011220241234567890",
    "merchantRequestId": "1234567-1234567-123456",
    "status": "PENDING",
    "message": "STK push sent successfully"
  }
}
```

**What Happens:**
- ✅ Phone number validated & formatted to 2547XXXXXXXX
- ✅ STK Push prompt sent to customer's phone
- ✅ Payment record created in database with status=PENDING
- ✅ `checkoutRequestId` stored for callback matching

---

### 2. Customer Enters M-Pesa PIN

Customer receives a prompt on their phone and enters their M-Pesa PIN.

---

### 3. Safaricom Sends Callback (Safaricom → Backend)

**Endpoint:** `POST /backend/payments/webhook/mpesa`

**Callback Payload from Safaricom:**
```json
{
  "Body": {
    "stkCallback": {
      "MerchantRequestID": "1234567-1234567-123456",
      "CheckoutRequestID": "ws_co_011220241234567890",
      "ResultCode": 0,
      "ResultDesc": "The service request is processed successfully.",
      "CallbackMetadata": {
        "Item": [
          { "Name": "Amount", "Value": 500 },
          { "Name": "MpesaReceiptNumber", "Value": "SGJ61H16QD" },
          { "Name": "PhoneNumber", "Value": "254712345678" },
          { "Name": "TransactionDate", "Value": "20231201120000" }
        ]
      }
    }
  }
}
```

**Backend Processes:**
- ✅ Validates `CheckoutRequestID` matches database
- ✅ Checks `ResultCode === 0` (success)
- ✅ Extracts M-Pesa receipt number
- ✅ **Updates payment status to PAID**
- ✅ **Confirms booking**
- ✅ **Sends ticket email automatically** ✉️
- ✅ Ensures idempotency (no double processing)

**Response to Safaricom (always 200):**
```json
{ "ok": true }
```

---

### 4. Ticket Email Sent (Auto)

After successful payment:
- ✅ Ticket confirmed in database
- ✅ Email sent to customer with:
  - Ticket code
  - QR code
  - Event details
  - Booking confirmation

---

## API Endpoints

### POST `/api/payments/mpesa/stk-push`

Initiates STK Push payment.

**Request:**
```json
{
  "phoneNumber": "string (required) - Kenyan number",
  "amount": "number (required) - KES amount >= 1",
  "eventId": "string (required) - UUID",
  "ticketId": "string (required) - UUID",
  "description": "string (optional) - Payment description"
}
```

**Response:**
- **201**: Payment initiated successfully
- **400**: Invalid input (missing fields, invalid phone)
- **500**: Server error

---

### GET `/api/payments/mpesa/query/:checkoutRequestId`

Query payment status from Safaricom (optional verification).

**Response:**
```json
{
  "payment": {
    "id": "payment-uuid",
    "checkoutRequestId": "ws_co_...",
    "status": "PAID or PENDING",
    "amount": 500,
    "phoneNumber": "254712345678"
  },
  "safaricomStatus": {
    "resultCode": 0,
    "resultDesc": "Success message"
  }
}
```

---

## Database Schema

The `payments` table tracks all transactions:

```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY,
  phone_number VARCHAR(20),
  amount DECIMAL(10, 2),
  event_id UUID,
  ticket_id UUID,
  booking_id UUID,
  mpesa_receipt_number VARCHAR(20),
  checkout_request_id VARCHAR(100) UNIQUE,
  merchant_request_id VARCHAR(100),
  status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, PAID, FAILED
  payment_method VARCHAR(20) DEFAULT 'mpesa',
  metadata JSONB,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  callback_processed_at TIMESTAMP -- for idempotency
);
```

---

## Key Features Explained

### 1. Phone Number Validation

```typescript
formatPhoneNumber("0712345678")     // → "254712345678"
formatPhoneNumber("+254712345678")  // → "254712345678"
formatPhoneNumber("712345678")      // → "254712345678"
```

### 2. Token Caching

Tokens are cached and reused until 60 seconds before expiry for performance.

```typescript
// First call: fetches new token from Safaricom
await getAccessToken();  // Network call

// Subsequent calls within 1 hour: uses cached token
await getAccessToken();  // Returns cached token (instant)
```

### 3. Idempotency

Callbacks are processed only once, even if received multiple times:

```typescript
// First callback: processes payment, confirms booking, sends email
// Subsequent identical callbacks: skipped (callback_processed_at is set)
```

### 4. Automatic Ticket Confirmation

When payment succeeds:
```typescript
// 1. Payment status → PAID
// 2. Booking status → confirmed
// 3. Email sent with ticket
```

---

## Error Handling

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "Invalid Kenyan phone number" | Wrong format | Use 0712345678 or +254712345678 |
| "MPESA_CONSUMER_KEY not configured" | Missing env var | Add to .env.local |
| "STK push failed: Checkout request rejected" | Shortcode issue | Verify MPESA_SHORTCODE |
| "Failed to get access token" | Wrong credentials | Check MPESA_CONSUMER_KEY/SECRET |

### Logging

All operations are logged:

```
[M-Pesa STK Push] Initiating payment...
[M-Pesa Callback Received] checkoutRequestId: ws_co_...
[M-Pesa Payment Success] mpesaReceipt: SGJ61H16QD
[Booking Confirmed] ID: booking-uuid
[Ticket Email Sent] to user@email.com
```

---

## Testing Locally (Sandbox)

1. Set `MPESA_ENV=sandbox` in `.env.local`

2. Use Safaricom's test credentials:
   - Consumer Key: `provided by Safaricom`
   - Consumer Secret: `provided by Safaricom`

3. Test flow:
   ```bash
   # 1. Initiate payment
   curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
     -H "Content-Type: application/json" \
     -d '{
       "phoneNumber": "254712345678",
       "amount": 500,
       "eventId": "test-event",
       "ticketId": "test-ticket"
     }'

   # 2. Get checkoutRequestId from response
   # 3. Simulate callback with STK Push simulator on Daraja portal
   # 4. Check database: payments table should show PAID
   ```

---

## Production Deployment

1. **Switch to production:**
   ```bash
   MPESA_ENV=production
   MPESA_CONSUMER_KEY=your_production_key
   MPESA_CONSUMER_SECRET=your_production_secret
   ```

2. **Update callback URL:**
   ```bash
   MPESA_CALLBACK_URL=https://yourdomain.com/backend/payments/webhook/mpesa
   ```

3. **Database migration:**
   ```bash
   # Run migration to create payments table
   npm run migrate
   ```

4. **Monitor logs:**
   ```bash
   # Check production logs for any callback issues
   tail -f logs/mpesa.log
   ```

---

## Troubleshooting

### Payment shows PENDING but no callback received

1. Check `MPESA_CALLBACK_URL` is publicly accessible
2. Verify firewall/WAF allows POST from Safaricom IPs
3. Check application logs for errors
4. Use query endpoint to check Safaricom status:
   ```bash
   GET /api/payments/mpesa/query/ws_co_...
   ```

### Email not sent after payment

1. Check email configuration in `.env.local`
2. Verify `sendTicketEmail()` is implemented
3. Check logs: `[Ticket Email Sent]` or `[Email Send Error]`
4. Ensure ticket record has valid user email

### Duplicate bookings after callback

Cannot happen - idempotency check prevents double processing.

---

## Migration from Old System

The new system is fully compatible:

1. Old payment records remain in `payments_sessions` table
2. New payments go to `payments` table
3. Both systems can coexist

To migrate:
```sql
INSERT INTO payments (phone_number, amount, event_id, status, ...)
SELECT phone, total, event_id, 'PAID', ...
FROM payments_sessions
WHERE payment_method = 'mpesa' AND status = 'completed';
```

---

## Support & Resources

- [Safaricom Daraja Docs](https://developer.safaricom.co.ke/)
- [STK Push Integration Guide](https://developer.safaricom.co.ke/Documentation#stkpush)
- [Test Credentials](https://developer.safaricom.co.ke/test_credentials)

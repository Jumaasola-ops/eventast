# Safaricom Daraja M-Pesa Integration Testing Guide

## Overview

This guide walks you through testing the complete M-Pesa STK Push integration with Safaricom's Daraja API.

## Prerequisites

### 1. Get Sandboxed Credentials

1. Go to [Safaricom Daraja Console](https://developer.safaricom.co.ke)
2. Create a developer account (free)
3. Create an app to get:
   - **Consumer Key**
   - **Consumer Secret**
   - **Shortcode** (e.g., `174379` for sandbox testing)
   - **Passkey** (for STK Push)

### 2. Configure Environment Variables

Add to `.env.local`:

```env
MPESA_CONSUMER_KEY=your_consumer_key_here
MPESA_CONSUMER_SECRET=your_consumer_secret_here
MPESA_SHORTCODE=174379
MPESA_PASSKEY=your_passkey_here
```

### 3. Set Up Your App

Make sure your app is running:

```bash
npm run dev
# App runs on http://localhost:3000
```

## Testing Steps

### Step 1: Verify OAuth Token Generation

Run the test script to verify your credentials work:

```bash
node scripts/test-daraja.js
```

**Expected Output:**
```
✅ All credentials present
✅ OAuth token received
✅ STK Push initiated successfully
```

**If it fails:**
- Double-check credentials from [Daraja Console](https://developer.safaricom.co.ke)
- Ensure you're using **SANDBOX** credentials (not production)
- Check your internet connection

### Step 2: Test STK Push (Actual Device)

#### For Real Device Testing:

1. Use a valid M-Pesa enabled phone number (format: `254XXXXXXXXX`)
2. Ensure you have M-Pesa active on the device
3. Run a booking request from your app:

```bash
curl -X POST http://localhost:3000/api/payments/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt_test_001",
    "userEmail": "user@example.com",
    "userName": "John Doe",
    "tier": "VIP",
    "price": 1000,
    "quantity": 1,
    "paymentMethod": "mpesa",
    "phone": "254712345678"
  }'
```

**Expected Response:**
```json
{
  "payment": {
    "provider": "mpesa",
    "reference": "PS_ABC123XYZ"
  }
}
```

4. **On your phone**, you'll see an M-Pesa STK prompt
5. Enter your M-Pesa PIN to approve payment
6. Wait for callback processing

### Step 3: Test Webhook Locally (Without Real Payment)

Use the webhook simulator to test the callback flow without making payments:

```bash
# Terminal 1: Run your app
npm run dev

# Terminal 2: Send a simulated callback
node scripts/test-webhook.js http://localhost:3000 PS_TEST_001
```

**What this tests:**
- ✅ Webhook receives Safaricom callback
- ✅ Payment session finalized
- ✅ Booking record created
- ✅ Ticket email sent

### Step 4: Monitor Logs

While testing, watch for these logs in your app:

**Successful Flow:**
```
[M-Pesa Callback Received] checkoutRequestId: PS_XXX resultCode: 0
[M-Pesa Payment Success] bookingCode: E_AST_PSK_XXXX amount: 1000
[Payment Session Updated] Status set to completed
[email] Ticket sent successfully bookingCode: E_AST_PSK_XXXX
```

**Failed Flow:**
```
[M-Pesa Payment Failed] checkoutRequestId: PS_XXX resultCode: 1032
[Payment Session Updated] Status set to failed
```

## Transaction Flow Diagram

```
┌─────────────────────────────────┐
│  User Clicks "Book with M-Pesa" │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│  POST /api/payments/initiate        │
│  - Creates payments_sessions record │
│  - Calls mpesaStkPush()             │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│  Safaricom Daraja API               │
│  - Validates credentials            │
│  - Sends STK push to phone          │
│  Returns CheckoutRequestID          │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│  User's Phone                       │
│  - Shows M-Pesa STK prompt          │
│  - User enters PIN                  │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│  Safaricom Gateway                  │
│  - Processes payment                │
│  - Sends callback to webhook        │
└────────────┬────────────────────────┘
             │
             ▼
┌──────────────────────────────────────────────┐
│  POST /backend/payments/webhook/mpesa        │
│  - finalizeBookingFromSession()              │
│  - Creates booking + index records           │
│  - Sends ticket email                        │
│  - Returns 200 OK immediately                │
└──────────────────────────────────────────────┘
             │
             ▼
┌──────────────────────────────────────────────┐
│  User Receives Email                         │
│  - Ticket PDF attachment                     │
│  - Event details                             │
│  - QR code for check-in                      │
└──────────────────────────────────────────────┘
```

## Common Issues & Solutions

### Issue: "M-Pesa shortcode/passkey not configured"

**Solution:**
```env
# Verify these are in .env.local
MPESA_SHORTCODE=174379
MPESA_PASSKEY=your_actual_passkey
```

### Issue: "Daraja Error: Invalid credentials"

**Solution:**
- Regenerate credentials at [Daraja Console](https://developer.safaricom.co.ke)
- Copy them exactly (no extra spaces)
- Restart your app: `npm run dev`

### Issue: "Phone number not in international format"

**Solution:**
Use format: `254XXXXXXXXX` (replace 0 with 254)
```
Valid:   254712345678
Invalid: 0712345678 or +254712345678
```

### Issue: Webhook callback not received

**Checklist:**
- [ ] Your app is running on http://localhost:3000
- [ ] Database connection works (check env vars)
- [ ] Firewall allows Safaricom callbacks
- [ ] For production: Set valid CallBackURL in env
- [ ] Check app logs for errors

## Database Schema Check

Verify your database has the required tables:

```sql
-- Check payments_sessions table exists
SELECT * FROM payments_sessions LIMIT 1;

-- Check bookings_index table exists
SELECT * FROM bookings_index LIMIT 1;

-- View your test session
SELECT * FROM payments_sessions 
WHERE provider_reference LIKE 'PS_%' 
ORDER BY created_at DESC LIMIT 5;
```

## Production Checklist

Before going live:

- [ ] Switch credentials to **production** (not sandbox)
- [ ] Set `MPESA_ENVIRONMENT=production` if applicable
- [ ] Configure real `SITE_URL` for ticket links
- [ ] Set up SSL/HTTPS for callback URL
- [ ] Configure email (SendGrid or SMTP)
- [ ] Test with actual payment
- [ ] Monitor logs for errors
- [ ] Set up backup/fallback payment method

## Testing Tools

### cURL - Manual API Testing

```bash
# Initiate STK Push
curl -X POST http://localhost:3000/api/payments/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt_001",
    "userEmail": "test@example.com",
    "userName": "Test User",
    "tier": "Standard",
    "price": 500,
    "quantity": 1,
    "paymentMethod": "mpesa",
    "phone": "254712345678"
  }'

# Simulate webhook callback
curl -X POST http://localhost:3000/backend/payments/webhook/mpesa \
  -H "Content-Type: application/json" \
  -d '{
    "Body": {
      "stkCallback": {
        "MerchantRequestID": "MR_ABC",
        "CheckoutRequestID": "PS_TEST_123",
        "ResultCode": 0,
        "ResultDesc": "The service request has been processed successfully.",
        "CallbackMetadata": {
          "Item": [
            {"Name": "Amount", "Value": 500},
            {"Name": "MpesaReceiptNumber", "Value": "ABC123"},
            {"Name": "TransactionDate", "Value": 20240118144500},
            {"Name": "PhoneNumber", "Value": 254712345678}
          ]
        }
      }
    }
  }'
```

### Postman Collection

Import this into Postman:

```json
{
  "info": {
    "name": "EventAST M-Pesa Testing",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Initiate STK Push",
      "request": {
        "method": "POST",
        "url": "http://localhost:3000/api/payments/initiate",
        "body": {
          "mode": "raw",
          "raw": "{\"eventId\": \"evt_001\", \"userEmail\": \"test@example.com\", \"userName\": \"Test\", \"tier\": \"VIP\", \"price\": 1000, \"quantity\": 1, \"paymentMethod\": \"mpesa\", \"phone\": \"254712345678\"}"
        }
      }
    }
  ]
}
```

## Need Help?

- 📚 [Safaricom Daraja Docs](https://developer.safaricom.co.ke/documentation)
- 🐛 Check app logs: `npm run dev` (watch terminal)
- 🔍 Debug webhook: `node scripts/test-webhook.js`
- ✅ Verify credentials: `node scripts/test-daraja.js`

---

**Last Updated:** February 2026

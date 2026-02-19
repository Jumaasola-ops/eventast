# M-Pesa Daraja Testing Cheat Sheet

## Quick Start (5 minutes)

### 1. Get Credentials
→ [https://developer.safaricom.co.ke](https://developer.safaricom.co.ke)
- Sign up → Create App → Copy Consumer Key, Secret, Shortcode, Passkey

### 2. Configure
```bash
# .env.local
MPESA_CONSUMER_KEY=your_key
MPESA_CONSUMER_SECRET=your_secret
MPESA_SHORTCODE=174379
MPESA_PASSKEY=your_passkey
```

### 3. Verify Setup
```bash
npm run dev
node scripts/test-daraja.js
```

Expected: ✅ All credentials present, ✅ OAuth token received

---

## Testing Scenarios

### Scenario 1: Verify Credentials (No Device Needed)
```bash
# Just verify your credentials work
node scripts/test-daraja.js
```

**Checks:**
- ✅ Can authenticate with Safaricom
- ✅ Can request OAuth token
- ✅ Can initiate STK push request

**Time:** ~10 seconds

---

### Scenario 2: Real Device Payment (Need Phone)
```bash
# 1. App must be running
npm run dev

# 2. Make booking request
curl -X POST http://localhost:3000/api/payments/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt_001",
    "userEmail": "your@email.com",
    "userName": "Your Name",
    "tier": "VIP",
    "price": 1,
    "quantity": 1,
    "paymentMethod": "mpesa",
    "phone": "254712345678"
  }'

# 3. Check your phone for M-Pesa prompt
# 4. Enter PIN to complete payment
# 5. Check app logs for success
```

**Checks:**
- ✅ STK prompt appears on phone
- ✅ Payment processes successfully
- ✅ Booking created in database
- ✅ Email received by user

**Time:** ~5 minutes

---

### Scenario 3: Test Webhook (No Phone Needed)
```bash
# 1. App running
npm run dev

# 2. In another terminal, simulate callback
node scripts/test-webhook.js http://localhost:3000

# 3. Watch app logs for processing
```

**Checks:**
- ✅ Webhook receives callback
- ✅ Payment session finalized
- ✅ Booking created
- ✅ Email triggered

**Time:** ~30 seconds

---

### Scenario 4: Test Error Handling
```bash
# Edit scripts/test-webhook.js
# Change: ResultCode: 0  →  ResultCode: 1032

# Run: node scripts/test-webhook.js
```

**Checks:**
- ✅ Handles payment failure gracefully
- ✅ Session marked as failed
- ✅ No booking created
- ✅ No email sent

**Time:** ~30 seconds

---

## Debugging Commands

### Check Logs in Real Time
```bash
npm run dev  # Watch terminal output for [M-Pesa...] logs
```

### Query Database
```sql
SELECT * FROM payments_sessions 
WHERE provider_reference LIKE 'PS_%' 
ORDER BY created_at DESC LIMIT 5;

SELECT * FROM bookings_index 
WHERE payment_status = 'success' 
ORDER BY created_at DESC LIMIT 5;
```

### Test Phone Formats
```
✅ Valid:   254712345678 (international format)
❌ Invalid: 0712345678   (local format)
❌ Invalid: +254712345678 (with +)
```

### Test using cURL

**Initiate Payment:**
```bash
curl -X POST http://localhost:3000/api/payments/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt_001",
    "userEmail": "test@test.com",
    "userName": "Test",
    "tier": "Standard",
    "price": 1000,
    "quantity": 1,
    "paymentMethod": "mpesa",
    "phone": "254712345678"
  }' | jq
```

**Send Callback (Webhook):**
```bash
curl -X POST http://localhost:3000/backend/payments/webhook/mpesa \
  -H "Content-Type: application/json" \
  -d '{
    "Body": {
      "stkCallback": {
        "CheckoutRequestID": "PS_TEST_001",
        "ResultCode": 0,
        "ResultDesc": "Success",
        "CallbackMetadata": {
          "Item": [
            {"Name": "Amount", "Value": 1000},
            {"Name": "MpesaReceiptNumber", "Value": "ABC123"},
            {"Name": "TransactionDate", "Value": 20260218120000},
            {"Name": "PhoneNumber", "Value": 254712345678}
          ]
        }
      }
    }
  }' | jq
```

**Query Booking:**
```bash
curl http://localhost:3000/api/bookings/E_AST_PSK_XXXX | jq
```

---

## Expected Log Output

### ✅ Success Flow
```
[M-Pesa Callback Received] checkoutRequestId: PS_ABC resultCode: 0
[M-Pesa Payment Success] bookingCode: E_AST_PSK_1234 amount: 1000
[Payment Session Updated] Status set to completed
[email] Ticket sent successfully bookingCode: E_AST_PSK_1234
```

### ❌ Failure Flow
```
[M-Pesa Callback Received] checkoutRequestId: PS_ABC resultCode: 1032
[M-Pesa Payment Failed] resultCode: 1032 resultDesc: Request cancelled by user
[Payment Session Updated] Status set to failed
```

### 🔴 Error Flow
```
❌ OAuth Token Error: Invalid credentials
   → Fix: Verify CONSUMER_KEY and CONSUMER_SECRET

❌ STK Push Error: Daraja Error: Invalid amount
   → Fix: Amount must be integer (no decimals)

❌ Connection Error: connect ECONNREFUSED
   → Fix: Make sure app is running: npm run dev

❌ No email provider configured
   → Fix: Set SMTP or SENDGRID credentials in .env.local
```

---

## Common Issues Quick Fix

| Issue | Fix |
|-------|-----|
| "credentials not configured" | Add MPESA_* to .env.local |
| "Invalid credentials" | Regenerate at developer.safaricom.co.ke |
| "Phone number not valid" | Use format: 254XXXXXXXXX |
| "Webhook not received" | Ensure app is running on http://localhost:3000 |
| "Email not sent" | Configure SMTP or SendGrid |
| "Booking not created" | Check database connection |

---

## Files Reference

| File | Purpose |
|------|---------|
| `scripts/test-daraja.js` | Test credentials & OAuth |
| `scripts/test-webhook.js` | Simulate callback |
| `__tests__/integration/mpesa-integration.test.ts` | Full integration tests |
| `DARAJA_TESTING.md` | Complete guide |
| `backend/payments/webhook/mpesa/route.ts` | Webhook handler |
| `src/lib/payments.ts` | M-Pesa API utilities |

---

## Test Checklist

### Before Testing
- [ ] App running: `npm run dev`
- [ ] Credentials in .env.local
- [ ] Database configured
- [ ] Internet connection active

### OAuth Test
- [ ] Run: `node scripts/test-daraja.js`
- [ ] Result: ✅ OAuth token received

### Webhook Test
- [ ] Run: `node scripts/test-webhook.js`
- [ ] Check logs for: `[M-Pesa Payment Success]`
- [ ] Verify booking created in DB

### Real Device Test (Optional)
- [ ] Run: `npm run dev`
- [ ] Make booking request
- [ ] Check phone for STK prompt
- [ ] Enter M-Pesa PIN
- [ ] Verify logs & booking

### Production Ready
- [ ] Switch to production credentials
- [ ] Set SITE_URL environment
- [ ] Configure real callback URL
- [ ] Test with real payment
- [ ] Monitor logs
- [ ] Backup plan for payment failures

---

## Quick Reference: Payment Statuses

```
Status                 | Description
-----------------------|-------------------
'initiated'           | Payment session created
'completed'           | Payment successful, booking created
'failed'              | Payment failed or cancelled
'success'             | Booking confirmed, emails sent
```

## Response Codes from Safaricom

```
Code | Meaning
-----|-----------
0    | ✅ Success
1    | ❌ Insufficient balance
26   | ❌ Invalid pin
1032 | ❌ User cancelled
14   | ❌ Host unavailable
```

---

**Need Help?** Check `DARAJA_TESTING.md` for detailed guide.

Last Updated: February 2026

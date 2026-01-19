# Quick Local Testing

## Prerequisites
```bash
# Terminal 1: Start dev server
npm run dev

# Terminal 2: Start psql for database checks
psql -d your_database_name
```

---

## Test 1: STK Push Initiation

```bash
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "0712345678",
    "amount": 500,
    "eventId": "event-uuid-here",
    "ticketId": "ticket-uuid-here"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "payment": {
    "id": "uuid",
    "checkoutRequestId": "ws_co_...",
    "status": "PENDING"
  }
}
```

**Save the `checkoutRequestId` for next tests**

---

## Test 2: Check Payment Status

```bash
curl -X GET http://localhost:3000/api/payments/mpesa/query/ws_co_XXXXXXXX
```

**Expected Response:**
```json
{
  "payment": {
    "id": "uuid",
    "status": "PENDING",
    "amount": 500
  },
  "safaricomStatus": {
    "resultCode": 1
  }
}
```

---

## Test 3: Simulate Callback (Payment Success)

```bash
curl -X POST http://localhost:3000/backend/payments/webhook/mpesa \
  -H "Content-Type: application/json" \
  -d '{
    "Body": {
      "stkCallback": {
        "MerchantRequestID": "test-merchant",
        "CheckoutRequestID": "ws_co_XXXXXXXX",
        "ResultCode": 0,
        "ResultDesc": "The service request is processed successfully.",
        "CallbackMetadata": {
          "Item": [
            {"Name": "Amount", "Value": 500},
            {"Name": "MpesaReceiptNumber", "Value": "SGJ61H16QD"},
            {"Name": "PhoneNumber", "Value": "254712345678"},
            {"Name": "TransactionDate", "Value": "20240119120000"}
          ]
        }
      }
    }
  }'
```

**Expected Response:**
```json
{ "ok": true }
```

---

## Test 4: Check Database

```sql
-- Terminal with psql open:

SELECT * FROM payments ORDER BY created_at DESC LIMIT 1;

-- Check the fields:
-- phone_number: 254712345678
-- amount: 500
-- status: PAID
-- callback_processed_at: (should be set)
-- mpesa_receipt_number: SGJ61H16QD
```

---

## Test 5: Simulate Duplicate Callback (Idempotency)

Send the same callback again:

```bash
curl -X POST http://localhost:3000/backend/payments/webhook/mpesa \
  -H "Content-Type: application/json" \
  -d '{
    "Body": {
      "stkCallback": {
        "CheckoutRequestID": "ws_co_XXXXXXXX",
        "ResultCode": 0,
        "CallbackMetadata": {
          "Item": [
            {"Name": "Amount", "Value": 500},
            {"Name": "MpesaReceiptNumber", "Value": "SGJ61H16QD"},
            {"Name": "PhoneNumber", "Value": "254712345678"}
          ]
        }
      }
    }
  }'
```

**Check database - should still show only 1 record, not 2**

```sql
SELECT COUNT(*) FROM payments WHERE phone_number = '254712345678';
-- Should return: 1 (not 2)
```

---

## Test 6: Simulate Payment Failure

```bash
curl -X POST http://localhost:3000/backend/payments/webhook/mpesa \
  -H "Content-Type: application/json" \
  -d '{
    "Body": {
      "stkCallback": {
        "CheckoutRequestID": "ws_co_NEW_ID",
        "ResultCode": 1,
        "ResultDesc": "Request cancelled by user"
      }
    }
  }'
```

**Check database - payment should have status: FAILED**

---

## Test 7: Check Server Logs

Look in terminal with `npm run dev` running:

```
[M-Pesa STK Push] Initiated payment...
[M-Pesa Callback Received] checkoutRequestId: ws_co_...
[M-Pesa Payment Success] mpesaReceipt: SGJ61H16QD
[Booking Confirmed] ID: booking-uuid
[Ticket Email Sent] to user@email.com
```

---

## Phone Format Testing

All formats should work:

```bash
# Test format 1: 0712345678
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"0712345678","amount":100,"eventId":"e1","ticketId":"t1"}'

# Test format 2: +254712345678
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"+254712345678","amount":100,"eventId":"e2","ticketId":"t2"}'

# Test format 3: 254712345678
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"254712345678","amount":100,"eventId":"e3","ticketId":"t3"}'

# Test format 4: 712345678
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"712345678","amount":100,"eventId":"e4","ticketId":"t4"}'
```

All should create payment records.

---

## Error Testing

### Invalid phone:
```bash
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"invalid","amount":100,"eventId":"e1","ticketId":"t1"}'
# Should return: 400 "Invalid Kenyan phone number"
```

### Missing fields:
```bash
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"0712345678"}'
# Should return: 400 "Missing required fields"
```

### Invalid amount:
```bash
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"0712345678","amount":0,"eventId":"e1","ticketId":"t1"}'
# Should return: 400 "amount must be >= 1"
```

---

## Database Verification Commands

```sql
-- All payments
SELECT id, phone_number, amount, status, created_at FROM payments;

-- Successful payments
SELECT * FROM payments WHERE status = 'PAID';

-- Failed payments
SELECT * FROM payments WHERE status = 'FAILED';

-- Check idempotency (same phone, should have unique checkoutRequestId)
SELECT phone_number, COUNT(*) FROM payments GROUP BY phone_number;

-- Check callback processing
SELECT checkout_request_id, callback_processed_at FROM payments WHERE callback_processed_at IS NOT NULL;

-- All fields
SELECT * FROM payments LIMIT 1;
```

---

## Quick Checklist

- [ ] Test 1: STK Push initiates → payment record created (PENDING)
- [ ] Test 2: Query shows payment as PENDING
- [ ] Test 3: Callback received → payment status changes to PAID
- [ ] Test 4: Database shows PAID status & receipt number
- [ ] Test 5: Duplicate callback → no duplicate record
- [ ] Test 6: Failed callback → status is FAILED
- [ ] Test 7: Logs show all steps
- [ ] Phone: All 4 formats work
- [ ] Error: Invalid phone rejected
- [ ] Error: Missing fields rejected

---

## Troubleshooting

**Dev server won't start:**
```bash
npm run dev
# Check for errors, might be TS compilation issues
```

**Database migration not run:**
```bash
npm run migrate
# If error, run manually in Supabase dashboard
```

**No payments table:**
```bash
psql -c "SELECT 1 FROM payments LIMIT 1;"
# If error "relation does not exist", run migration
```

**Callback not processing:**
```bash
# Check dev server logs for errors
# Check database: SELECT * FROM payments;
# If status still PENDING after callback, check logs for errors
```

**Email not sending:**
- Email only sends if booking exists and ticket exists
- Check SMTP_* environment variables
- Check logs for "[Email Send Error]"

---

Ready? Start with **Test 1** above!

# M-Pesa Integration Setup Checklist

## Prerequisites

- [ ] Safaricom Daraja account created
- [ ] Test/Production credentials obtained
- [ ] PostgreSQL database with Supabase
- [ ] Node.js 18+
- [ ] Email service configured (for ticket sending)

---

## Step 1: Get Safaricom Credentials

### In Safaricom Daraja Portal:

1. Go to [https://developer.safaricom.co.ke/](https://developer.safaricom.co.ke/)
2. Create account and login
3. Create a new app:
   - App name: "Event Ast M-Pesa"
   - Choose STK Push
4. Copy these credentials:
   - **Consumer Key** → `MPESA_CONSUMER_KEY`
   - **Consumer Secret** → `MPESA_CONSUMER_SECRET`

5. Get your **M-Pesa Shortcode** (Business Shortcode):
   - Usually provided by Safaricom
   - Common test shortcode: `174379`
   - Production: Your actual business shortcode

6. Generate **Passkey** (for STK Push):
   - In Daraja portal: Settings → Generate Passkey
   - Copy the passkey → `MPESA_PASSKEY`

---

## Step 2: Configure Environment

### Update `.env.local`:

```bash
# M-Pesa Configuration
MPESA_CONSUMER_KEY=your_consumer_key_here
MPESA_CONSUMER_SECRET=your_consumer_secret_here
MPESA_SHORTCODE=174379
MPESA_PASSKEY=your_passkey_here
MPESA_CALLBACK_URL=https://yourdomain.com/backend/payments/webhook/mpesa
MPESA_ENV=sandbox

# Site URL (used for payment flow)
SITE_URL=https://yourdomain.com

# Email Configuration (for ticket delivery)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@yourdomain.com
```

---

## Step 3: Database Migration

### Run the migration to create the payments table:

**Option A: Using Supabase Dashboard**
1. Go to Supabase Dashboard
2. SQL Editor
3. Copy contents of `migrations/001_create_payments_table.sql`
4. Run the query

**Option B: Using CLI**
```bash
npm run migrate
# or
supabase db push
```

---

## Step 4: Verify Database Table

```sql
-- Check if payments table exists
SELECT * FROM payments LIMIT 1;

-- Should return empty table with columns:
-- id, phone_number, amount, event_id, ticket_id, 
-- mpesa_receipt_number, checkout_request_id, 
-- status, payment_method, metadata, created_at, etc.
```

---

## Step 5: Test Integration

### Test 1: Phone Number Formatting

```typescript
import { formatPhoneNumber } from '@/lib/mpesa/utils';

formatPhoneNumber("0712345678");     // ✅ "254712345678"
formatPhoneNumber("+254712345678");  // ✅ "254712345678"
formatPhoneNumber("712345678");      // ✅ "254712345678"
```

### Test 2: Token Generation

```typescript
import { getAccessToken } from '@/lib/mpesa/auth';

try {
  const token = await getAccessToken();
  console.log('Token generated:', token.substring(0, 20) + '...');
} catch (e) {
  console.error('Token error:', e.message);
}
```

### Test 3: STK Push Initiation

```bash
curl -X POST http://localhost:3000/api/payments/mpesa/stk-push \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "254712345678",
    "amount": 500,
    "eventId": "test-event-uuid",
    "ticketId": "test-ticket-uuid"
  }'
```

Expected response:
```json
{
  "success": true,
  "payment": {
    "id": "payment-uuid",
    "checkoutRequestId": "ws_co_011220241234567890",
    "status": "PENDING"
  }
}
```

### Test 4: Simulate Callback

Use Safaricom's STK Push Simulator to test callback:
1. In Daraja portal: Tools → STK Push Simulator
2. Enter `checkoutRequestId` from test
3. Simulate payment success
4. Check database: `payments` table should show status = PAID

---

## Step 6: Test Ticket Email

After successful callback:
```sql
SELECT * FROM payments WHERE status = 'PAID' LIMIT 1;
```

Check email inbox for ticket delivery.

---

## Step 7: Production Deployment

### Before going live:

- [ ] Credentials switched to production (MPESA_ENV=production)
- [ ] Callback URL updated to production domain
- [ ] Email service configured for production
- [ ] Database backups enabled
- [ ] Logging configured
- [ ] Error monitoring setup (Sentry, etc.)
- [ ] Test end-to-end with small amount

### Deploy commands:

```bash
# Build
npm run build

# Start
npm run start

# Monitor logs
tail -f logs/app.log
```

---

## Troubleshooting

### Issue: "MPESA_CONSUMER_KEY not configured"

**Solution:**
- [ ] Check `.env.local` exists
- [ ] Verify `MPESA_CONSUMER_KEY=...` is present (not empty)
- [ ] Restart dev server

### Issue: "Failed to get access token"

**Cause:** Wrong credentials or network issue

**Solution:**
- [ ] Verify credentials in Daraja portal
- [ ] Test consumer key in terminal:
  ```bash
  echo -n "consumerKey:consumerSecret" | base64
  ```
- [ ] Check if Safaricom API is accessible

### Issue: "Invalid Kenyan phone number"

**Cause:** Wrong phone format

**Solution:**
- [ ] Use format: `0712345678` or `+254712345678`
- [ ] Must be exactly 12 digits (254 + 9 digits)

### Issue: "No callback received"

**Cause:** Firewall/WAF blocking Safaricom

**Solution:**
- [ ] Check firewall allows POST from Safaricom IPs
- [ ] Verify callback URL is publicly accessible: `curl https://yourdomain.com/backend/payments/webhook/mpesa`
- [ ] Check server logs for incoming requests

---

## File Structure

```
✅ src/lib/mpesa/
   ├── config.ts       (Configuration)
   ├── auth.ts         (Token generation)
   ├── utils.ts        (Utilities)
   ├── stk-push.ts     (STK Push logic)
   ├── query.ts        (Status query)
   └── index.ts        (Exports)

✅ src/app/api/payments/mpesa/
   ├── stk-push/route.ts           (POST endpoint)
   └── query/[id]/route.ts         (GET endpoint)

✅ backend/payments/webhook/mpesa/
   └── route.ts                    (Callback handler)

✅ migrations/
   └── 001_create_payments_table.sql (Database)

✅ Documentation
   └── MPESA_INTEGRATION_GUIDE.md
```

---

## Next Steps

1. ✅ Environment configured
2. ✅ Database migrated
3. ✅ Integration tested
4. ✅ Ready for production

### For frontend integration:

```typescript
// 1. Collect phone and amount
// 2. Call STK Push API
const response = await fetch('/api/payments/mpesa/stk-push', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    phoneNumber: userPhone,
    amount: ticketPrice,
    eventId,
    ticketId,
  }),
});

// 3. Show confirmation
if (response.ok) {
  showNotification('Check your phone for M-Pesa prompt');
}

// 4. Poll for payment status (optional)
// or wait for automatic ticket email
```

---

## Support

For issues:
- Check logs: `console.log` output or server logs
- Review Daraja documentation: https://developer.safaricom.co.ke/
- Test with sandbox credentials first

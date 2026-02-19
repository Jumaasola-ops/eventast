# Email Testing Guide - NO DATABASE REQUIRED

## Quick Start

### Test Email Sending (NO DB Required) ✅

```
http://localhost:3000/api/test/email-flow?email=jumaelija@yahoo.com&type=full
```

This tests **all 4 email types** without needing a database:
- ✅ Ticket Email (with PDF)
- ✅ Payment Confirmation
- ✅ Event Reminder
- ✅ Cancellation Email

### Test Individual Email Types

**Ticket Only:**
```
http://localhost:3000/api/test/email-flow?email=jumaelija@yahoo.com&type=ticket
```

**Payment Confirmation Only:**
```
http://localhost:3000/api/test/email-flow?email=jumaelija@yahoo.com&type=payment
```

**Event Reminder Only:**
```
http://localhost:3000/api/test/email-flow?email=jumaelija@yahoo.com&type=reminder
```

**Cancellation Only:**
```
http://localhost:3000/api/test/email-flow?email=jumaelija@yahoo.com&type=cancellation
```

### Custom Email (POST)

```bash
curl -X POST http://localhost:3000/api/test/email-flow \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jumaelija@yahoo.com",
    "type": "full"
  }'
```

---

## Expected Response

```json
{
  "success": true,
  "message": "✓ All 4 email(s) sent successfully!",
  "testEmail": "jumaelija@yahoo.com",
  "provider": "Resend (with SMTP fallback)",
  "emails": [
    {
      "name": "Ticket Email",
      "status": "✓ Sent",
      "messageId": "abc123..."
    },
    {
      "name": "Payment Confirmation Email",
      "status": "✓ Sent",
      "messageId": "def456..."
    },
    {
      "name": "Event Reminder Email",
      "status": "✓ Sent",
      "messageId": "ghi789..."
    },
    {
      "name": "Cancellation Email",
      "status": "✓ Sent",
      "messageId": "jkl012..."
    }
  ]
}
```

---

## What to Verify

1. **Check Email** → Look in jumaelija@yahoo.com inbox/spam
2. **Check Ticket PDF** → Download and verify PDF attachment on ticket email
3. **Check Sender** → Should be from "EventAST Tickets <noreply@eventast.com>"
4. **Check Resend Dashboard** → https://resend.com/emails
5. **Check Console** → Look for `[email] Resend - ...` or `[email] SMTP - ...` logs

---

## Test Flow Progression

### Phase 1: Email Only ✅ (Current - NO DB)
```
GET /api/test/email-flow
```
Tests email sending without database

### Phase 2: Full Payment → Email ⏳ (When DB Ready)
```
GET /api/test/payment-flow
```
Tests complete flow: payment initiation → callback → email → booking

---

## Debug Info

If emails fail:

1. **Check .env.local:**
   ```env
   RESEND_API_KEY=re_RE8nq4ek_EBY41NxS66jBqxAmhRHRY79C
   EMAIL_FROM=noreply@eventast.com
   EMAIL_FROM_NAME=EventAST Tickets
   SITE_URL=http://localhost:3000
   ```

2. **Check Provider:** 
   - Primary: Resend (better when domain verified)
   - Fallback: SMTP (Gmail - currently working ✓)

3. **Check Logs:**
   ```
   [email] Resend - Email sent successfully
   [email] SMTP - Email sent successfully
   [email] Resend failed, falling back to SMTP
   ```

---

## Email Sending Flow

```
Test Request
    ↓
emailTemplates.sendTicketEmail()
    ↓
Try Resend API (requires domain verification)
    ↓ (if fails)
Fallback to SMTP (Gmail) ← Currently working!
    ↓
Email sent to jumaelija@yahoo.com ✓
```

---

## Test Coverage

| Email Type | Test Path | DB Required | Status |
|-----------|-----------|------------|--------|
| Ticket | `/api/test/email-flow?type=ticket` | ❌ No | ✅ Ready |
| Payment | `/api/test/email-flow?type=payment` | ❌ No | ✅ Ready |
| Reminder | `/api/test/email-flow?type=reminder` | ❌ No | ✅ Ready |
| Cancellation | `/api/test/email-flow?type=cancellation` | ❌ No | ✅ Ready |
| Full Flow | `/api/test/payment-flow` | ✅ Yes | ⏳ Later |

---

## Next Steps

1. ✅ Run email flow test now (no DB needed)
2. ✅ Verify all 4 emails in your inbox
3. ⏳ Fix database connection
4. ⏳ Run full payment flow test
5. ⏳ Push to production!

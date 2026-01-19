# Quick Setup Checklist - Automatic Ticket Email

## What's Implemented ✅

### 1. **Ticket Generation**
- ✅ PDF ticket generation on-demand
- ✅ Professional EventAST branding
- ✅ All booking details included
- ✅ QR code with verification data
- ✅ Responsive layout

### 2. **Email Integration**
- ✅ `sendTicketEmail()` function in `src/lib/email.ts`
- ✅ HTML email template with professional styling
- ✅ PDF attachment support
- ✅ SMTP configuration ready

### 3. **Payment Integration**
- ✅ Paystack webhook handler
- ✅ M-Pesa webhook handler
- ✅ Auto-triggered after successful payment
- ✅ Database booking creation

---

## Setup Required

### Step 1: Configure SMTP Email Service
Choose one provider and add to `.env.local`:

**Option A: Gmail (Free, for testing)**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=your-email@gmail.com
```
[Get app password](https://myaccount.google.com/apppasswords)

**Option B: SendGrid (Production)**
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG.xxxxxxxxxxx
SMTP_FROM=noreply@eventast.com
```

**Option C: AWS SES**
```env
SMTP_HOST=email-smtp.region.amazonaws.com
SMTP_PORT=587
SMTP_USER=xxxxxx
SMTP_PASS=xxxxxx
SMTP_FROM=tickets@eventast.com
```

### Step 2: Test Email Configuration
After setting SMTP vars, restart your dev server:
```bash
npm run dev
```

### Step 3: Make a Test Payment
1. Go to your website
2. Book an event with test payment
3. Complete payment
4. Check recipient email for ticket PDF

---

## How It Works - Quick Summary

```
Customer Pays
    ↓
Payment Webhook Received
    ↓
Booking Created in Database
    ↓
sendTicketEmail() Called
    ├─ Generate PDF ticket
    ├─ Format HTML email
    └─ Send email with PDF
    ↓
Customer Receives Email with Ticket PDF
```

---

## Email Template Preview

**Subject:** `Your Ticket: [Event Name] - [Ticket Code]`

**Content:**
- Event title and booking details
- Ticket code, tier, quantity, total
- Download/view links
- Check-in instructions

**Attachment:** `EventAST-Ticket-{CODE}.pdf`

---

## Monitoring & Logs

Watch for email delivery logs:
```
[email] Ticket sent successfully {
  messageId: "...",
  to: "customer@example.com",
  bookingCode: "TKT_ABC123"
}
```

Or error logs:
```
[email] SMTP env not configured. Skipping send.
[email] Error sending ticket email: ...
```

---

## Files Modified

- `src/lib/email.ts` - Enhanced with PDF generation & improved email template
- `src/lib/bookings.ts` - Already calls sendTicketEmail (no changes needed)
- `backend/payments/webhook/paystack/route.ts` - Already integrated
- `backend/payments/webhook/mpesa/route.ts` - Already integrated

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Ticket email not received | Check SMTP vars in `.env.local` |
| "SMTP env not configured" | Verify all SMTP env vars are set |
| Email sent but no PDF | Check server logs for errors |
| PDF looks wrong | Email client issue - download PDF to view |
| Test payment not processed | Check webhook signature validation |

---

## Next Steps

1. ✅ Set SMTP environment variables
2. ✅ Test with a real payment
3. ✅ Verify email received with PDF
4. ✅ Customize email template if needed
5. ✅ Monitor logs in production

---

## Support

For questions about:
- **PDF Generation:** See `generateTicketPdf()` in `src/lib/email.ts`
- **Email Sending:** See `sendTicketEmail()` in `src/lib/email.ts`
- **Payment Integration:** See webhook handlers in `backend/payments/webhook/`
- **Booking Flow:** See `src/lib/bookings.ts`

# Ticket Email Workflow - EventAST

## Overview
After a customer makes a successful payment (Paystack or M-Pesa), a professional PDF ticket is automatically generated and sent to their email address.

## Complete Flow

### 1. **Payment Processing**
```
Customer Payment (Paystack/M-Pesa)
    ↓
Payment Provider Webhook Callback
    ↓
Webhook Handler validates signature
```

**Files involved:**
- `backend/payments/webhook/paystack/route.ts` - Paystack webhook handler
- `backend/payments/webhook/mpesa/route.ts` - M-Pesa webhook handler

### 2. **Booking Finalization**
```
Webhook Handler
    ↓
finalizeBookingFromSession() called
    ↓
Create booking record in database
    ├─ Per-event bookings table (e_EVENTID_bookings)
    └─ Global bookings index
    ↓
Fetch event details from Supabase
```

**File:** `src/lib/bookings.ts`

### 3. **Ticket Generation & Email**
```
sendTicketEmail() called with:
  ├─ Recipient email
  ├─ Event details (title, date, time, venue)
  ├─ Booking info (code, tier, quantity, total)
  ├─ Customer name (optional)
  └─ Transaction ID (optional)
    ↓
Generate professional PDF ticket
    ├─ EventAST branded left panel
    ├─ Event information
    ├─ Attendee details
    ├─ Booking/Transaction/Ticket IDs
    └─ Scannable QR Code
    ↓
Send email with PDF attachment
```

**File:** `src/lib/email.ts`

---

## Implementation Details

### PDF Ticket Generation
The `generateTicketPdf()` function in `email.ts` creates a professional ticket with:

**Layout (900x450pt):**
```
┌─────────────────────────────────────────┐
│ [TOP EMERALD STRIPE - 40pt]            │
├─────┬─────────────────┬─────────────────┤
│     │                 │                 │
│LEFT │     MIDDLE      │     RIGHT       │
│PANEL│    SECTION      │   QR CODE       │
│     │                 │                 │
│     │                 │                 │
└─────┴─────────────────┴─────────────────┘
```

**Left Panel (Dark Slate Background):**
- EventAST branding (emerald green text)
- Event name, year
- Date, time, venue

**Middle Section (White Background):**
- Attendee name
- Ticket type & price
- Booking number
- Transaction ID
- Ticket ID (white text on emerald)

**Right Section:**
- QR code with all verification data
- "VALID - Entry Authorized" badge

### Email Content
The email includes:
- Professional HTML formatted message
- Event title in subject line
- Booking details in formatted table
- Call-to-action link to view ticket online
- PDF attachment: `EventAST-Ticket-{CODE}.pdf`

---

## Payment Flow Diagram

### Paystack Payment Flow
```
1. Customer initiates payment via Paystack
   ↓
2. Paystack charges customer
   ↓
3. Webhook: POST /api/payments/webhook/paystack
   ├─ Verify webhook signature
   ├─ Check event type: 'charge.success'
   └─ Extract reference
   ↓
4. Call finalizeBookingFromSession()
   ├─ Create booking
   ├─ Call sendTicketEmail()
   │  └─ Generate PDF + Send Email
   └─ Return booking confirmation
   ↓
5. Customer receives ticket PDF in email
```

### M-Pesa Payment Flow
```
1. Customer initiates STK Push
   ↓
2. Customer enters PIN on phone
   ↓
3. Webhook: POST /api/payments/webhook/mpesa
   ├─ Parse callback metadata
   ├─ Extract M-Pesa receipt
   ├─ Check ResultCode: 0 (success)
   └─ Extract amount
   ↓
4. Call finalizeBookingFromSession()
   ├─ Create booking
   ├─ Call sendTicketEmail()
   │  └─ Generate PDF + Send Email
   └─ Return booking confirmation
   ↓
5. Customer receives ticket PDF in email
```

---

## Email Configuration

Required environment variables in `.env.local`:
```env
# SMTP Configuration
SMTP_HOST=your-smtp-host.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASS=your-app-password
SMTP_FROM=tickets@eventast.com

# Optional: For email ticket preview link
SITE_URL=https://eventast.example.com
```

### Setup Steps:
1. **Gmail (Recommended for testing):**
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-specific-password (generate from Google Account)
   SMTP_FROM=your-email@gmail.com
   ```

2. **SendGrid:**
   ```env
   SMTP_HOST=smtp.sendgrid.net
   SMTP_PORT=587
   SMTP_USER=apikey
   SMTP_PASS=SG.xxxxxxxxxxxxx
   SMTP_FROM=your-email@domain.com
   ```

3. **AWS SES:**
   ```env
   SMTP_HOST=email-smtp.region.amazonaws.com
   SMTP_PORT=587
   SMTP_USER=your-smtp-username
   SMTP_PASS=your-smtp-password
   SMTP_FROM=your-email@domain.com
   ```

---

## Key Functions

### `sendTicketEmail(params)`
**Location:** `src/lib/email.ts`

**Parameters:**
```typescript
{
  to: string;                    // Customer email
  event: {
    title: string;
    date?: string;
    time?: string;
    venue?: string;
  };
  booking: {
    code: string;                // Ticket code
    tier: string;                // Ticket type
    quantity: number;
    total: number;
  };
  customerName?: string;         // Optional: Customer name
  transactionId?: string;        // Optional: Transaction reference
}
```

**Returns:**
```typescript
{
  messageId?: string;            // Success case
  skipped?: boolean;             // SMTP not configured
  error?: string;                // Error case
}
```

**Flow:**
1. Generates PDF ticket
2. Formats HTML email
3. Creates SMTP connection
4. Sends email with PDF attachment
5. Logs result

### `generateTicketPdf(params)`
**Location:** `src/lib/email.ts`

Creates a professional PDF ticket with:
- EventAST branding
- Event information
- Booking details
- QR code (encoded with TXN, BK, TID, ATTENDEE, EVENT)
- Professional styling

---

## Error Handling

### SMTP Not Configured
```
⚠️ SMTP env not configured. Skipping send.
```
**Solution:** Set SMTP environment variables in `.env.local`

### Database Error
```
❌ Error: Database not configured
```
**Solution:** Ensure Postgres database is running and configured

### Email Send Failure
```
❌ Error sending ticket email: [error details]
```
**Solution:** Check SMTP credentials and email configuration

---

## Testing

### Local Testing
1. Configure SMTP with Gmail or SendGrid
2. Make a test payment via Paystack/M-Pesa
3. Check recipient email for ticket PDF

### Logs
Check server logs for email delivery:
```
[email] Ticket sent successfully {
  messageId: "...",
  to: "customer@example.com",
  bookingCode: "TKT_ABC123"
}
```

---

## Ticket Email Features

✅ **Automatic Generation**
- Triggered immediately after successful payment
- No manual intervention needed

✅ **Professional Design**
- Matches EventAST brand (emerald green, dark slate)
- Responsive HTML email
- High-quality PDF attachment

✅ **Complete Information**
- Booking code
- Transaction ID
- Ticket ID
- QR code for verification
- Event details
- Attendee information

✅ **Security**
- QR code encodes sensitive data
- Unique ticket ID per booking
- Signature verification on webhooks

✅ **User Experience**
- Ticket in email + online preview link
- Clear check-in instructions
- Professional formatting
- Mobile-friendly design

---

## Future Enhancements

- [ ] SMS notification with QR code link
- [ ] Ticket resend functionality
- [ ] Multiple ticket formats (mobile ticket)
- [ ] Calendar invitation (.ics file)
- [ ] Ticket transfer/sharing (with restrictions)
- [ ] Digital wallet support (Apple Wallet, Google Pay)

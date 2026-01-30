# Email Template Customization Guide

## Overview

EventAST now includes a comprehensive, customizable email template system with pre-built templates for all user communications. All emails use professional HTML styling and support both HTML and plain-text fallbacks.

## Features

✅ **5 Professional Email Templates**
- Ticket Confirmation
- Payment Confirmation
- Event Reminder
- Booking Cancellation
- Support Response

✅ **Customizable Branding**
- Brand name
- Brand color
- Logo URL support
- Custom email addresses

✅ **Dual Delivery**
- SendGrid (primary) for high deliverability
- SMTP fallback (Gmail, Outlook, etc.)

✅ **Responsive Design**
- Mobile-optimized HTML
- Dark mode friendly
- Accessible typography

✅ **Fallback Support**
- Plain-text versions automatically generated
- Email client compatibility

---

## Configuration

### Environment Variables

Set these in your `.env.local` file to customize email behavior:

```env
# Email Provider
SENDGRID_API_KEY=your_sendgrid_key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=noreply@yourdomain.com

# Branding
EMAIL_BRAND_NAME=EventAST
EMAIL_BRAND_COLOR=#10b981
EMAIL_BRAND_LOGO_URL=https://yourcdn.com/logo.png
EMAIL_FROM_NAME=EventAST Tickets
EMAIL_SUPPORT=support@eventast.com

# Site Configuration
SITE_URL=https://yoursite.com
```

### Default Configuration

If environment variables aren't set, these defaults are used:

```typescript
{
  brandName: 'EventAST',
  brandColor: '#10b981',           // Emerald green
  supportEmail: 'support@eventast.com',
  fromEmail: 'noreply@eventast.com',
  fromName: 'EventAST Tickets',
}
```

---

## Email Templates

### 1. Ticket Confirmation Email

**When Sent:** After successful booking payment

**File:** `src/lib/emailTemplates.ts` → `getTicketEmailTemplate()`

**Function:** `sendTicketEmail()`

**Includes:**
- Event details (date, time, venue)
- Ticket code and tier
- Quantity and total price
- QR code (in PDF attachment)
- View ticket button
- Check-in instructions

**Example Usage:**
```typescript
import { sendTicketEmail } from '@/lib/email';

await sendTicketEmail({
  to: 'john@example.com',
  event: {
    title: 'Concert Night 2026',
    date: '2026-02-15',
    time: '20:00',
    venue: 'Nairobi Arena',
  },
  booking: {
    code: 'TKT_abc1234',
    tier: 'VIP',
    quantity: 2,
    total: 10000,
  },
  customerName: 'John Doe',
  transactionId: 'TXN_12345',
});
```

---

### 2. Payment Confirmation Email

**When Sent:** After payment is processed

**File:** `src/lib/emailTemplates.ts` → `getPaymentConfirmationTemplate()`

**Function:** `sendPaymentConfirmationEmail()`

**Includes:**
- Payment success badge
- Event name
- Amount paid
- Payment method
- Transaction reference
- Payment date

**Example Usage:**
```typescript
import { sendPaymentConfirmationEmail } from '@/lib/email';

await sendPaymentConfirmationEmail({
  to: 'john@example.com',
  eventTitle: 'Concert Night 2026',
  amount: 10000,
  paymentMethod: 'M-Pesa',
  reference: 'PSK_abc123def456',
  customerName: 'John Doe',
  date: new Date().toLocaleDateString(),
});
```

---

### 3. Event Reminder Email

**When Sent:** Hours before the event (typically 24 or 48 hours)

**File:** `src/lib/emailTemplates.ts` → `getEventReminderTemplate()`

**Function:** `sendEventReminderEmail()`

**Includes:**
- Event countdown
- Full event details
- Ticket code reference
- Check-in tips
- View ticket link

**Example Usage:**
```typescript
import { sendEventReminderEmail } from '@/lib/email';

await sendEventReminderEmail({
  to: 'john@example.com',
  eventTitle: 'Concert Night 2026',
  eventDate: '2026-02-15',
  eventTime: '20:00',
  eventVenue: 'Nairobi Arena',
  ticketCode: 'TKT_abc1234',
  customerName: 'John Doe',
  ticketUrl: 'https://eventast.com/bookings/TKT_abc1234',
  hoursUntilEvent: 24,
});
```

---

### 4. Booking Cancellation Email

**When Sent:** When ticket is cancelled and refund is processed

**File:** `src/lib/emailTemplates.ts` → `getCancellationTemplate()`

**Function:** `sendCancellationEmail()`

**Includes:**
- Cancellation confirmation
- Ticket code
- Refund amount
- Refund timeline (5-7 business days)
- Cancellation reason (optional)

**Example Usage:**
```typescript
import { sendCancellationEmail } from '@/lib/email';

await sendCancellationEmail({
  to: 'john@example.com',
  eventTitle: 'Concert Night 2026',
  ticketCode: 'TKT_abc1234',
  refundAmount: 10000,
  customerName: 'John Doe',
  reason: 'User requested cancellation',
});
```

---

### 5. Support Response Email

**When Sent:** In response to user support inquiries

**File:** `src/lib/emailTemplates.ts` → `getSupportResponseTemplate()`

**Function:** `sendSupportResponseEmail()`

**Includes:**
- Original inquiry subject
- Support team response message
- Ticket ID reference
- Follow-up contact option

**Example Usage:**
```typescript
import { sendSupportResponseEmail } from '@/lib/email';

await sendSupportResponseEmail({
  to: 'john@example.com',
  subject: 'Cannot access my ticket',
  message: 'We found your ticket. Here\'s your booking code: TKT_abc1234. Please check your email for the PDF.',
  customerName: 'John Doe',
  ticketId: 'TKT_abc1234',
});
```

---

## Customizing Colors & Branding

### Using Environment Variables

```env
EMAIL_BRAND_COLOR=#FF5733
EMAIL_BRAND_NAME=MyEvents
EMAIL_FROM_NAME=MyEvents Support
```

### Modifying Default Config

Edit `src/lib/emailTemplates.ts`:

```typescript
export const defaultEmailConfig: EmailConfig = {
  brandName: 'MyEventPlatform',
  brandColor: '#FF5733',        // Your brand color
  brandLogoUrl: 'https://yourcdn.com/logo.png',
  supportEmail: 'help@myevents.com',
  fromEmail: 'tickets@myevents.com',
  fromName: 'MyEvents Ticketing',
};
```

---

## Plain Text Fallback

All emails have plain-text versions for clients that don't support HTML:

**Function:** `getPlainTextTemplate()`

```typescript
import { getPlainTextTemplate } from '@/lib/emailTemplates';

const plainText = getPlainTextTemplate({
  template: 'ticket',
  eventTitle: 'Concert Night 2026',
  customerName: 'John Doe',
  ticketCode: 'TKT_abc1234',
  // ... other data
});
```

---

## Email Sending Flow

```
User Action (Book, Pay, Cancel, etc.)
    ↓
Call sendXxxEmail() function
    ↓
Get email config (from env or defaults)
    ↓
Generate HTML template
    ↓
Try SendGrid first
    ├─ Success → Log and return messageId
    └─ Fail → Fallback to SMTP
        ├─ Success → Log and return messageId
        └─ Fail → Log error and return { error }
```

---

## Template Styling Guide

### Colors
- **Primary (Brand):** Defined by `EMAIL_BRAND_COLOR` env var (default: `#10b981`)
- **Dark Accent:** `#065f46` (darker version of brand color)
- **Light Background:** `#f0fdf4` (light green)
- **Text Dark:** `#111827` (very dark gray)
- **Text Muted:** `#6b7280` (medium gray)
- **Borders:** `#d1d5db` (light gray)

### Font Stack
```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
```

### Responsive Design
- Max width: 600px
- Mobile-first approach
- Padding and spacing for readability
- Accessible contrast ratios

---

## Integration Points

### In Payment Webhooks
```typescript
// src/backend/payments/webhook/paystack/route.ts
import { sendTicketEmail, sendPaymentConfirmationEmail } from '@/lib/email';

// After payment verification
await sendPaymentConfirmationEmail({...});
await sendTicketEmail({...});
```

### In Booking Routes
```typescript
// src/backend/bookings/route.ts
import { sendTicketEmail } from '@/lib/email';

// After creating booking
await sendTicketEmail({
  to: userEmail,
  event: eventDetails,
  booking: bookingDetails,
});
```

### In Admin Dashboard
```typescript
// src/app/admin/page.tsx
import { sendSupportResponseEmail } from '@/lib/email';

// When responding to support ticket
await sendSupportResponseEmail({
  to: ticketEmail,
  subject: originalSubject,
  message: adminResponse,
  customerName: userName,
  ticketId: supportTicketId,
});
```

---

## Testing Email Templates

### 1. Create Test Event
```
Go to /events/create → Create a test event
```

### 2. Book Test Ticket
```
Go to /book → Select event → Complete booking
```

### 3. Check Email
- Look for ticket confirmation email
- Verify styling and branding
- Check PDF attachment
- Verify links work

### 4. Test Payment Confirmation
```
Complete payment with test credentials
Verify payment email arrives
```

### 5. Test Event Reminder
```
Create endpoint to trigger reminder
Verify reminder email content
Check datetime formatting
```

---

## Email Delivery Checklist

✅ **Before Production:**
- [ ] Configure SendGrid API key
- [ ] Set SMTP fallback credentials
- [ ] Update brand colors and name
- [ ] Test all email types
- [ ] Verify email addresses are correct
- [ ] Test with real email client
- [ ] Check mobile rendering
- [ ] Verify links and CTAs work
- [ ] Test PDF attachment delivery
- [ ] Check spam filter compliance

✅ **Best Practices:**
- Use consistent brand colors
- Include clear call-to-action buttons
- Add support email in footer
- Keep emails concise
- Use responsive design
- Test on multiple email clients
- Include plain-text fallback
- Authenticate domain (SPF, DKIM, DMARC)

---

## Troubleshooting

### Emails not sending
1. Check environment variables are set correctly
2. Verify API keys/credentials
3. Check SendGrid/SMTP service status
4. Review logs for error messages
5. Test with `console.log()` in email functions

### Styling looks broken
1. Different email clients render HTML differently
2. Verify colors are using hex format (`#XXXXXX`)
3. Use inline styles (not CSS classes)
4. Test with email preview tools
5. Check image URLs are absolute

### Links not working
1. Ensure `SITE_URL` environment variable is set
2. Verify URL encoding for special characters
3. Test link URLs in browser first
4. Check for typos in query parameters

### PDFs not attaching
1. Verify PDF generation isn't erroring
2. Check file size isn't too large
3. Verify MIME type is correct
4. Check email provider attachment limits

---

## Files Structure

```
src/lib/
├── emailTemplates.ts      ← Template definitions
├── email.ts               ← Sending functions
└── payments.ts            ← Integration points

Migrations/
└── 003_add_checkin_to_bookings.sql
```

## Future Enhancements

Potential additions:
1. Internationalization (i18n) support
2. Template preview in admin dashboard
3. Custom template editor UI
4. Email scheduling
5. A/B testing templates
6. Unsubscribe management
7. Email analytics (open/click tracking)
8. Bulk email sending (campaigns)

---

**Status:** ✅ **COMPLETE & PRODUCTION READY**

All templates are fully functional and ready for deployment. Customize colors and branding through environment variables.

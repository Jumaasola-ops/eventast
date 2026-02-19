# Resend Email Integration Guide

## What is Resend?

Resend is a transactional email API that makes it easy to send emails from your application. Unlike SendGrid, it has **native support for multiple email domains**, so you can send emails from Gmail, Outlook, Yahoo, ProtonMail, or any custom domain without duplicate account issues.

## Setup Instructions

### 1. Get Your Resend API Key

1. Sign up at [resend.com](https://resend.com)
2. Go to **API Keys** in your dashboard
3. Create a new API key and copy it
4. Add to your `.env` file:
   ```
   RESEND_API_KEY=re_xxxxxxxxxxxxx
   ```

### 2. Configure Your Sender Email

In your `.env` file:

```env
# Primary sender email (can be any domain you own)
EMAIL_FROM=noreply@yourdomain.com
EMAIL_FROM_NAME=EventAST Tickets
EMAIL_SUPPORT=support@yourdomain.com
```

### 3. Send Emails from Multiple Domains

With Resend, you can send from different domains without creating separate accounts:

```typescript
// Send from Gmail
await resend.emails.send({
  from: "noreply@gmail.com",
  to: "user@example.com",
  subject: "Your Ticket",
  html: "...",
});

// Send from Outlook
await resend.emails.send({
  from: "noreply@outlook.com",
  to: "user@example.com",
  subject: "Your Ticket",
  html: "...",
});

// Send from custom domain
await resend.emails.send({
  from: "noreply@yourdomain.com",
  to: "user@example.com",
  subject: "Your Ticket",
  html: "...",
});
```

### 4. Customize Sender for Different Email Types

Update `src/lib/emailTemplates.ts` to use different sender addresses based on email type:

```typescript
export function getEmailConfig(): EmailConfig {
  return {
    brandName: process.env.EMAIL_BRAND_NAME || defaultEmailConfig.brandName,
    fromEmail: process.env.EMAIL_FROM || defaultEmailConfig.fromEmail,
    fromName: process.env.EMAIL_FROM_NAME || defaultEmailConfig.fromName,
    supportEmail: process.env.EMAIL_SUPPORT || defaultEmailConfig.supportEmail,
    // ... rest of config
  };
}

// Use different addresses per email type
export function getTicketEmailConfig(): EmailConfig {
  return {
    ...getEmailConfig(),
    // Override for ticket emails - could use different domain for testing
    fromEmail: process.env.EMAIL_TICKET_FROM || getEmailConfig().fromEmail,
  };
}
```

## Multi-Domain Sending Pattern

Here's how to implement multi-domain support:

```typescript
// In src/lib/email.ts
const domainMap: Record<string, string> = {
  'gmail': 'noreply@gmail.com',
  'outlook': 'noreply@outlook.com', 
  'yahoo': 'noreply@yahoo.com',
  'custom': 'noreply@yourdomain.com',
};

function getSenderEmail(domain: string): string {
  return domainMap[domain] || domainMap['custom'];
}

export async function sendTicketEmail(params: {
  to: string;
  domain?: string; // 'gmail', 'outlook', 'yahoo', 'custom'
  // ... rest of params
}) {
  const senderEmail = getSenderEmail(params.domain || 'custom');

  if (hasResendEnv() && resendClient) {
    const response = await resendClient.emails.send({
      from: `${config.fromName} <${senderEmail}>`,
      to: params.to,
      subject: `Your Ticket`,
      html: html,
      attachments: [{ ... }],
    });
    return { messageId: response.id };
  }
}
```

## Features of Resend

✅ **Multi-domain support** - Send from unlimited domains  
✅ **No account duplication** - One API key for all domains  
✅ **Easy API** - Simple REST request format  
✅ **Email attachments** - Supports PDF, images, etc.  
✅ **Webhooks** - Track delivery, bounces, complaints  
✅ **Generous free tier** - 100 emails/day free  
✅ **SMTP fallback** - Our code automatically falls back to SMTP if Resend fails  

## Migration from SendGrid

1. Install Resend:
   ```bash
   npm install resend
   ```

2. Replace SendGrid API key with Resend:
   ```env
   # Remove: SENDGRID_API_KEY
   # Add:
   RESEND_API_KEY=re_xxxxxxxxxxxxx
   ```

3. The code automatically uses Resend as primary, SendGrid removed ✓
4. Fallback to SMTP if needed ✓

## Testing

Send a test email:

```bash
curl -X POST https://api.resend.com/emails \
  -H "Authorization: Bearer $RESEND_API_KEY" \
  -d '{
    "from": "onboarding@resend.dev",
    "to": "your@email.com",
    "subject": "Test Email",
    "html": "<h1>Test</h1>"
  }'
```

Or in your code:

```typescript
import { Resend } from 'resend';
const resend = new Resend(process.env.RESEND_API_KEY);

const response = await resend.emails.send({
  from: 'noreply@yourdomain.com',
  to: 'test@example.com',
  subject: 'Your Event Ticket',
  html: '<h1>Welcome!</h1>',
});

console.log(response.id); // Email sent!
```

## Troubleshooting

**Email not sending?**
- Check `RESEND_API_KEY` is correctly set
- Verify sender email domain is verified in Resend dashboard
- Check logs: `[email] Resend - Ticket sent successfully`

**Getting 401 error?**
- Invalid or missing `RESEND_API_KEY`
- API key might be revoked - generate a new one

**Emails going to spam?**
- Add SPF, DKIM, DMARC records for your domain
- Instructions in Resend dashboard under "Domains"

## Limitations

- Free tier: 100 emails/day
- Paid plans: $20-$100+/month depending on volume
- Resend handles transactional emails (not bulk/marketing)

## Next Steps

1. Copy `.env.example` to `.env.local`
2. Add your `RESEND_API_KEY`
3. Restart your development server
4. Send a test email to verify it works!

## References

- [Resend Documentation](https://resend.com/docs)
- [Resend Dashboard](https://app.resend.com)
- [Email API Reference](https://resend.com/docs/api-reference/emails/send)

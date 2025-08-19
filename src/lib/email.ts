import nodemailer from 'nodemailer';
import QRCode from 'qrcode';

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SITE_URL } = process.env as Record<string, string | undefined>;

function hasSmtpEnv() {
  return Boolean(SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASS && SMTP_FROM);
}

export async function getTransport() {
  if (!hasSmtpEnv()) return null;
  const port = Number(SMTP_PORT) || 587;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

export async function sendTicketEmail(params: {
  to: string;
  event: { title: string; date?: string; time?: string; venue?: string };
  booking: { code: string; tier: string; quantity: number; total: number };
}) {
  const { to, event, booking } = params;

  // Build ticket URL when SITE_URL is configured, fallback to code payload
  const ticketUrl = SITE_URL ? `${SITE_URL.replace(/\/$/, '')}/bookings/${encodeURIComponent(booking.code)}` : '';
  const qrPayload = ticketUrl || `EVENT:${event.title}|CODE:${booking.code}`;
  const qrPng = await QRCode.toBuffer(qrPayload, { type: 'png', width: 512, errorCorrectionLevel: 'M' });

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;padding:16px;">
    <h2 style="color:#065f46;margin:0 0 8px;">Your E‑Ticket</h2>
    <p style="margin:4px 0 12px;color:#111827">Thank you for your booking. Below are your ticket details. Your scannable QR code is attached.</p>
    <div style="border:1px solid #d1fae5;border-radius:12px;padding:12px;">
      <h3 style="margin:0;color:#047857">${event.title}</h3>
      <p style="margin:6px 0;color:#065f46;">${event.date || ''} ${event.time ? '• ' + event.time : ''} ${event.venue ? '• ' + event.venue : ''}</p>
      <table style="width:100%;font-size:14px;color:#111827">
        <tr><td style="padding:4px 0;width:140px;color:#065f46">Ticket code</td><td><strong>${booking.code}</strong></td></tr>
        <tr><td style="padding:4px 0;color:#065f46">Tier</td><td>${booking.tier}</td></tr>
        <tr><td style="padding:4px 0;color:#065f46">Quantity</td><td>${booking.quantity}</td></tr>
        <tr><td style="padding:4px 0;color:#065f46">Total</td><td>${booking.total.toFixed(2)}</td></tr>
      </table>
    </div>
    ${ticketUrl ? `<p style="margin:12px 0 0;"><a href="${ticketUrl}" style="display:inline-block;background:#059669;color:#ffffff;padding:10px 14px;border-radius:8px;text-decoration:none;font-weight:600">View your ticket</a></p>` : ''}
    <p style="margin:12px 0 0;color:#6b7280">Present the ticket code or QR code at entry for verification.</p>
  </div>`;

  const transport = await getTransport();
  if (!transport) {
    console.warn('[email] SMTP env not configured. Skipping send.', { to, event, booking, qrBytes: qrPng.length });
    return { skipped: true };
  }

  const info = await transport.sendMail({
    from: SMTP_FROM,
    to,
    subject: `Your Ticket: ${event.title}`,
    html,
    attachments: [
      { filename: `ticket-${booking.code}.png`, content: qrPng, contentType: 'image/png' },
    ],
  });
  return { messageId: info.messageId };
}

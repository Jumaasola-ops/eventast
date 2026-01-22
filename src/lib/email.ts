import nodemailer from 'nodemailer';
import sgMail from '@sendgrid/mail';
import QRCode from 'qrcode';
import { PDFDocument, rgb } from 'pdf-lib';

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SITE_URL, SENDGRID_API_KEY } = process.env as Record<string, string | undefined>;

// Configure SendGrid if API key is available
if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
}

function hasSendGridEnv() {
  return Boolean(SENDGRID_API_KEY);
}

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

/**
 * Generate PDF ticket with all booking details
 */
async function generateTicketPdf(params: {
  eventName: string;
  eventDate?: string;
  eventTime?: string;
  location?: string;
  ticketType: string;
  price: number | string;
  ticketId: string;
  customerName: string;
  bookingNumber: string;
  transactionId: string;
  eventYear: string;
}) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([900, 450]);

  // Color palette
  const emeraldGreen = rgb(0.06, 0.72, 0.51);
  const darkSlate = rgb(0.06, 0.08, 0.16);
  const lightGray = rgb(0.98, 0.98, 0.98);
  const mediumGray = rgb(0.42, 0.44, 0.5);
  const white = rgb(1, 1, 1);

  // Main background
  page.drawRectangle({ x: 0, y: 0, width: 900, height: 450, color: white });

  // Top stripe
  page.drawRectangle({ x: 0, y: 410, width: 900, height: 40, color: emeraldGreen });

  // Left section
  page.drawRectangle({ x: 0, y: 0, width: 320, height: 410, color: darkSlate });

  // EventAST branding
  page.drawText('EventAST', { x: 25, y: 368, size: 28, color: emeraldGreen });
  page.drawText('Premium Tickets', { x: 25, y: 353, size: 10, color: mediumGray });
  page.drawRectangle({ x: 25, y: 347, width: 270, height: 2, color: emeraldGreen });

  // Event details
  page.drawText(params.eventName, { x: 25, y: 305, size: 22, color: white });
  page.drawRectangle({ x: 25, y: 282, width: 50, height: 18, color: emeraldGreen });
  page.drawText(params.eventYear, { x: 35, y: 285, size: 10, color: white });

  let yPos = 255;
  page.drawText('DATE', { x: 25, y: yPos, size: 8, color: mediumGray });
  page.drawText(params.eventDate || '', { x: 25, y: yPos - 18, size: 12, color: white });

  yPos -= 45;
  page.drawText('TIME', { x: 25, y: yPos, size: 8, color: mediumGray });
  page.drawText(params.eventTime || '', { x: 25, y: yPos - 18, size: 12, color: white });

  yPos -= 45;
  page.drawText('VENUE', { x: 25, y: yPos, size: 8, color: mediumGray });
  page.drawText(params.location || '', { x: 25, y: yPos - 18, size: 11, color: white });

  // Middle section
  const midX = 345;
  page.drawText('TICKET INFORMATION', { x: midX, y: 385, size: 11, color: darkSlate });
  page.drawRectangle({ x: midX, y: 380, width: 220, height: 1.5, color: emeraldGreen });

  page.drawRectangle({ x: midX, y: 320, width: 220, height: 50, color: lightGray, borderColor: emeraldGreen, borderWidth: 2 });
  page.drawText('ATTENDEE', { x: midX + 12, y: 360, size: 7, color: mediumGray });
  page.drawText(params.customerName, { x: midX + 12, y: 335, size: 14, color: darkSlate });

  yPos = 305;
  page.drawText('TYPE', { x: midX, y: yPos, size: 7, color: mediumGray });
  page.drawText(params.ticketType, { x: midX, y: yPos - 18, size: 13, color: emeraldGreen });

  page.drawText('PRICE', { x: midX + 110, y: yPos, size: 7, color: mediumGray });
  page.drawText(String(params.price), { x: midX + 110, y: yPos - 18, size: 13, color: darkSlate });

  yPos = 265;
  page.drawRectangle({ x: midX, y: yPos - 35, width: 220, height: 40, color: lightGray });
  page.drawText('BOOKING NUMBER', { x: midX + 12, y: yPos - 5, size: 7, color: mediumGray });
  page.drawText(params.bookingNumber, { x: midX + 12, y: yPos - 25, size: 11, color: darkSlate });

  yPos -= 50;
  page.drawRectangle({ x: midX, y: yPos - 35, width: 220, height: 40, color: lightGray });
  page.drawText('TRANSACTION ID', { x: midX + 12, y: yPos - 5, size: 7, color: mediumGray });
  page.drawText(params.transactionId, { x: midX + 12, y: yPos - 25, size: 11, color: emeraldGreen });

  yPos -= 50;
  page.drawRectangle({ x: midX, y: yPos - 40, width: 220, height: 45, color: emeraldGreen });
  page.drawText('TICKET ID', { x: midX + 12, y: yPos - 8, size: 7, color: white });
  page.drawText(params.ticketId, { x: midX + 12, y: yPos - 32, size: 13, color: white });

  // Right section - QR Code
  const qrX = 600;
  page.drawText('SCAN FOR VERIFICATION', { x: qrX, y: 385, size: 9, color: darkSlate });
  page.drawRectangle({ x: qrX, y: 380, width: 270, height: 1.5, color: emeraldGreen });

  const qrData = `TXN:${params.transactionId};BK:${params.bookingNumber};TID:${params.ticketId};ATTENDEE:${params.customerName};EVENT:${params.eventName}`;
  const qrImageDataUrl = await QRCode.toDataURL(qrData, {
    errorCorrectionLevel: 'H' as const,
    type: 'image/png',
    margin: 1,
    width: 240,
  });
  const qrImageBytes = Buffer.from(qrImageDataUrl.split(',')[1], 'base64');
  const qrImage = await pdf.embedPng(qrImageBytes);

  page.drawRectangle({ x: qrX + 85, y: 180, width: 130, height: 130, color: white, borderColor: emeraldGreen, borderWidth: 2 });
  page.drawImage(qrImage, { x: qrX + 88, y: 183, width: 124, height: 124 });

  page.drawRectangle({ x: qrX + 95, y: 140, width: 110, height: 35, color: rgb(0.05, 0.8, 0.6) });
  page.drawText('VALID', { x: qrX + 120, y: 160, size: 14, color: white });
  page.drawText('Entry Authorized', { x: qrX + 105, y: 143, size: 7, color: white });

  // Bottom
  page.drawText('Check in 15 minutes before event start time. Bring valid ID for verification.', { x: 30, y: 20, size: 8, color: mediumGray });
  page.drawText('Non-transferable | No refunds after 24hrs | Digital ticket valid', { x: 550, y: 20, size: 7, color: mediumGray });

  return await pdf.save();
}

export async function sendTicketEmail(params: {
  to: string;
  event: { title: string; date?: string; time?: string; venue?: string };
  booking: { code: string; tier: string; quantity: number; total: number };
  customerName?: string;
  transactionId?: string;
}) {
  const { to, event, booking } = params;

  try {
    // Generate PDF ticket
    const pdfBytes = await generateTicketPdf({
      eventName: event.title,
      eventDate: event.date,
      eventTime: event.time,
      location: event.venue,
      ticketType: booking.tier,
      price: booking.total,
      ticketId: booking.code,
      customerName: params.customerName || to,
      bookingNumber: `BK${booking.code.slice(-8)}`,
      transactionId: params.transactionId || `TXN${Date.now()}`,
      eventYear: new Date().getFullYear().toString(),
    });

    // Build ticket URL
    const ticketUrl = SITE_URL ? `${SITE_URL.replace(/\/$/, '')}/bookings/${encodeURIComponent(booking.code)}` : '';

    const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;padding:16px;">
      <h2 style="color:#065f46;margin:0 0 8px;">Your E‑Ticket - ${event.title}</h2>
      <p style="margin:4px 0 12px;color:#111827">Thank you for your booking! Your PDF ticket is attached below. Please download and keep it safe.</p>
      <div style="border:2px solid #10b981;border-radius:12px;padding:16px;background:#f0fdf4;">
        <h3 style="margin:0 0 8px;color:#059669">Booking Details</h3>
        <table style="width:100%;font-size:14px;color:#111827">
          <tr><td style="padding:6px 0;width:140px;color:#065f46;font-weight:600">Ticket Code</td><td><strong>${booking.code}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#065f46;font-weight:600">Tier</td><td>${booking.tier}</td></tr>
          <tr><td style="padding:6px 0;color:#065f46;font-weight:600">Quantity</td><td>${booking.quantity}</td></tr>
          <tr><td style="padding:6px 0;color:#065f46;font-weight:600">Total</td><td>KES ${Number(booking.total).toFixed(2)}</td></tr>
        </table>
      </div>
      ${ticketUrl ? `<p style="margin:12px 0 0;text-align:center;"><a href="${ticketUrl}" style="display:inline-block;background:#10b981;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">View Online Ticket</a></p>` : ''}
      <hr style="border:none;border-top:1px solid #d1d5db;margin:16px 0;">
      <p style="margin:12px 0 0;color:#6b7280;font-size:12px;"><strong>Important:</strong> Present your ticket (PDF or QR code) at entry. Check in 15 minutes before the event starts.</p>
      <p style="margin:8px 0 0;color:#9ca3af;font-size:11px;">This is an automated message. Please do not reply to this email.</p>
    </div>`;

    const pdfAttachment = {
      filename: `EventAST-Ticket-${booking.code}.pdf`,
      content: Buffer.from(pdfBytes),
      contentType: 'application/pdf',
    };

    // Try SendGrid first (better deliverability)
    if (hasSendGridEnv()) {
      try {
        await sgMail.send({
          to,
          from: SMTP_FROM || 'noreply@eventast.com',
          subject: `Your Ticket: ${event.title} - ${booking.code}`,
          html,
          attachments: [
            {
              content: Buffer.from(pdfBytes).toString('base64'),
              filename: pdfAttachment.filename,
              type: 'application/pdf',
              disposition: 'attachment',
            },
          ],
        });

        console.log('[email] SendGrid - Ticket sent successfully', { to, bookingCode: booking.code });
        return { messageId: `sendgrid-${Date.now()}` };
      } catch (sendgridError) {
        console.error('[email] SendGrid failed, falling back to SMTP:', sendgridError);
        // Fall through to SMTP fallback
      }
    }

    // Fallback to SMTP (Gmail, Yahoo, Outlook, etc.)
    const transport = await getTransport();
    if (!transport) {
      console.warn('[email] No email provider configured. Skipping send.', { to, event, booking });
      return { skipped: true };
    }

    const info = await transport.sendMail({
      from: SMTP_FROM,
      to,
      subject: `Your Ticket: ${event.title} - ${booking.code}`,
      html,
      attachments: [pdfAttachment],
    });

    console.log('[email] Ticket sent successfully', { messageId: info.messageId, to, bookingCode: booking.code });
    return { messageId: info.messageId };
  } catch (error) {
    console.error('[email] Error sending ticket email:', error);
    return { error: String(error) };
  }
}

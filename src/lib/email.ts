import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import QRCode from 'qrcode';
import { PDFDocument, rgb } from 'pdf-lib';
import { getTicketEmailTemplate, getEmailConfig, getPaymentConfirmationTemplate, getEventReminderTemplate, getCancellationTemplate, getSupportResponseTemplate } from './emailTemplates';

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SITE_URL, RESEND_API_KEY } = process.env as Record<string, string | undefined>;

// Initialize Resend if API key is available
let resendClient: Resend | null = null;
if (RESEND_API_KEY) {
  resendClient = new Resend(RESEND_API_KEY);
}

function hasResendEnv() {
  return Boolean(RESEND_API_KEY);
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
  const config = getEmailConfig();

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
    let ticketUrl = '';
    if (SITE_URL) {
      ticketUrl = `${SITE_URL.replace(/\/$/, '')}/bookings/${encodeURIComponent(booking.code)}`;
    } else {
      console.warn('[email] SITE_URL not configured. Ticket URL will be empty. Users won\'t be able to click to view their booking.');
    }

    // Use the new email template
    const html = getTicketEmailTemplate({
      config,
      eventTitle: event.title,
      eventDate: event.date,
      eventTime: event.time,
      eventVenue: event.venue,
      ticketCode: booking.code,
      tier: booking.tier,
      quantity: booking.quantity,
      totalPrice: booking.total,
      customerName: params.customerName || to,
      ticketUrl,
      qrCodeUrl: undefined, // QR will be in PDF attachment
    });

    const pdfAttachment = {
      filename: `EventAST-Ticket-${booking.code}.pdf`,
      content: Buffer.from(pdfBytes),
      contentType: 'application/pdf',
    };

    // Try Resend first (supports all email domains)
    if (hasResendEnv() && resendClient) {
      try {
        const response = await resendClient.emails.send({
          from: `${config.fromName} <${config.fromEmail}>`,
          to: to,
          subject: `Your Ticket: ${event.title} - ${booking.code}`,
          html,
          attachments: [
            {
              filename: pdfAttachment.filename,
              content: Buffer.from(pdfBytes),
            },
          ],
        });

        if (response.error) {
          throw response.error;
        }

        console.log('[email] Resend - Ticket sent successfully', { to, bookingCode: booking.code, resendId: response.data?.id });
        return { messageId: response.data?.id || `resend-${Date.now()}` };
      } catch (resendError) {
        console.error('[email] Resend failed, falling back to SMTP:', resendError);
        // Fall through to SMTP fallback
      }
    }

    // Fallback to SMTP (Gmail, Yahoo, Outlook, etc.)
    const transport = await getTransport();
    if (!transport) {
      const errorMsg = '[email] No email provider configured. Please set up either SMTP credentials or SendGrid API key to send tickets.';
      console.error(errorMsg, { to, event: event.title, booking: booking.code });
      throw new Error(errorMsg);
    }

    const info = await transport.sendMail({
      from: `${config.fromName} <${config.fromEmail}>`,
      to,
      subject: `Your Ticket: ${event.title} - ${booking.code}`,
      html,
      attachments: [pdfAttachment],
    });

    console.log('[email] Ticket sent successfully', { messageId: info.messageId, to, bookingCode: booking.code });
    return { messageId: info.messageId };
  } catch (error) {
    console.error('[email] Error sending ticket email:', error);
    throw error;
  }
}

/**
 * Send payment confirmation email
 */
export async function sendPaymentConfirmationEmail(params: {
  to: string;
  eventTitle: string;
  amount: number;
  paymentMethod: string;
  reference: string;
  customerName: string;
  date: string;
}) {
  const config = getEmailConfig();
  const html = getPaymentConfirmationTemplate({ config, ...params });

  try {
    if (hasResendEnv() && resendClient) {
      try {
        const response = await resendClient.emails.send({
          from: `${config.fromName} <${config.fromEmail}>`,
          to: params.to,
          subject: `Payment Confirmed - ${params.eventTitle}`,
          html,
        });
        if (response.error) {
          throw response.error;
        }
        console.log('[email] Resend - Payment confirmation sent', { to: params.to, resendId: response.data?.id });
        return { messageId: response.data?.id || `resend-${Date.now()}` };
      } catch (error) {
        console.error('[email] Resend failed, falling back to SMTP:', error);
      }
    }

    const transport = await getTransport();
    if (!transport) {
      console.warn('[email] No email provider configured. Skipping send.');
      return { skipped: true };
    }

    const info = await transport.sendMail({
      from: `${config.fromName} <${SMTP_FROM}>`,
      to: params.to,
      subject: `Payment Confirmed - ${params.eventTitle}`,
      html,
    });

    console.log('[email] Payment confirmation sent successfully', { messageId: info.messageId });
    return { messageId: info.messageId };
  } catch (error) {
    console.error('[email] Error sending payment confirmation:', error);
    return { error: String(error) };
  }
}

/**
 * Send event reminder email
 */
export async function sendEventReminderEmail(params: {
  to: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventVenue: string;
  ticketCode: string;
  customerName: string;
  ticketUrl?: string;
  hoursUntilEvent: number;
}) {
  const config = getEmailConfig();
  const html = getEventReminderTemplate({ config, ...params });

  try {
    if (hasResendEnv() && resendClient) {
      try {
        const response = await resendClient.emails.send({
          from: `${config.fromName} <${config.fromEmail}>`,
          to: params.to,
          subject: `Reminder: ${params.eventTitle} is coming up!`,
          html,
        });
        if (response.error) {
          throw response.error;
        }
        console.log('[email] Resend - Event reminder sent', { to: params.to, resendId: response.data?.id });
        return { messageId: response.data?.id || `resend-${Date.now()}` };
      } catch (error) {
        console.error('[email] Resend failed, falling back to SMTP:', error);
      }
    }

    const transport = await getTransport();
    if (!transport) {
      return { skipped: true };
    }

    const info = await transport.sendMail({
      from: `${config.fromName} <${SMTP_FROM}>`,
      to: params.to,
      subject: `Reminder: ${params.eventTitle} is coming up!`,
      html,
    });

    console.log('[email] Event reminder sent successfully', { messageId: info.messageId });
    return { messageId: info.messageId };
  } catch (error) {
    console.error('[email] Error sending event reminder:', error);
    return { error: String(error) };
  }
}

/**
 * Send booking cancellation email
 */
export async function sendCancellationEmail(params: {
  to: string;
  eventTitle: string;
  ticketCode: string;
  refundAmount: number;
  customerName: string;
  reason?: string;
}) {
  const config = getEmailConfig();
  const html = getCancellationTemplate({ config, ...params });

  try {
    if (hasResendEnv() && resendClient) {
      try {
        const response = await resendClient.emails.send({
          from: `${config.fromName} <${config.fromEmail}>`,
          to: params.to,
          subject: `Booking Cancelled - ${params.eventTitle}`,
          html,
        });
        if (response.error) {
          throw response.error;
        }
        console.log('[email] Resend - Cancellation email sent', { to: params.to, resendId: response.data?.id });
        return { messageId: response.data?.id || `resend-${Date.now()}` };
      } catch (error) {
        console.error('[email] Resend failed, falling back to SMTP:', error);
      }
    }

    const transport = await getTransport();
    if (!transport) {
      return { skipped: true };
    }

    const info = await transport.sendMail({
      from: `${config.fromName} <${SMTP_FROM}>`,
      to: params.to,
      subject: `Booking Cancelled - ${params.eventTitle}`,
      html,
    });

    console.log('[email] Cancellation email sent successfully', { messageId: info.messageId });
    return { messageId: info.messageId };
  } catch (error) {
    console.error('[email] Error sending cancellation email:', error);
    return { error: String(error) };
  }
}

/**
 * Send support response email
 */
export async function sendSupportResponseEmail(params: {
  to: string;
  subject: string;
  message: string;
  customerName: string;
  ticketId: string;
}) {
  const config = getEmailConfig();
  const html = getSupportResponseTemplate({ config, ...params });

  try {
    if (hasResendEnv() && resendClient) {
      try {
        const response = await resendClient.emails.send({
          from: `${config.fromName} <${config.fromEmail}>`,
          to: params.to,
          subject: `Re: ${params.subject} - Support Response`,
          html,
        });
        if (response.error) {
          throw response.error;
        }
        console.log('[email] Resend - Support response sent', { to: params.to, resendId: response.data?.id });
        return { messageId: response.data?.id || `resend-${Date.now()}` };
      } catch (error) {
        console.error('[email] Resend failed, falling back to SMTP:', error);
      }
    }

    const transport = await getTransport();
    if (!transport) {
      return { skipped: true };
    }

    const info = await transport.sendMail({
      from: `${config.fromName} <${SMTP_FROM}>`,
      to: params.to,
      subject: `Re: ${params.subject} - Support Response`,
      html,
    });

    console.log('[email] Support response sent successfully', { messageId: info.messageId });
    return { messageId: info.messageId };
  } catch (error) {
    console.error('[email] Error sending support response:', error);
    return { error: String(error) };
  }
}

/**
 * Email Template Configuration
 * 
 * Customizable email templates for different event scenarios
 * Includes HTML, plain text, and styling options
 */

import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import { PDFDocument, rgb } from 'pdf-lib';

export interface EmailConfig {
  brandName: string;
  brandColor: string;
  brandLogoUrl?: string;
  supportEmail: string;
  fromEmail: string;
  fromName: string;
}

export const defaultEmailConfig: EmailConfig = {
  brandName: 'EventAST',
  brandColor: '#10b981',
  supportEmail: 'support@eventast.com',
  fromEmail: 'noreply@eventast.com',
  fromName: 'EventAST Tickets',
};

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SITE_URL, RESEND_API_KEY } = process.env as Record<string, string | undefined>;

// Initialize Resend client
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
 * Get email configuration from environment or use defaults
 */
export function getEmailConfig(): EmailConfig {
  return {
    brandName: process.env.EMAIL_BRAND_NAME || defaultEmailConfig.brandName,
    brandColor: process.env.EMAIL_BRAND_COLOR || defaultEmailConfig.brandColor,
    brandLogoUrl: process.env.EMAIL_BRAND_LOGO_URL,
    supportEmail: process.env.EMAIL_SUPPORT || defaultEmailConfig.supportEmail,
    fromEmail: process.env.EMAIL_FROM || defaultEmailConfig.fromEmail,
    fromName: process.env.EMAIL_FROM_NAME || defaultEmailConfig.fromName,
  };
}

/**
 * Email Template: Ticket Confirmation
 */
export function getTicketEmailTemplate(params: {
  config: EmailConfig;
  eventTitle: string;
  eventDate?: string;
  eventTime?: string;
  eventVenue?: string;
  ticketCode: string;
  tier: string;
  quantity: number;
  totalPrice: number;
  customerName: string;
  ticketUrl?: string;
  qrCodeUrl?: string;
}): string {
  const {
    config,
    eventTitle,
    eventDate,
    eventTime,
    eventVenue,
    ticketCode,
    tier,
    quantity,
    totalPrice,
    customerName,
    ticketUrl,
    qrCodeUrl,
  } = params;

  const { brandColor } = config;
  const darkColor = '#065f46';
  const lightBg = '#f0fdf4';
  const borderColor = '#d1d5db';
  const textDark = '#111827';
  const textMuted = '#6b7280';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Your ${eventTitle} Ticket</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
        .header { background: linear-gradient(135deg, ${brandColor} 0%, ${darkColor} 100%); color: white; padding: 32px 24px; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 700; }
        .header p { margin: 8px 0 0; font-size: 14px; opacity: 0.9; }
        .content { padding: 32px 24px; }
        .section { margin-bottom: 24px; }
        .section-title { font-size: 14px; font-weight: 600; color: ${darkColor}; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
        .card { border: 2px solid ${brandColor}; border-radius: 12px; padding: 20px; background: ${lightBg}; }
        .card table { width: 100%; border-collapse: collapse; font-size: 14px; color: ${textDark}; }
        .card table td { padding: 8px 0; }
        .card table td:first-child { font-weight: 600; color: ${darkColor}; width: 120px; }
        .card table td strong { color: ${brandColor}; font-weight: 700; }
        .event-details { background: ${lightBg}; border-left: 4px solid ${brandColor}; padding: 16px; border-radius: 4px; margin-bottom: 16px; }
        .event-details p { margin: 4px 0; font-size: 14px; }
        .event-details .label { color: ${darkColor}; font-weight: 600; font-size: 12px; text-transform: uppercase; }
        .event-details .value { color: ${textDark}; font-weight: 500; }
        .qr-section { text-align: center; margin: 24px 0; }
        .qr-section img { max-width: 200px; border: 2px solid ${brandColor}; padding: 12px; background: white; border-radius: 8px; }
        .cta-button { display: inline-block; background: ${brandColor}; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; margin: 12px 0; }
        .cta-button:hover { opacity: 0.9; }
        .footer { background: #f9fafb; padding: 24px; border-top: 1px solid ${borderColor}; font-size: 12px; color: ${textMuted}; }
        .footer p { margin: 8px 0; }
        .footer a { color: ${brandColor}; text-decoration: none; }
        .important-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 16px 0; font-size: 13px; line-height: 1.6; color: #991b1b; }
        .important-box strong { display: block; margin-bottom: 8px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✓ Your Ticket is Ready!</h1>
          <p>${eventTitle}</p>
        </div>

        <div class="content">
          <p style="margin: 0 0 24px; font-size: 15px; color: ${textDark}; line-height: 1.6;">
            Hi ${customerName},<br><br>
            Thank you for booking with ${config.brandName}! Your ticket is confirmed and ready to use. 
            Keep this email safe – you'll need your ticket code or QR code to enter the event.
          </p>

          <div class="section">
            <div class="section-title">► Event Details</div>
            <div class="event-details">
              ${eventDate ? `<p><span class="label">Date</span><span class="value">${eventDate}${eventTime ? ` at ${eventTime}` : ''}</span></p>` : ''}
              ${eventVenue ? `<p><span class="label">Venue</span><span class="value">${eventVenue}</span></p>` : ''}
            </div>
          </div>

          <div class="section">
            <div class="section-title">► Ticket Information</div>
            <div class="card">
              <table>
                <tr>
                  <td>Ticket Code</td>
                  <td><strong>${ticketCode}</strong></td>
                </tr>
                <tr>
                  <td>Tier</td>
                  <td>${tier}</td>
                </tr>
                <tr>
                  <td>Quantity</td>
                  <td>${quantity} ticket(s)</td>
                </tr>
                <tr style="border-top: 1px solid ${brandColor}; padding-top: 8px;">
                  <td style="font-size: 15px; font-weight: 700;">Total Amount</td>
                  <td style="font-size: 15px; font-weight: 700;">KES ${Number(totalPrice).toLocaleString()}.00</td>
                </tr>
              </table>
            </div>
          </div>

          ${qrCodeUrl ? `
            <div class="qr-section">
              <p style="margin: 0 0 12px; font-size: 12px; color: ${textMuted}; text-transform: uppercase; font-weight: 600;">■ SCAN AT ENTRY</p>
              <img src="${qrCodeUrl}" alt="QR Code" />
              <p style="margin: 12px 0 0; font-size: 12px; color: ${textMuted};">Show this QR code when entering the event</p>
            </div>
          ` : ''}

          ${ticketUrl ? `
            <div style="text-align: center; margin: 24px 0;">
              <a href="${ticketUrl}" class="cta-button">View Your Full Ticket →</a>
            </div>
          ` : ''}

          <div class="important-box">
            <strong>► IMPORTANT REMINDERS:</strong>
            • Arrive 15 minutes before the event starts<br>
            • Bring a valid ID for verification<br>
            • This ticket is non-transferable<br>
            • Present your ticket code or QR code at entry
          </div>

          <p style="margin: 16px 0; font-size: 13px; color: ${textMuted}; line-height: 1.6;">
            <strong>✉ Need Help?</strong><br>
            If you have any questions about your booking, reply to this email or contact our support team at 
            <a href="mailto:${config.supportEmail}" style="color: ${brandColor}; text-decoration: none;">${config.supportEmail}</a>
          </p>
        </div>

        <div class="footer">
          <p style="margin: 0;">© ${new Date().getFullYear()} ${config.brandName}. All rights reserved.</p>
          <p style="margin: 8px 0 0; font-size: 11px;">
            This is an automated email. Please do not reply directly – use the support link above.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Email Template: Payment Confirmation
 */
export function getPaymentConfirmationTemplate(params: {
  config: EmailConfig;
  eventTitle: string;
  amount: number;
  paymentMethod: string;
  reference: string;
  customerName: string;
  date: string;
}): string {
  const { config, eventTitle, amount, paymentMethod, reference, customerName, date } = params;
  const { brandColor } = config;
  const darkColor = '#065f46';
  const lightBg = '#f0fdf4';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Payment Confirmation</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
        .header { background: linear-gradient(135deg, ${brandColor} 0%, ${darkColor} 100%); color: white; padding: 32px 24px; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 700; }
        .content { padding: 32px 24px; }
        .success-badge { background: ${lightBg}; color: ${darkColor}; padding: 12px 24px; border-radius: 8px; display: inline-block; font-weight: 600; margin: 16px 0; }
        .details-table { width: 100%; border-collapse: collapse; margin: 16px 0; }
        .details-table td { padding: 12px 0; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
        .details-table td:first-child { font-weight: 600; width: 140px; color: ${darkColor}; }
        .footer { background: #f9fafb; padding: 24px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 12px; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✓ PAYMENT CONFIRMED</h1>
        </div>
        <div class="content">
          <p>Hi ${customerName},</p>
          <p>Your payment for <strong>${eventTitle}</strong> has been processed successfully. Your ticket is now active and ready to use.</p>
          
          <div class="success-badge">✓ PAYMENT SUCCESSFUL</div>

          <table class="details-table">
            <tr><td>Event</td><td>${eventTitle}</td></tr>
            <tr><td>Amount</td><td>KES ${Number(amount).toLocaleString()}.00</td></tr>
            <tr><td>Payment Method</td><td>${paymentMethod}</td></tr>
            <tr><td>Reference</td><td><strong>${reference}</strong></td></tr>
            <tr><td>Date</td><td>${date}</td></tr>
          </table>

          <p style="color: #6b7280; font-size: 13px;">
            A separate email with your ticket details has been sent. Check your inbox for your ${config.brandName} ticket.
          </p>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} ${config.brandName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Email Template: Event Reminder
 */
export function getEventReminderTemplate(params: {
  config: EmailConfig;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventVenue: string;
  ticketCode: string;
  customerName: string;
  ticketUrl?: string;
  hoursUntilEvent: number;
}): string {
  const { config, eventTitle, eventDate, eventTime, eventVenue, ticketCode, customerName, ticketUrl, hoursUntilEvent } = params;
  const { brandColor } = config;

  const reminderText = hoursUntilEvent <= 24 
    ? '► GET READY! The Event Starts Soon!'
    : '► Your Event is Coming Up Soon!';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Event Reminder</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
        .header { background: ${brandColor}; color: white; padding: 24px; text-align: center; }
        .header h1 { margin: 0; font-size: 20px; }
        .content { padding: 24px; }
        .event-card { border: 2px solid ${brandColor}; border-radius: 8px; padding: 16px; margin: 16px 0; }
        .cta-button { display: inline-block; background: ${brandColor}; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; }
        .footer { background: #f3f4f6; padding: 16px; text-align: center; font-size: 12px; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${reminderText}</h1>
        </div>
        <div class="content">
          <p>Hi ${customerName},</p>
          <p>We wanted to remind you about your upcoming event:</p>
          
          <div class="event-card">
            <h2 style="margin: 0 0 12px; color: #1f2937;">${eventTitle}</h2>
            <p style="margin: 4px 0;"><strong>► Date:</strong> ${eventDate}</p>
            <p style="margin: 4px 0;"><strong>► Time:</strong> ${eventTime}</p>
            <p style="margin: 4px 0;"><strong>► Venue:</strong> ${eventVenue}</p>
            <p style="margin: 12px 0 0; font-size: 13px; color: #6b7280;"><strong>Ticket Code:</strong> ${ticketCode}</p>
          </div>

          <p style="font-size: 13px; color: #374151; line-height: 1.6;">
            <strong>► DON'T FORGET:</strong><br>
            ✓ Arrive 15 minutes early<br>
            ✓ Bring your ticket (digital or printed)<br>
            ✓ Have a valid ID ready
          </p>

          ${ticketUrl ? `<p style="text-align: center; margin: 20px 0;"><a href="${ticketUrl}" class="cta-button">View Your Ticket</a></p>` : ''}
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} ${config.brandName} | We're excited to see you there!</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Email Template: Booking Cancellation
 */
export function getCancellationTemplate(params: {
  config: EmailConfig;
  eventTitle: string;
  ticketCode: string;
  refundAmount: number;
  customerName: string;
  reason?: string;
}): string {
  const { config, eventTitle, ticketCode, refundAmount, customerName, reason } = params;

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Booking Cancelled</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
        .header { background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); color: white; padding: 24px; text-align: center; }
        .header h1 { margin: 0; font-size: 20px; }
        .content { padding: 24px; }
        .info-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; border-radius: 4px; margin: 16px 0; }
        .footer { background: #f3f4f6; padding: 16px; text-align: center; font-size: 12px; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Booking Cancelled</h1>
        </div>
        <div class="content">
          <p>Hi ${customerName},</p>
          <p>We've processed the cancellation of your booking for <strong>${eventTitle}</strong>.</p>
          
          <div class="info-box">
            <p style="margin: 0; font-weight: 600;"><strong>Ticket Code:</strong> ${ticketCode}</p>
            <p style="margin: 8px 0 0;"><strong>Refund Amount:</strong> KES ${Number(refundAmount).toLocaleString()}.00</p>
            ${reason ? `<p style="margin: 8px 0 0;"><strong>Reason:</strong> ${reason}</p>` : ''}
          </div>

          <p style="font-size: 13px; color: #6b7280; line-height: 1.6;">
            The refund will be processed back to your original payment method within 5-7 business days. 
            If you have any questions, please contact our support team.
          </p>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} ${config.brandName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Email Template: Support Response
 */
export function getSupportResponseTemplate(params: {
  config: EmailConfig;
  subject: string;
  message: string;
  customerName: string;
  ticketId: string;
}): string {
  const { config, subject, message, customerName, ticketId } = params;
  const { brandColor } = config;

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Support Response</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
        .header { background: ${brandColor}; color: white; padding: 24px; text-align: center; }
        .header h1 { margin: 0; font-size: 20px; }
        .content { padding: 24px; }
        .message-box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; margin: 16px 0; line-height: 1.6; }
        .footer { background: #f3f4f6; padding: 16px; text-align: center; font-size: 12px; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Support Response</h1>
        </div>
        <div class="content">
          <p>Hi ${customerName},</p>
          <p>Thank you for reaching out to ${config.brandName} support. Here's our response to your inquiry:</p>
          
          <p style="font-size: 12px; color: #6b7280; margin: 0;"><strong>Subject:</strong> ${subject}</p>
          <p style="font-size: 12px; color: #6b7280; margin: 4px 0 16px;"><strong>Ticket ID:</strong> ${ticketId}</p>
          
          <div class="message-box">${message.replace(/\n/g, '<br>')}</div>

          <p style="font-size: 13px; color: #6b7280;">
            If you need further assistance, please reply to this email and we'll be happy to help.
          </p>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} ${config.brandName} Support Team</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Email Template: Plain Text Fallback
 */
export function getPlainTextTemplate(params: {
  template: string;
  [key: string]: any;
}): string {
  const { template, ...data } = params;

  switch (template) {
    case 'ticket':
      return `
${data.eventTitle}

Hi ${data.customerName},

Your ticket is confirmed! Here are your booking details:

Ticket Code: ${data.ticketCode}
Event: ${data.eventTitle}
${data.eventDate ? `Date: ${data.eventDate}` : ''}
${data.eventTime ? `Time: ${data.eventTime}` : ''}
${data.eventVenue ? `Venue: ${data.eventVenue}` : ''}
Tier: ${data.tier}
Quantity: ${data.quantity}
Total: KES ${Number(data.totalPrice).toLocaleString()}.00

Important:
✓ Arrive 15 minutes before the event starts
✓ Bring a valid ID for verification
✓ This ticket is non-transferable
✓ Present your ticket code or QR code at entry

Thank you for booking with ${data.brandName}!
      `;

    case 'payment':
      return `
Payment Confirmation

Your payment for ${data.eventTitle} has been processed successfully.

Amount: KES ${Number(data.amount).toLocaleString()}.00
Payment Method: ${data.paymentMethod}
Reference: ${data.reference}
Date: ${data.date}

Your ticket has been sent separately. Check your inbox!
      `;

    case 'reminder':
      return `
Event Reminder - ${data.eventTitle}

Hi ${data.customerName},

Your event is coming up!

Event: ${data.eventTitle}
Date: ${data.eventDate}
Time: ${data.eventTime}
Venue: ${data.eventVenue}
Ticket Code: ${data.ticketCode}

Don't forget to arrive 15 minutes early!
      `;

    case 'cancellation':
      return `
Booking Cancelled

Your booking for ${data.eventTitle} has been cancelled.

Ticket Code: ${data.ticketCode}
Refund Amount: KES ${Number(data.refundAmount).toLocaleString()}.00
${data.reason ? `Reason: ${data.reason}` : ''}

The refund will be processed within 5-7 business days.
      `;

    default:
      return 'Email notification from ' + data.brandName;
  }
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

/**
 * Send ticket email with PDF attachment via Resend
 */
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
      console.warn('[email] SITE_URL not configured. Ticket URL will be empty.');
    }

    // Generate email HTML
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
      qrCodeUrl: undefined,
    });

    const pdfAttachment = {
      filename: `EventAST-Ticket-${booking.code}.pdf`,
      content: pdfBytes,
    };

    // Try Resend first (supports all email domains)
    if (hasResendEnv() && resendClient) {
      try {
        const response = await resendClient.emails.send({
          from: `${config.fromName} <${config.fromEmail}>`,
          to,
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
      }
    }

    // Fallback to SMTP
    const transport = await getTransport();
    if (!transport) {
      const errorMsg = '[email] No email provider configured. Please set RESEND_API_KEY or SMTP credentials.';
      console.error(errorMsg);
      throw new Error(errorMsg);
    }

    const info = await transport.sendMail({
      from: `${config.fromName} <${SMTP_FROM}>`,
      to,
      subject: `Your Ticket: ${event.title} - ${booking.code}`,
      html,
      attachments: [
        {
          filename: pdfAttachment.filename,
          content: Buffer.from(pdfBytes),
        },
      ],
    });

    console.log('[email] SMTP - Ticket sent successfully', { messageId: info?.messageId, to, bookingCode: booking.code });
    return { messageId: info?.messageId || `smtp-${Date.now()}` };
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

    console.log('[email] SMTP - Payment confirmation sent successfully', { messageId: info.messageId });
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

    console.log('[email] SMTP - Event reminder sent successfully', { messageId: info.messageId });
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

    console.log('[email] SMTP - Cancellation email sent successfully', { messageId: info.messageId });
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

    console.log('[email] SMTP - Support response sent successfully', { messageId: info.messageId });
    return { messageId: info.messageId };
  } catch (error) {
    console.error('[email] Error sending support response:', error);
    return { error: String(error) };
  }
}

// src/utils/generateTicket.js (ES module)
import fs from 'fs'
import { promises as fsPromises } from 'fs'
import path from 'path'
import QRCode from 'qrcode'
import { PDFDocument, rgb } from 'pdf-lib'

export default async function generateTicket(data) {
  // Create a new PDF from scratch - Professional Ticket Format
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([900, 450]) // Premium ticket size

  // ============ EXTRACT DATA ============
  const eventName = data.eventName || data.event_name || 'Event Name'
  const eventDate = data.eventDate || data.event_date || 'Date'
  const eventTime = data.eventTime || data.event_time || 'Time'
  const location = data.location || data.event_location || 'Location TBA'
  const ticketType = data.ticketType || data.ticket_type || 'Standard'
  const price = data.price || data.ticket_price || 'Price TBA'
  const ticketId = data.ticketId || data.ticket_id || 'N/A'
  const customerName = data.customerName || data.customer_name || 'Attendee'
  const bookingNumber = data.bookingNumber || `BK${Date.now().toString().slice(-8)}`
  const transactionId = data.transactionId || `TXN${Math.random().toString(36).substring(2, 10).toUpperCase()}`
  const eventYear = data.eventYear || new Date().getFullYear().toString()

  // ============ COLOR PALETTE (Matching Website Theme) ============
  const emeraldGreen = rgb(0.06, 0.72, 0.51) // #10b981 - Main emerald accent
  const darkSlate = rgb(0.06, 0.08, 0.16) // #0f172a - Dark foreground
  const lightGray = rgb(0.98, 0.98, 0.98) // Light background
  const mediumGray = rgb(0.42, 0.44, 0.5) // Medium text
  const white = rgb(1, 1, 1)

  // ============ MAIN BACKGROUND ============
  page.drawRectangle({
    x: 0,
    y: 0,
    width: 900,
    height: 450,
    color: white,
  })

  // ============ DECORATIVE TOP STRIPE (Emerald) ============
  page.drawRectangle({
    x: 0,
    y: 410,
    width: 900,
    height: 40,
    color: emeraldGreen,
  })

  // ============ LEFT PREMIUM SECTION ============
  page.drawRectangle({
    x: 0,
    y: 0,
    width: 320,
    height: 410,
    color: darkSlate,
  })

  // Stylized EventAST branding
  page.drawText('EventAST', {
    x: 25,
    y: 368,
    size: 28,
    color: emeraldGreen,
  })

  page.drawText('Premium Tickets', {
    x: 25,
    y: 353,
    size: 10,
    color: mediumGray,
  })

  // Separator line under branding
  page.drawRectangle({
    x: 25,
    y: 347,
    width: 270,
    height: 2,
    color: emeraldGreen,
  })

  // Event name - Prominent
  page.drawText(eventName, {
    x: 25,
    y: 305,
    size: 22,
    color: white,
  })

  // Year badge
  page.drawRectangle({
    x: 25,
    y: 282,
    width: 50,
    height: 18,
    color: emeraldGreen,
  })
  page.drawText(eventYear, {
    x: 35,
    y: 285,
    size: 10,
    color: white,
  })

  // Event details on dark background
  let yPos = 255

  page.drawText('DATE', {
    x: 25,
    y: yPos,
    size: 8,
    color: mediumGray,
  })
  page.drawText(eventDate, {
    x: 25,
    y: yPos - 18,
    size: 12,
    color: white,
  })

  yPos -= 45

  page.drawText('TIME', {
    x: 25,
    y: yPos,
    size: 8,
    color: mediumGray,
  })
  page.drawText(eventTime, {
    x: 25,
    y: yPos - 18,
    size: 12,
    color: white,
  })

  yPos -= 45

  page.drawText('VENUE', {
    x: 25,
    y: yPos,
    size: 8,
    color: mediumGray,
  })
  page.drawText(location, {
    x: 25,
    y: yPos - 18,
    size: 11,
    color: white,
  })

  // ============ MIDDLE SECTION - TICKET INFORMATION ============
  let midX = 345

  // Header
  page.drawText('TICKET INFORMATION', {
    x: midX,
    y: 385,
    size: 11,
    color: darkSlate,
  })

  page.drawRectangle({
    x: midX,
    y: 380,
    width: 220,
    height: 1.5,
    color: emeraldGreen,
  })

  // Attendee details in prominent box
  page.drawRectangle({
    x: midX,
    y: 320,
    width: 220,
    height: 50,
    color: lightGray,
    borderColor: emeraldGreen,
    borderWidth: 2,
  })

  page.drawText('ATTENDEE', {
    x: midX + 12,
    y: 360,
    size: 7,
    color: mediumGray,
  })
  page.drawText(customerName, {
    x: midX + 12,
    y: 335,
    size: 14,
    color: darkSlate,
  })

  // Ticket Type and Price row
  yPos = 305

  page.drawText('TYPE', {
    x: midX,
    y: yPos,
    size: 7,
    color: mediumGray,
  })
  page.drawText(ticketType, {
    x: midX,
    y: yPos - 18,
    size: 13,
    color: emeraldGreen,
  })

  page.drawText('PRICE', {
    x: midX + 110,
    y: yPos,
    size: 7,
    color: mediumGray,
  })
  page.drawText(price, {
    x: midX + 110,
    y: yPos - 18,
    size: 13,
    color: darkSlate,
  })

  // IDs Section
  yPos = 265

  // Booking Number
  page.drawRectangle({
    x: midX,
    y: yPos - 35,
    width: 220,
    height: 40,
    color: lightGray,
  })
  page.drawText('BOOKING NUMBER', {
    x: midX + 12,
    y: yPos - 5,
    size: 7,
    color: mediumGray,
  })
  page.drawText(bookingNumber, {
    x: midX + 12,
    y: yPos - 25,
    size: 11,
    color: darkSlate,
  })

  // Transaction ID
  yPos -= 50

  page.drawRectangle({
    x: midX,
    y: yPos - 35,
    width: 220,
    height: 40,
    color: lightGray,
  })
  page.drawText('TRANSACTION ID', {
    x: midX + 12,
    y: yPos - 5,
    size: 7,
    color: mediumGray,
  })
  page.drawText(transactionId, {
    x: midX + 12,
    y: yPos - 25,
    size: 11,
    color: emeraldGreen,
  })

  // Ticket ID - Main identifier
  yPos -= 50

  page.drawRectangle({
    x: midX,
    y: yPos - 40,
    width: 220,
    height: 45,
    color: emeraldGreen,
  })
  page.drawText('TICKET ID', {
    x: midX + 12,
    y: yPos - 8,
    size: 7,
    color: rgb(1, 1, 1),
  })
  page.drawText(ticketId, {
    x: midX + 12,
    y: yPos - 32,
    size: 13,
    color: white,
  })

  // ============ RIGHT SECTION - QR CODE & VERIFICATION ============
  const qrX = 600

  // QR Header
  page.drawText('SCAN FOR VERIFICATION', {
    x: qrX,
    y: 385,
    size: 9,
    color: darkSlate,
  })

  page.drawRectangle({
    x: qrX,
    y: 380,
    width: 270,
    height: 1.5,
    color: emeraldGreen,
  })

  // QR Code generation
  const qrData = `TXN:${transactionId};BK:${bookingNumber};TID:${ticketId};ATTENDEE:${customerName};EVENT:${eventName}`

  const qrImageDataUrl = await QRCode.toDataURL(qrData, {
    errorCorrectionLevel: 'H',
    type: 'image/png',
    quality: 0.95,
    margin: 1,
    width: 240,
  })

  const qrImageBytes = Buffer.from(qrImageDataUrl.split(',')[1], 'base64')
  const qrImage = await pdf.embedPng(qrImageBytes)

  // QR Code container
  page.drawRectangle({
    x: qrX + 85,
    y: 180,
    width: 130,
    height: 130,
    color: white,
    borderColor: emeraldGreen,
    borderWidth: 2,
  })

  // QR Code
  page.drawImage(qrImage, {
    x: qrX + 88,
    y: 183,
    width: 124,
    height: 124,
  })

  // Status badge
  page.drawRectangle({
    x: qrX + 95,
    y: 140,
    width: 110,
    height: 35,
    color: rgb(0.05, 0.8, 0.6),
  })

  page.drawText('VALID', {
    x: qrX + 120,
    y: 160,
    size: 14,
    color: white,
  })

  page.drawText('Entry Authorized', {
    x: qrX + 105,
    y: 143,
    size: 7,
    color: white,
  })

  // ============ BOTTOM INFORMATION ============
  // Check-in instructions
  page.drawText('Check in 15 minutes before event start time. Bring valid ID for verification.', {
    x: 30,
    y: 20,
    size: 8,
    color: mediumGray,
  })

  // Terms
  page.drawText('Non-transferable | No refunds after 24hrs | Digital ticket valid', {
    x: 550,
    y: 20,
    size: 7,
    color: mediumGray,
  })

  // Save output with secure path handling
  const outputDir = './generated'
  await fsPromises.mkdir(outputDir, { recursive: true })
  
  // Sanitize ticketId to prevent path traversal attacks
  // Allow only alphanumeric characters, hyphens, and underscores
  const sanitizedTicketId = String(ticketId).replace(/[^a-zA-Z0-9_-]/g, '_')
  
  // Resolve paths to absolute and validate base directory
  const baseDir = path.resolve(outputDir)
  const fileName = `ticket_${sanitizedTicketId}.pdf`
  const outputPath = path.resolve(baseDir, fileName)
  
  // Security check: ensure the resolved path is within the base directory
  // Use relative path to detect traversal attempts (works cross-platform)
  const relativePath = path.relative(baseDir, outputPath)
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    throw new Error('Invalid file path: attempted path traversal detected')
  }

  const pdfBytes = await pdf.save()
  fs.writeFileSync(outputPath, pdfBytes)

  return outputPath
}

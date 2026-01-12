import express from 'express'
const router = express.Router()
import { promises as fsPromises } from 'fs'
import path from 'path'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import QRCode from 'qrcode'
import nodemailer from 'nodemailer'

// POST /api/generate-ticket
router.post('/generate-ticket', async (req, res) => {
  try {
    const body = req.body || {}
    const {
      customer_name,
      event_name,
      event_date,
      event_time,
      ticket_type,
      ticket_price,
      event_location,
      ticket_id,
      email,
    } = body

    if (!email) return res.status(400).json({ error: 'recipient email is required' })

    const templatePath = path.join(process.cwd(), 'public', 'Ticket.pdf')
    try {
      await fsPromises.access(templatePath)
    } catch {
      return res.status(500).json({ error: 'Template public/Ticket.pdf not found' })
    }

    const existingPdfBytes = await fsPromises.readFile(templatePath)
    const pdfDoc = await PDFDocument.load(existingPdfBytes)
    const pages = pdfDoc.getPages()
    const page = pages[0]
    const { width, height } = page.getSize()

    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)

    // Build QR content
    const qrString = `TicketID:${ticket_id};Name:${customer_name};Event:${event_name};Date:${event_date};Time:${event_time}`
    const qrDataUrl = await QRCode.toDataURL(qrString, { margin: 1 })
    const qrBase64 = qrDataUrl.split(',')[1]
    const qrImage = await pdfDoc.embedPng(Buffer.from(qrBase64, 'base64'))

    const margin = 24
    const greenBarHeight = Math.min(120, height * 0.18)

    // Green bar text (left aligned)
    const leftX = margin
    page.drawText(event_name || '', {
      x: leftX,
      y: height - margin - 30,
      size: 22,
      font: fontBold,
      color: rgb(1, 1, 1),
    })
    page.drawText(event_date || '', {
      x: leftX,
      y: height - margin - 54,
      size: 12,
      font,
      color: rgb(1, 1, 1),
    })
    page.drawText(event_time || '', {
      x: leftX,
      y: height - margin - 70,
      size: 12,
      font,
      color: rgb(1, 1, 1),
    })

    // QR top-right
    const qrBoxSize = Math.min(140, greenBarHeight - 16)
    const qrBoxX = width - margin - qrBoxSize
    const qrBoxY = height - margin - qrBoxSize
    page.drawRectangle({ x: qrBoxX, y: qrBoxY, width: qrBoxSize, height: qrBoxSize, color: rgb(1, 1, 1) })
    const qrDims = qrImage.scale(Math.min(qrBoxSize / qrImage.width, qrBoxSize / qrImage.height))
    const qrX = qrBoxX + (qrBoxSize - qrDims.width) / 2
    const qrY = qrBoxY + (qrBoxSize - qrDims.height) / 2
    page.drawImage(qrImage, { x: qrX, y: qrY, width: qrDims.width, height: qrDims.height })

    // Body fields
    const bodyStartY = height - margin - greenBarHeight - 20
    page.drawText('LOCATION', { x: leftX, y: bodyStartY, size: 10, font: fontBold, color: rgb(0.4, 0.45, 0.5) })
    page.drawText(event_location || '', { x: leftX, y: bodyStartY - 18, size: 12, font, color: rgb(0.07, 0.09, 0.16) })
    page.drawText('TICKET TYPE', { x: leftX + 300, y: bodyStartY, size: 10, font: fontBold, color: rgb(0.4, 0.45, 0.5) })
    page.drawText(ticket_type || '', { x: leftX + 300, y: bodyStartY - 18, size: 12, font, color: rgb(0.07, 0.09, 0.16) })
    page.drawText('PRICE', { x: leftX, y: bodyStartY - 54, size: 10, font: fontBold, color: rgb(0.4, 0.45, 0.5) })
    page.drawText(ticket_price || '', { x: leftX, y: bodyStartY - 72, size: 12, font: fontBold, color: rgb(0.07, 0.09, 0.16) })

    // Bottom-right small unique Ticket ID
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const uniqueId = `TX-${datePart}-${Math.floor(1000 + Math.random() * 9000)}`
    page.drawText(uniqueId, { x: width - margin - 140, y: margin, size: 9, font, color: rgb(0.35, 0.4, 0.45) })

    const pdfBytes = await pdfDoc.save()

    // Send email via nodemailer
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true' || false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })

    const fromAddress = process.env.FROM_EMAIL || process.env.SMTP_USER
    if (!fromAddress) return res.status(500).json({ error: 'FROM_EMAIL or SMTP_USER env required' })

    await transporter.sendMail({
      from: fromAddress,
      to: email,
      subject: `${event_name} - Your ticket`,
      text: `Hi ${customer_name},\n\nAttached is your ticket for ${event_name}.\nTicket ID: ${ticket_id || ''}\n\nPresent the QR code at the gate.`,
      attachments: [
        {
          filename: `${ticket_id || 'ticket'}.pdf`,
          content: Buffer.from(pdfBytes),
          contentType: 'application/pdf',
        },
      ],
    })

    return res.json({ ok: true, ticket_unique_id: uniqueId })
  } catch (err) {
    console.error('generate-ticket error', err)
    return res.status(500).json({ error: err?.message || String(err) })
  }
})

export default router

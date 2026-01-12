// src/utils/generateTicket.js (ES module)
import fs from 'fs'
import { promises as fsPromises } from 'fs'
import QRCode from 'qrcode'
import { PDFDocument, rgb } from 'pdf-lib'

export default async function generateTicket(data) {
  const templatePath = './public/Ticket.pdf'
  const templateBytes = fs.readFileSync(templatePath)
  const pdf = await PDFDocument.load(templateBytes)

  const page = pdf.getPages()[0]

  // GREEN BAR CONTENT
  page.drawText(data.eventName || '', { x: 40, y: 760, size: 18, color: rgb(1, 1, 1) })
  page.drawText(data.eventDate || '', { x: 40, y: 740, size: 14, color: rgb(1, 1, 1) })
  page.drawText(data.eventTime || '', { x: 40, y: 720, size: 14, color: rgb(1, 1, 1) })

  // MIDDLE CONTENT
  page.drawText(data.event_location || data.location || '', { x: 40, y: 630, size: 14, color: rgb(0, 0, 0) })
  page.drawText(data.ticket_type || data.ticketType || '', { x: 40, y: 580, size: 14, color: rgb(0, 0, 0) })
  page.drawText(data.ticket_price || data.price || '', { x: 40, y: 530, size: 14, color: rgb(0, 0, 0) })

  // UNIQUE ID
  page.drawText('Ticket ID: ' + (data.ticket_id || data.ticketId || ''), { x: 40, y: 480, size: 12 })

  // QR CODE GENERATION
  const qrData = `TicketID:${data.ticket_id || data.ticketId || ''};Name:${data.customer_name || data.name || ''};Event:${data.event_name || data.eventName || ''};Date:${data.event_date || data.eventDate || ''};Time:${data.event_time || data.eventTime || ''}`

  const qrImageDataUrl = await QRCode.toDataURL(qrData)
  const qrImageBytes = Buffer.from(qrImageDataUrl.split(',')[1], 'base64')
  const qrImage = await pdf.embedPng(qrImageBytes)

  // QR CODE POSITION → RIGHT WHITE SQUARE
  page.drawImage(qrImage, {
    x: 380,
    y: 650,
    width: 140,
    height: 140,
  })

  // SAVE OUTPUT
  const outputDir = './generated'
  await fsPromises.mkdir(outputDir, { recursive: true })
  const outputPath = `${outputDir}/ticket_${data.ticket_id || data.ticketId || 'unknown'}.pdf`

  const pdfBytes = await pdf.save()
  fs.writeFileSync(outputPath, pdfBytes)

  return outputPath
}

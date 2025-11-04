"use client"
import React from 'react'
import Ticket from '@/components/Ticket'

export default function Page() {
  const sample = {
    eventName: 'Awesome Concert',
    venue: 'Grand Hall, Nairobi',
    dateTime: 'Jan 10, 2026, 7:00 PM',
    seat: 'A12',
    ticketType: 'VIP',
    attendeeName: 'John Doe',
    ticketId: '#TCKT-12345',
    qrData: 'https://eventast.co.ke/validate/TCKT-12345',
    price: 'KSH 350.00',
  }

  return (
    <div style={{ padding: 24, fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto' }}>
      <h2 style={{ marginBottom: 12 }}>Ticket Preview</h2>
      <div style={{ maxWidth: 940, margin: '0 auto', background: '#f8fafc', padding: 18, borderRadius: 12 }}>
        <Ticket {...sample} />

        <div style={{ display: 'flex', gap: 12, marginTop: 14, alignItems: 'center' }}>
          <button
            onClick={() => window.print()}
            style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#4b6ef6', color: '#fff', cursor: 'pointer' }}
          >
            Print Ticket
          </button>
          <button
            onClick={() => alert('This is just a preview. For production embed a signed QR or generate server-side.')}
            style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
          >
            Notes
          </button>
        </div>
      </div>
    </div>
  )
}

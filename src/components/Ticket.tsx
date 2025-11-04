"use client"
import React from 'react'

type TicketProps = {
  eventName?: string
  venue?: string
  dateTime?: string
  seat?: string
  ticketType?: string
  attendeeName?: string
  ticketId?: string
  price?: string
  qrData?: string // not used to generate actual QR here; placeholder box. You can replace with an <image href={...}/> of a generated QR.
  width?: number
  height?: number
}

export default function Ticket({
  eventName = 'EVENT NAME HERE',
  venue = 'XYZ Hall',
  dateTime = 'Jan 10, 2026, 7:00 PM',
  seat = 'A12',
  ticketType = 'VIP',
  attendeeName = 'John Doe',
  ticketId = '#TCKT-12345',
  qrData = '',
  price = '',
  width = 900,
  height = 320,
}: TicketProps) {
  // The component renders a single scalable SVG ticket. It's designed to look good on-screen and printable.
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 900 320"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Ticket for ${eventName} - ${attendeeName}`}
      style={{ maxWidth: '100%', height: 'auto', display: 'block' }}
    >
      <desc>{qrData}</desc>
      <defs>
        <linearGradient id="bgGrad" x1="0" x2="1">
          <stop offset="0%" stopColor="#f7fafc" />
          <stop offset="100%" stopColor="#eef2f6" />
        </linearGradient>

        <linearGradient id="leftGrad" x1="0" x2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="100%" stopColor="#f3f7fb" stopOpacity="1" />
        </linearGradient>

        <linearGradient id="accent" x1="0" x2="1">
          <stop offset="0%" stopColor="#6b8cff" />
          <stop offset="100%" stopColor="#4b6ef6" />
        </linearGradient>

        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="14" floodColor="#000" floodOpacity="0.08" />
        </filter>
      </defs>

      {/* outer rounded rect */}
      <g filter="url(#softShadow)">
        <rect x="10" y="10" width="880" height="300" fill="url(#bgGrad)" stroke="#e6eef9" />
      </g>

      {/* left main section */}
      <g transform="translate(30,30)">
        <rect x="0" y="0" width="600" height="260" fill="url(#leftGrad)" stroke="#e1e9f6" />

  {/* dark header bar */}
  <rect x="0" y="0" width="600" height="64" fill="#111827" />
        <text x="20" y="26" fontFamily="Inter, system-ui, -apple-system, 'Segoe UI', Roboto" fontSize={20} fontWeight={700} fill="#fff" style={{ textTransform: 'uppercase' }}>{eventName}</text>
        <text x="20" y="46" fontFamily="Inter, system-ui, -apple-system, 'Segoe UI', Roboto" fontSize={12} fill="#cbd5e1">{dateTime}</text>

        {/* two-column details under header */}
        <g transform="translate(20,86)" fontFamily="Inter, system-ui, -apple-system, 'Segoe UI', Roboto">
          <text x="0" y="0" fontSize={11} fill="#94a3b8" fontWeight={700}>LOCATION</text>
          <text x="0" y="20" fontSize={14} fill="#0f172a">{venue}</text>

          <text x="320" y="0" fontSize={11} fill="#94a3b8" fontWeight={700}>TICKET TYPE</text>
          <text x="320" y="20" fontSize={14} fill="#0f172a">{ticketType}</text>
        </g>

        {/* attendee and seat details */}
        <g transform="translate(20,150)" fontFamily="Inter, system-ui">
          <text x="0" y="0" fontSize={12} fill="#94a3b8">Name</text>
          <text x="0" y="18" fontSize={14} fill="#0f172a" fontWeight={600}>{attendeeName}</text>

          <text x="320" y="0" fontSize={12} fill="#94a3b8">Seat</text>
          <text x="320" y="18" fontSize={14} fill="#0f172a" fontWeight={600}>{seat}</text>
        </g>

        {/* ticket id, price and brand url */}
        <g transform="translate(20,200)">
          <text x="0" y="0" fontSize="13" fill="#64748b">Ticket ID: <tspan fill="#0f172a" fontWeight={700}>{ticketId}</tspan></text>
          <text x="0" y="22" fontSize="12" fill="#94a3b8">www.eventast.co.ke</text>
        </g>

        {price ? (
          <text x="420" y="240" fontFamily="Inter, system-ui" fontSize={20} fontWeight={800} fill="#0f172a">{price}</text>
        ) : null}

        {/* QR on ticket body for verification */}
        <g transform="translate(460,86)">
          <rect x="0" y="0" width="120" height="120" fill="#f8fafc" stroke="#e6eef9" />
          {qrData ? (
            <image
              x="8"
              y="8"
              width="104"
              height="104"
              href={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`}
              preserveAspectRatio="xMidYMid slice"
            />
          ) : (
            <rect x="8" y="8" width="104" height="104" fill="#0f172a" />
          )}
          <text x="60" y="136" fontSize="10" fill="#94a3b8" textAnchor="middle">Scan to validate</text>
        </g>
      </g>

      {/* perforation and right stub */}
      <g>
        {/* perforation dashed line */}
        <line x1="610" y1="30" x2="610" y2="290" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="6 6" />

        {/* semicircle notch top and bottom to mimic tear */}
        <circle cx="610" cy="30" r="8" fill="#f7fafc" stroke="#e6eef9" />
        <circle cx="610" cy="290" r="8" fill="#f7fafc" stroke="#e6eef9" />

        {/* right stub background */}
        <rect x="630" y="30" rx="10" ry="10" width="240" height="260" fill="#fff" stroke="#e6eef9" />

        {/* branded accent strip */}
        <rect x="630" y="30" rx="10" ry="10" width="240" height="46" fill="url(#accent)" />
        <text x="750" y="60" textAnchor="middle" fontFamily="Inter, system-ui, -apple-system, 'Segoe UI', Roboto" fontSize={16} fontWeight={700} fill="#fff">ADMIT</text>

        {/* QR area */}
        <g transform="translate(690,96)">
          <rect x="-55" y="-8" width="130" height="130" rx="6" ry="6" fill="#f8fafc" stroke="#e6eef9" />
          {/* real QR image fetched from api.qrserver.com when qrData is provided; otherwise show fallback placeholder */}
          {qrData ? (
            <image
              x="-40"
              y="6"
              width="100"
              height="100"
              href={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`}
              preserveAspectRatio="xMidYMid slice"
            />
          ) : (
            <>
              <rect x="-40" y="6" width="100" height="100" fill="#28a744ff" rx="4" ry="4" />
              <rect x="-30" y="16" width="20" height="20" fill="#fff" />
              <rect x="-6" y="16" width="20" height="20" fill="#fff" />
              <rect x="18" y="16" width="20" height="20" fill="#fff" />
            </>
          )}
          <text x="-5" y="120" fontSize="11" fill="#94a3b8">Scan to validate</text>
        </g>

        {/* small details on stub */}
        <text x="660" y="230" fontFamily="Inter, system-ui" fontSize={13} fill="#475569">Seat: <tspan fill="#0f172a" fontWeight={700}>{seat}</tspan></text>
        <text x="660" y="255" fontFamily="Inter, system-ui" fontSize={12} fill="#475569">Type: <tspan fill="#0f172a" fontWeight={700}>{ticketType}</tspan></text>
        <text x="820" y="255" fontFamily="Inter, system-ui" fontSize={12} fill="#475569" textAnchor="end">{ticketId}</text>
      </g>
    </svg>
  )
}

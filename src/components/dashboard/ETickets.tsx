'use client';

import { QrCode2Rounded, DownloadRounded, VisibilityRounded } from '@mui/icons-material';

export default function ETickets() {
  const tickets = [
    { id: 't1', event: 'Tech Conference 2024', date: 'Dec 15, 2024', code: 'TKT_ABC1234', tier: 'VIP Pass' },
    { id: 't2', event: 'Music Festival', date: 'Dec 20, 2024', code: 'TKT_DEF5678', tier: 'General Admission' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-100 rounded-lg text-emerald-700"><QrCode2Rounded /></div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">E‑Tickets</h2>
            <p className="text-sm text-gray-600">Download or view your tickets and QR codes</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tickets.map((t) => (
          <div key={t.id} className="border border-gray-200 rounded-lg p-4 bg-white flex items-center justify-between">
            <div>
              <div className="text-gray-900 font-semibold">{t.event}</div>
              <div className="text-sm text-gray-600">{t.date} • {t.tier}</div>
              <div className="text-sm text-gray-900 mt-1">Code: <span className="font-mono">{t.code}</span></div>
            </div>
            <div className="flex items-center gap-2">
              <button className="inline-flex items-center px-3 py-2 rounded-md text-sm bg-emerald-600 text-white hover:opacity-95">
                <DownloadRounded fontSize="small" className="mr-1" /> Download
              </button>
              <button className="inline-flex items-center px-3 py-2 rounded-md text-sm border hover:bg-gray-50">
                <VisibilityRounded fontSize="small" className="mr-1" /> View
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

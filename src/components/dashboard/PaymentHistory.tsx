'use client';

import { ReceiptLongRounded, FileDownloadRounded } from '@mui/icons-material';

export default function PaymentHistory() {
  const rows = [
    { id: 'p1', event: 'Tech Conference 2024', date: '2024-11-20', amount: 299, method: 'Card', status: 'Paid' },
    { id: 'p2', event: 'Music Festival', date: '2024-11-25', amount: 89, method: 'Card', status: 'Paid' },
    { id: 'p3', event: 'Art Exhibition', date: '2024-10-15', amount: 25, method: 'Card', status: 'Refunded' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-100 rounded-lg text-emerald-700"><ReceiptLongRounded /></div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Payment History</h2>
            <p className="text-sm text-gray-600">View your past transactions and download receipts</p>
          </div>
        </div>
      </div>

      <div className="overflow-auto rounded-xl border border-gray-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left">
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Receipt</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-4 py-3">{r.event}</td>
                <td className="px-4 py-3">{new Date(r.date).toLocaleDateString()}</td>
                <td className="px-4 py-3">{r.method}</td>
                <td className="px-4 py-3 font-medium">${r.amount}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${r.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{r.status}</span>
                </td>
                <td className="px-4 py-3">
                  <button className="inline-flex items-center px-3 py-1.5 rounded-md border hover:bg-gray-50">
                    <FileDownloadRounded fontSize="small" className="mr-1" /> Download
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

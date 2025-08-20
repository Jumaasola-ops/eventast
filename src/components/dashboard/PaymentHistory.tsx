'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { ReceiptLongRounded, FileDownloadRounded } from '@mui/icons-material';

type PaymentRow = {
  id: string; // derived from booking code
  event: string;
  date: string;
  amount: number;
  method: string | null;
  status: string | null;
};

export default function PaymentHistory() {
  const { user } = useUser();
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const email = user?.primaryEmailAddress?.emailAddress;
      if (!email) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/bookings/user?email=${encodeURIComponent(email)}`);
        const json = await res.json();
        if (!cancelled) {
          if (!res.ok) throw new Error(json?.error || 'Failed to load payments');
          type ApiBooking = {
            code: string;
            createdAt: string;
            total?: number;
            price?: number;
            paymentMethod?: string | null;
            paymentStatus?: string | null;
            event?: { title?: string } | null;
          };
          const bookings: ApiBooking[] = Array.isArray(json.bookings) ? json.bookings : [];
          const mapped: PaymentRow[] = bookings.map((b) => ({
            id: String(b.code),
            event: String(b.event?.title ?? 'Event'),
            date: String(b.createdAt),
            amount: Number((b.total ?? b.price) ?? 0),
            method: b.paymentMethod ?? null,
            status: b.paymentStatus ?? 'Paid',
          }));
          setRows(mapped);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load payments');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [user?.primaryEmailAddress?.emailAddress]);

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

      {loading ? (
        <div className="text-center py-10 text-gray-600">Loading…</div>
      ) : error ? (
        <div className="text-center py-10 text-red-600">{error}</div>
      ) : (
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
              {rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-center text-gray-600" colSpan={6}>No payments yet.</td>
                </tr>
              ) : rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-4 py-3">{r.event}</td>
                  <td className="px-4 py-3">{new Date(r.date).toLocaleDateString()}</td>
                  <td className="px-4 py-3">{r.method ?? 'Card'}</td>
                  <td className="px-4 py-3 font-medium">${r.amount}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${r.status === 'Paid' || r.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{r.status ?? 'Paid'}</span>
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
      )}
    </div>
  );
}

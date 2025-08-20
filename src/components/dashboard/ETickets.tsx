'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { QrCode2Rounded, DownloadRounded, VisibilityRounded } from '@mui/icons-material';
import Link from 'next/link';

type ApiBooking = {
  code: string;
  createdAt: string;
  eventId: string;
  userEmail: string;
  userName: string | null;
  tier: string;
  price: number;
  quantity: number;
  total: number;
  paymentStatus: string | null;
  paymentMethod: string | null;
  paymentReference: string | null;
  event: null | {
    id: string;
    title: string;
    date: string;
    time?: string | null;
  };
};

function formatDate(date: string, time?: string | null) {
  try {
    const d = new Date(date);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) + (time ? ` • ${time}` : '');
  } catch {
    return date;
  }
}

export default function ETickets() {
  const { user } = useUser();
  const [data, setData] = useState<ApiBooking[]>([]);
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
          if (!res.ok) throw new Error(json?.error || 'Failed to load tickets');
          setData(Array.isArray(json.bookings) ? json.bookings : []);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load tickets');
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
          <div className="p-2 bg-emerald-100 rounded-lg text-emerald-700"><QrCode2Rounded /></div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">E‑Tickets</h2>
            <p className="text-sm text-gray-600">Download or view your tickets and QR codes</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10 text-gray-600">Loading tickets…</div>
      ) : error ? (
        <div className="text-center py-10 text-red-600">{error}</div>
      ) : data.length === 0 ? (
        <div className="text-center py-10 text-gray-700">No tickets yet. Book an event to see it here.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.map((t) => (
            <div key={t.code} className="border border-gray-200 rounded-lg p-4 bg-white flex items-center justify-between">
              <div>
                <div className="text-gray-900 font-semibold">{t.event?.title ?? 'Event'}</div>
                <div className="text-sm text-gray-600">{formatDate(t.event?.date ?? t.createdAt, t.event?.time)} • {t.tier}</div>
                <div className="text-sm text-gray-900 mt-1">Code: <span className="font-mono">{t.code}</span></div>
              </div>
              <div className="flex items-center gap-2">
                <button className="inline-flex items-center px-3 py-2 rounded-md text-sm bg-emerald-600 text-white hover:opacity-95" onClick={() => { /* implement download */ }}>
                  <DownloadRounded fontSize="small" className="mr-1" /> Download
                </button>
                <Link href={`/bookings/${encodeURIComponent(t.code)}`} className="inline-flex items-center px-3 py-2 rounded-md text-sm border hover:bg-gray-50">
                  <VisibilityRounded fontSize="small" className="mr-1" /> View
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import QRCode from "qrcode";

export default function BookingConfirmationPage() {
  const { code } = useParams<{ code: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch(`/api/bookings/${code}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'Failed to load booking');
        if (mounted) setData(json);
        const payload = JSON.stringify({ code });
        const url = await QRCode.toDataURL(payload, { width: 256, margin: 1 });
        if (mounted) setQr(url);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Failed to load booking';
        if (mounted) setError(msg);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [code]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading…</div>;
  if (error || !data) return <div className="min-h-screen flex items-center justify-center text-red-600">{error || 'Not found'}</div>;

  const { booking, event } = data;

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      <div className="max-w-xl mx-auto px-6 py-10 space-y-6">
        <h1 className="text-2xl font-semibold">Booking Confirmed</h1>
        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="font-semibold">{event?.title}</div>
            <div className="text-sm text-emerald-700">{event?.date}{event?.time ? ` • ${event.time}` : ''}</div>
          </div>
          <div className="text-sm text-emerald-700/90">{event?.venue}</div>
          <div className="pt-2 grid grid-cols-2 gap-2 text-sm">
            <div><span className="font-medium">Code:</span> {booking.code}</div>
            <div><span className="font-medium">Name:</span> {booking.userName || '—'}</div>
            <div><span className="font-medium">Email:</span> {booking.userEmail}</div>
            <div><span className="font-medium">Tier:</span> {booking.tier}</div>
            <div><span className="font-medium">Quantity:</span> {booking.quantity}</div>
            <div><span className="font-medium">Total:</span> ${booking.total}</div>
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4 text-center">
          <div className="mb-2 font-medium">Scan at entry</div>
          {qr ? <img src={qr} alt="QR" className="mx-auto h-48 w-48" /> : <div>Generating QR…</div>}
        </div>
      </div>
    </div>
  );
}



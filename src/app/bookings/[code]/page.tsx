"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import Image from "next/image";

type Booking = {
  code: string;
  userEmail: string;
  userName?: string | null;
  tier: string;
  quantity: number;
  total: number;
};

type EventInfo = {
  title: string;
  date?: string;
  time?: string | null;
  venue?: string;
};

type ApiResponse = { booking: Booking; event: EventInfo };

export default function BookingConfirmationPage() {
  const { code } = useParams<{ code: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch(`/backend/bookings/${code}`);
        const isJson = res.headers.get('content-type')?.includes('application/json');
        const json = isJson ? await res.json() : null;
        if (!res.ok) throw new Error(json?.error || 'Failed to load booking');
        if (!isJson) throw new Error('Unexpected response from server');
        if (mounted) setData(json as ApiResponse);
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const ticketUrl = `${origin}/bookings/${encodeURIComponent(String(code))}`;
        const url = await QRCode.toDataURL(ticketUrl, { width: 256, margin: 1 });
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
          <div className="mb-2 font-medium">Scan to view ticket details</div>
          {qr ? <Image src={qr} alt="QR" width={192} height={192} className="mx-auto h-48 w-48" /> : <div>Generating QR…</div>}
          <div className="mt-2 text-xs text-emerald-700/80 break-all">{typeof window !== 'undefined' ? `${window.location.origin}/bookings/${String(code)}` : ''}</div>
        </div>
      </div>
    </div>
  );
}



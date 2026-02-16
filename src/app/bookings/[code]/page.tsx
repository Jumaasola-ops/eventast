"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import Image from "next/image";
import { UserTierBadge } from "@/components/UserTierBadge";
import type { UserTierLevel } from "@/types/userTier";

type Booking = {
  code: string;
  userEmail: string;
  userName?: string | null;
  tier: string;
  userTier?: UserTierLevel;
  price: number;
  quantity: number;
  total: number;
  paymentMethod?: string;
  paymentStatus?: string;
  paymentReference?: string;
};

type EventInfo = {
  title: string;
  date?: string;
  time?: string | null;
  venue?: string;
  banner_url?: string;
};

type ApiResponse = { booking: Booking; event: EventInfo };

export default function BookingConfirmationPage() {
  const { code } = useParams<{ code: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [userTier, setUserTier] = useState<UserTierLevel | null>(null);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
// sourcery skip: avoid-function-declarations-in-blocks
    async function load() {
      try {
        const res = await fetch(`/api/bookings/${code}`);
        const isJson = res.headers.get('content-type')?.includes('application/json');
        const json = isJson ? await res.json() : null;
        if (!res.ok) throw new Error(json?.error || 'Failed to load booking');
        if (!isJson) throw new Error('Unexpected response from server');
        if (mounted) {
          setData(json as ApiResponse);
          // Fetch user tier
          if (json?.booking?.userEmail) {
            const tierRes = await fetch(
              `/api/users/tier?email=${encodeURIComponent(json.booking.userEmail)}`
            );
            if (tierRes.ok) {
              const tierData = await tierRes.json();
              setUserTier(tierData.tier?.tier_level || 'GENERAL');
            }
          }
        }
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

  if (loading) {
    return (
      <main className="min-h-screen bg-[--background] text-[--foreground] p-6 sm:p-12">
        <div className="max-w-2xl mx-auto text-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-emerald-600">Loading your booking...</p>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-[--background] text-[--foreground] p-6 sm:p-12">
        <div className="max-w-2xl mx-auto">
          <div className="rounded-lg border border-red-200 bg-red-50 p-6">
            <h1 className="text-2xl font-semibold text-red-900">Booking Not Found</h1>
            <p className="mt-2 text-red-700">{error || "We couldn't find this booking."}</p>
            <Link href="/book" className="inline-block mt-4 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:opacity-95">
              Back to Events
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { booking, event } = data;

  const formatDate = (date?: string, time?: string) => {
    if (!date) return "-";
    const d = new Date(date);
    return `${d.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    })} ${time || ""}`.trim();
  };

  return (
    <main className="min-h-screen bg-[--background] text-[--foreground]">
      {/* Success Banner */}
      <div className="w-full bg-gradient-to-r from-emerald-600 to-green-600 text-white p-6">
        <div className="max-w-2xl mx-auto text-center">
          <div className="text-5xl mb-3">✓</div>
          <h1 className="text-3xl font-extrabold">Booking Confirmed!</h1>
          <p className="mt-2 opacity-90">Your ticket is ready. Check your email for details.</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Ticket Card */}
        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-lg overflow-hidden">
          {/* Event Banner */}
          {event?.banner_url && (
            <div className="relative h-40 bg-gray-200">
              <Image
                src={event.banner_url}
                alt={event.title}
                fill
                className="object-cover"
              />
            </div>
          )}

          {/* Ticket Details */}
          <div className="p-8 space-y-6">
            {/* Event Title */}
            <div>
              <h2 className="text-2xl font-bold">{event?.title}</h2>
            </div>

            {/* Customer Tier Badge */}
            {userTier && (
              <div className="flex items-center gap-2">
                <p className="text-sm text-gray-600 font-medium">Your Status:</p>
                <UserTierBadge tier={userTier} showDiscount />
              </div>
            )}

            {/* Event Details Grid */}
            <div className="grid grid-cols-2 gap-4 py-6 border-y border-gray-200">
              <div>
                <p className="text-sm text-gray-600 font-medium">Date & Time</p>
                <p className="font-semibold mt-1">{formatDate(event?.date, event?.time ?? undefined)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-medium">Venue</p>
                <p className="font-semibold mt-1 truncate">{event?.venue || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-medium">Ticket Tier</p>
                <p className="font-semibold mt-1">{booking.tier}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 font-medium">Quantity</p>
                <p className="font-semibold mt-1">{booking.quantity}</p>
              </div>
            </div>

            {/* Booking Code */}
            <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
              <p className="text-sm text-emerald-700 font-semibold mb-2">Booking Code</p>
              <p className="text-3xl font-mono font-bold text-emerald-900 tracking-widest">{booking.code}</p>
              <p className="text-xs text-emerald-600 mt-2">Keep this code safe. You&apos;ll need it to check in.</p>
            </div>

            {/* QR Code */}
            {qr && (
              <div className="flex flex-col items-center py-4">
                <p className="text-sm text-gray-600 font-medium mb-4">Show this QR code at the event</p>
                <Image
                  src={qr}
                  alt="QR Code"
                  width={200}
                  height={200}
                  className="border-4 border-gray-300 rounded-lg bg-white p-2"
                />
              </div>
            )}

            {/* Attendee Info */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
              <div>
                <p className="text-xs text-gray-600 font-medium">Attendee Name</p>
                <p className="font-medium mt-1">{booking.userName || "Not provided"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600 font-medium">Email</p>
                <p className="font-medium mt-1 break-all text-xs">{booking.userEmail}</p>
              </div>
            </div>

            {/* Price Summary */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-3 border border-gray-200">
              <div className="flex justify-between">
                <span className="text-gray-600">Price per ticket</span>
                <span className="font-medium">KES {booking.price.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Quantity</span>
                <span className="font-medium">×{booking.quantity}</span>
              </div>
              <div className="border-t border-gray-300 pt-3 flex justify-between">
                <span className="font-semibold">Total Amount</span>
                <span className="font-bold text-lg text-emerald-700">KES {booking.total.toLocaleString()}</span>
              </div>
            </div>

            {/* Payment Status */}
            {booking.paymentStatus === 'success' && (
              <div className="rounded-lg bg-green-50 border border-green-200 p-4">
                <div className="flex gap-3 items-start">
                  <span className="text-2xl">✓</span>
                  <div>
                    <p className="font-semibold text-green-900">Payment Confirmed</p>
                    {booking.paymentMethod && (
                      <p className="text-sm text-green-700 mt-1">
                        Via: <span className="capitalize font-medium">{booking.paymentMethod}</span>
                      </p>
                    )}
                    {booking.paymentReference && (
                      <p className="text-xs text-green-600 mt-2 font-mono break-all">
                        Ref: {booking.paymentReference}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-4">
              <button
                onClick={() => window.print()}
                className="w-full px-4 py-3 rounded-lg bg-emerald-600 text-white font-semibold hover:opacity-95 transition-opacity"
              >
                🖨️ Print Ticket
              </button>
              <Link
                href="/book"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 text-center font-semibold hover:bg-gray-50 transition-colors"
              >
                ← Browse More Events
              </Link>
            </div>
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-8 p-4 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-700">
          <p className="font-medium mb-1">💡 Important</p>
          <p>Present this ticket at the event entrance. A confirmation email has been sent to <span className="font-medium">{booking.userEmail}</span></p>
        </div>
      </div>
    </main>
  );
}



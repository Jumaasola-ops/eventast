"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { SignInButton, useUser } from "@clerk/nextjs";

type ApiEvent = {
  id: string;
  title: string;
  date: string;
  time?: string | null;
  venue: string;
  category?: string | null;
  banner_url?: string | null;
  bannerUrl?: string;
  tickets?: { name: string; price: number }[];
};

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const [event, setEvent] = useState<ApiEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [tier, setTier] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [method, setMethod] = useState<'paystack' | 'mpesa'>('paystack');
  const [phone, setPhone] = useState('');
  const { user, isSignedIn } = useUser();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch(`/api/events/${params.id}`);
        const isJson = res.headers.get('content-type')?.includes('application/json');
        const json = isJson ? await res.json() : null;
        if (!res.ok) throw new Error(json?.error || "Failed to load event");
        if (!isJson) throw new Error('Unexpected response from server');
        if (mounted) setEvent(json.event as ApiEvent);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Failed to load event";
        if (mounted) setError(msg);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [params.id]);

  const tickets = useMemo(() => event?.tickets ?? [], [event]);
  useEffect(() => {
    if (tickets.length && !tier) setTier(tickets[0].name);
  }, [tickets, tier]);

  // Prefill name/email when user is signed in
  useEffect(() => {
    if (!isSignedIn || !user) return;
    const email = user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress;
    if (email) setEmail(email);
    const name = user.fullName || [user.firstName, user.lastName].filter(Boolean).join(' ');
    if (name) setName(name);
  }, [isSignedIn, user]);

  async function book() {
    if (!event) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const price = tickets.find((t) => t.name === tier)?.price ?? 0;
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          userEmail: email,
          userName: name || undefined,
          tier,
          price,
          quantity,
          paymentMethod: method,
          phone: method === 'mpesa' ? phone : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to initiate payment');
      if (method === 'paystack') {
        const url = json?.payment?.authorizationUrl as string;
        if (!url) throw new Error('Missing Paystack URL');
        window.location.href = url;
      } else {
        alert('M-Pesa STK push sent. Approve the prompt on your phone. You will receive a confirmation email once payment is confirmed.');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Booking failed';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">Loading…</div>
    );
  }
  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-600">{error || 'Not found'}</div>
    );
  }

  const banner = event.banner_url || event.bannerUrl || '';

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        <div className="rounded-2xl overflow-hidden border border-emerald-900/10 bg-white shadow-sm">
          <div className="relative h-56 bg-emerald-100">
            {banner ? (
              <Image src={banner} alt={event.title} fill className="object-cover" unoptimized />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-emerald-700/60 text-sm">No banner</div>
            )}
          </div>
          <div className="p-4">
            <h1 className="text-2xl font-semibold">{event.title}</h1>
            <p className="text-sm text-emerald-700/90">{event.date}{event.time ? ` • ${event.time}` : ''} • {event.venue}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4">
          <h2 className="text-lg font-semibold mb-3">Book Tickets</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Your name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200" />
            </div>
            <div>
              <label className="block text-sm font-medium">Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200" />
            </div>
            <div>
              <label className="block text-sm font-medium">Tier</label>
              <select value={tier} onChange={(e) => setTier(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200">
                {tickets.map((t, idx) => (
                  <option key={`${t.name}-${idx}`} value={t.name}>{t.name} — ${t.price}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Quantity</label>
              <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))} className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200" />
            </div>
            <div>
              <label className="block text-sm font-medium">Payment method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value as 'paystack' | 'mpesa')} className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200">
                <option value="paystack">Paystack (Card/Mobile Money/Bank)</option>
                <option value="mpesa">M-Pesa (STK Push)</option>
              </select>
            </div>
            {method === 'mpesa' && (
              <div>
                <label className="block text-sm font-medium">M-Pesa phone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07XXXXXXXX" className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200" />
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button onClick={book} disabled={submitting || !email || !tier || (method === 'mpesa' && !phone)} className={`px-4 py-2 rounded-lg text-white ${submitting ? 'bg-emerald-600/50' : 'bg-emerald-600 hover:opacity-95'}`}>{submitting ? 'Processing…' : 'Proceed to Pay'}</button>

            {/* Allow optional sign-in for users who prefer to sign in before booking */}
            {!isSignedIn && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">or</span>
                <SignInButton mode="modal">
                  <button className="px-4 py-2 rounded-lg bg-emerald-600 text-white">Sign in</button>
                </SignInButton>
              </div>
            )}
            {submitError && <span className="text-sm text-red-600">{submitError}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}



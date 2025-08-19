"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs";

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
  const router = useRouter();
  const [event, setEvent] = useState<ApiEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [tier, setTier] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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

  async function book() {
    if (!event) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const price = tickets.find((t) => t.name === tier)?.price ?? 0;
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          userEmail: email,
          userName: name || undefined,
          tier,
          price,
          quantity,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Booking failed');
      const code = json.booking?.code as string;
      router.push(`/bookings/${encodeURIComponent(code)}`);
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
                {tickets.map((t) => (
                  <option key={t.name} value={t.name}>{t.name} — ${t.price}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Quantity</label>
              <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))} className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <SignedIn>
              <button onClick={book} disabled={submitting || !email || !tier} className={`px-4 py-2 rounded-lg text-white ${submitting ? 'bg-emerald-600/50' : 'bg-emerald-600 hover:opacity-95'}`}>{submitting ? 'Booking…' : 'Book Now'}</button>
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal">
                <button className="px-4 py-2 rounded-lg bg-emerald-600 text-white">Book Now</button>
              </SignInButton>
            </SignedOut>
            {submitError && <span className="text-sm text-red-600">{submitError}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}



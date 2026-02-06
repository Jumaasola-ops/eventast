"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

type ApiEvent = {
  id: string;
  title: string;
  date: string;
  time?: string | null;
  venue: string;
  category?: string | null;
  description?: string | null;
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

  // Prefill name/email from localStorage
  useEffect(() => {
    const email = localStorage.getItem('userEmail');
    if (email) setEmail(email);
    const name = localStorage.getItem('userName');
    if (name) setName(name);
  }, []);

  const selectedPrice = useMemo(() => {
    return tickets.find((t) => t.name === tier)?.price ?? 0;
  }, [tier, tickets]);

  const totalPrice = useMemo(() => {
    return selectedPrice * quantity;
  }, [selectedPrice, quantity]);

  const isFormValid = useMemo(() => {
    return email && tier && name && quantity > 0 && (method === 'paystack' || (method === 'mpesa' && phone));
  }, [email, tier, name, quantity, method, phone]);

  async function book() {
    if (!event || !isFormValid) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          userEmail: email,
          userName: name || undefined,
          tier,
          price: selectedPrice,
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

  const formatDate = (date: string, time?: string | null) => {
    const d = new Date(date);
    return `${d.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    })} ${time || ""}`.trim();
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[--background] text-[--foreground] p-6 sm:p-12">
        <div className="max-w-5xl mx-auto text-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-emerald-600">Loading event...</p>
        </div>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="min-h-screen bg-[--background] text-[--foreground] p-6 sm:p-12">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-lg border border-red-200 bg-red-50 p-6">
            <h1 className="text-2xl font-semibold text-red-900">Event Not Found</h1>
            <p className="mt-2 text-red-700">{error || "We couldn't find this event."}</p>
            <Link href="/book" className="inline-block mt-4 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:opacity-95">
              Back to Events
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const banner = event.banner_url || event.bannerUrl || '';

  return (
    <main className="min-h-screen bg-[--background] text-[--foreground]">
      {/* Header with Back Button */}
      <header className="border-b border-emerald-900/10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/book" className="inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-medium">
            ← Back to Events
          </Link>
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
            {event.category || "Event"}
          </span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* Event Banner & Title Section */}
        <div className="rounded-2xl overflow-hidden border border-emerald-900/10 bg-white shadow-md">
          <div className="relative h-56 sm:h-80 bg-gradient-to-br from-emerald-100 to-green-100">
            {banner && (
              <Image
                src={banner}
                alt={event.title}
                fill
                className="object-cover"
                unoptimized
              />
            )}
          </div>
          <div className="p-6 sm:p-8">
            <h1 className="text-3xl sm:text-4xl font-extrabold mb-2">{event.title}</h1>
            <div className="space-y-2 text-gray-600">
              <div className="flex items-center gap-2">
                <span>📅</span>
                <span className="font-medium">{formatDate(event.date, event.time)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>📍</span>
                <span className="font-medium">{event.venue}</span>
              </div>
            </div>
            {event.description && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-gray-700">{event.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Booking Form & Summary Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Booking Form */}
          <div className="lg:col-span-2 rounded-2xl border border-emerald-900/10 bg-white shadow-md p-6 sm:p-8">
            <h2 className="text-2xl font-bold mb-6">Book Your Tickets</h2>

            <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
              {/* Attendee Info */}
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Attendee Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="attendee-name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <input
                      id="attendee-name"
                      name="full-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="attendee-email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                    <input
                      id="attendee-email"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      type="email"
                      placeholder="john@example.com"
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Ticket Selection */}
              <div className="space-y-4 pt-4 border-t border-gray-200">
                <h3 className="font-semibold text-gray-900">Select Tickets</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ticket-tier" className="block text-sm font-medium text-gray-700 mb-1">Ticket Tier</label>
                    <select
                      id="ticket-tier"
                      name="ticket-tier"
                      value={tier}
                      onChange={(e) => setTier(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {tickets.map((t, idx) => (
                        <option key={`${t.name}-${idx}`} value={t.name}>
                          {t.name} — KES {t.price.toLocaleString()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ticket-quantity" className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                      >
                        −
                      </button>
                      <input
                        id="ticket-quantity"
                        name="quantity"
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                        className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity(quantity + 1)}
                        className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-4 pt-4 border-t border-gray-200">
                <h3 className="font-semibold text-gray-900">Payment Method</h3>
                <div className="space-y-3">
                  {[
                    { value: 'paystack', label: 'Paystack', description: 'Card, Mobile Money, Bank Transfer' },
                    { value: 'mpesa', label: 'M-Pesa', description: 'STK Push - check your phone' }
                  ].map((option) => (
                    <label key={option.value} className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50">
                      <input
                        type="radio"
                        name="payment"
                        value={option.value}
                        checked={method === option.value}
                        onChange={(e) => setMethod(e.target.value as 'paystack' | 'mpesa')}
                        className="mt-1"
                      />
                      <div>
                        <div className="font-medium text-gray-900">{option.label}</div>
                        <div className="text-sm text-gray-600">{option.description}</div>
                      </div>
                    </label>
                  ))}
                </div>

                {method === 'mpesa' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">M-Pesa Phone Number</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="254712345678"
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <p className="text-xs text-gray-600 mt-1">Include country code (e.g., 254 for Kenya)</p>
                  </div>
                )}
              </div>

              {/* Error Message */}
              {submitError && (
                <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {submitError}
                </div>
              )}
            </form>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-md p-6 sticky top-6 space-y-6">
              <div>
                <h3 className="font-bold text-gray-900 mb-4">Order Summary</h3>
                <div className="space-y-3 pb-4 border-b border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Ticket Type</span>
                    <span className="font-medium">{tier}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Price per ticket</span>
                    <span className="font-medium">KES {selectedPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Quantity</span>
                    <span className="font-medium">×{quantity}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-lg">
                  <span className="font-bold text-gray-900">Total</span>
                  <span className="font-bold text-emerald-700">KES {totalPrice.toLocaleString()}</span>
                </div>
              </div>

              <button
                onClick={book}
                disabled={submitting || !isFormValid}
                className={`w-full py-3 rounded-lg font-semibold transition-all ${
                  submitting || !isFormValid
                    ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                    : 'bg-emerald-600 text-white hover:opacity-95 active:scale-95'
                }`}
              >
                {submitting ? (
                  <div className="flex items-center justify-center gap-2">
                    <span className="animate-spin">⊙</span>
                    <span>Processing...</span>
                  </div>
                ) : (
                  `Proceed to Pay`
                )}
              </button>

              <p className="text-xs text-gray-600 text-center">
                You&apos;ll be redirected to complete the payment securely.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}



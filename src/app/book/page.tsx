"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Event = {
  id: string;
  title: string;
  date: string;
  time?: string;
  venue: string;
  category?: string;
  banner_url?: string;
  description?: string;
  tickets?: { name: string; price: number }[];
  slug?: string;
};

export default function BookPage() {
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");

  useEffect(() => {
    async function loadEvents() {
      try {
        const res = await fetch("/api/events");
        const isJson = res.headers.get("content-type")?.includes("application/json");
        const json = isJson ? await res.json() : null;
        console.log('[Book Page] API Response:', { status: res.status, ok: res.ok, json });
        if (!res.ok) throw new Error(json?.error || "Failed to load events");
        const eventsArray = json.events || [];
        console.log('[Book Page] Setting events:', eventsArray.length, 'events');
        setEvents(eventsArray);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Failed to load events";
        console.error('[Book Page] Error:', msg);
        setError(msg);
      } finally {
        setLoading(false);
      }
    }
    loadEvents();
  }, []);

  const filteredEvents = events.filter((e) => {
    const matchesSearch = e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          e.venue.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !categoryFilter || e.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(events.map((e) => e.category).filter(Boolean)));

  const formatDate = (date: string, time?: string) => {
    const d = new Date(date);
    return `${d.toLocaleDateString()} ${time || ""}`.trim();
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[--background] text-[--foreground] p-6 sm:p-12">
        <div className="max-w-6xl mx-auto text-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-emerald-600">Loading events...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[--background] text-[--foreground]">
      {/* Header */}
      <header className="w-full bg-gradient-to-r from-emerald-700 to-emerald-600 text-white">
        <div className="max-w-6xl mx-auto px-6 py-12 sm:py-16">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold">Book Tickets</h1>
              <p className="mt-2 opacity-90">Browse and book tickets for upcoming events</p>
            </div>
            <Link href="/events/create" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-emerald-700 font-semibold shadow hover:opacity-95">
              <span>＋</span>
              <span className="hidden sm:inline">Create Event</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Search & Filter */}
      <div className="w-full bg-white/50 border-b border-emerald-900/10">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <input
              type="text"
              placeholder="Search events or venues..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 bg-white"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
            <p className="font-medium">{error}</p>
          </div>
        )}

        {filteredEvents.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🎫</div>
            <h2 className="text-xl font-semibold mb-2">No events found</h2>
            <p className="text-gray-600 mb-6">
              {events.length === 0
                ? "No events have been created yet. Be the first to create one!"
                : "No events match your search criteria."}
            </p>
            <Link href="/events/create" className="inline-block px-6 py-3 rounded-lg bg-emerald-600 text-white font-semibold hover:opacity-95">
              Create First Event
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => {
              try {
                const minPrice = event.tickets?.length
                  ? Math.min(...event.tickets.map((t) => t.price))
                  : 0;
                return (
                <div
                  key={event.id}
                  className="group rounded-xl overflow-hidden border border-emerald-900/10 bg-white shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer"
                  onClick={() => router.push(`/events/${event.slug ?? event.id}`)}
                >
                  {/* Banner */}
                  {event.banner_url && (
                    <div className="relative h-48 bg-gray-200 overflow-hidden">
                      <Image
                        src={event.banner_url}
                        alt={event.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}

                  {/* Content */}
                  <div className="p-4 space-y-3">
                    {event.category && (
                      <span className="inline-block px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                        {event.category}
                      </span>
                    )}

                    <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-emerald-700">
                      {event.title}
                    </h3>

                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <span>📅</span>
                        <span>{formatDate(event.date, event.time)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>📍</span>
                        <span className="line-clamp-1">{event.venue}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                      <span className="text-sm font-semibold text-emerald-700">
                        From KES {minPrice.toLocaleString()}
                      </span>
                      <button
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:opacity-95"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/events/${event.slug ?? event.id}`);
                        }}
                      >
                        Book
                      </button>
                    </div>
                  </div>
                </div>
                );
              } catch (renderError) {
                console.error('[Book Page] Error rendering event:', event, renderError);
                return (
                  <div key={event.id} className="rounded-xl p-4 bg-red-50 border border-red-200">
                    <p className="text-red-700">Error loading event: {event.title}</p>
                  </div>
                );
              }
            })}
          </div>
        )}
      </div>
    </main>
  );
}

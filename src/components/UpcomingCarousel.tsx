"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

type ApiEvent = {
  id?: string;
  title?: string;
  date?: string;
  time?: string | null;
  venue?: string;
  category?: string | null;
  banner_url?: string | null; // supabase
  bannerUrl?: string; // memory
};

function formatDate(d?: string, t?: string | null) {
  if (!d) return "";
  try {
    const dt = new Date(`${d}${t ? "T" + t : ""}`);
    return dt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return d;
  }
}

export default function UpcomingCarousel() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const res = await fetch("/api/events", { cache: "no-store" });
        const isJson = res.headers.get("content-type")?.includes("application/json");
        const json = isJson ? await res.json() : null;
        if (!res.ok) throw new Error(json?.error || "Failed to load events");
        if (!isJson) throw new Error("Unexpected response from server");
        if (isMounted) setEvents(Array.isArray(json.events) ? json.events : []);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Failed to load events";
        if (isMounted) setError(msg);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const showLoader = loading && events.length === 0 && !error;

  return (
    <section className="w-full">
      <div className="bg-emerald-50 py-12">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-2xl font-semibold text-emerald-700 mb-6 text-center">Upcoming Events</h2>

          {showLoader && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-emerald-600 border-solid mb-4" role="status" aria-label="loading" />
              <div className="text-sm text-emerald-600">Loading amazing events...</div>
            </div>
          )}

          {!showLoader && error && (
            <div className="text-center text-red-600">{error}</div>
          )}

          {!showLoader && !error && (
            events.length === 0 ? (
              <div className="text-center text-emerald-700">No events yet. Be the first to create one!</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {events.slice(0, 6).map((ev, idx) => {
                  const banner = ev.banner_url || ev.bannerUrl || "";
                  return (
                    <article key={String(ev.id ?? idx)} className="rounded-2xl overflow-hidden border border-emerald-900/10 bg-white shadow-sm">
                      <div className="relative h-40 bg-emerald-100">
                        {banner ? (
                          <Image src={banner} alt={ev.title || "Event"} fill className="object-cover" unoptimized />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-emerald-700/60 text-sm">No banner</div>
                        )}
                        {ev.category && (
                          <span className="absolute left-3 top-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-white/90 text-emerald-700 border border-emerald-200">
                            {ev.category}
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-lg leading-snug line-clamp-2">{ev.title}</h3>
                        <p className="mt-1 text-sm text-emerald-700">{formatDate(ev.date, ev.time)}</p>
                        <p className="text-sm text-emerald-700/90">{ev.venue}</p>
                        <div className="mt-4 flex justify-end">
                          <Link href={ev.id ? `/events/${ev.id}` : "/book"} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold">Book</Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}

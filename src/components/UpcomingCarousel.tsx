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
  slug?: string;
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
      <div className="bg-emerald-50 py-8 sm:py-12 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-emerald-700 mb-4 sm:mb-6 lg:mb-8 text-center">
            Upcoming Events
          </h2>

          {showLoader && (
            <div className="flex flex-col items-center justify-center py-8 sm:py-12">
              <div className="animate-spin rounded-full h-8 w-8 sm:h-10 sm:w-10 border-t-2 border-emerald-600 border-solid mb-4" role="status" aria-label="loading" />
              <div className="text-sm text-emerald-600">Loading amazing events...</div>
            </div>
          )}

          {!showLoader && error && (
            <div className="text-center text-red-600 px-4">{error}</div>
          )}

          {!showLoader && !error && (
            events.length === 0 ? (
              <div className="text-center text-emerald-700 px-4">No events yet. Be the first to create one!</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                {events.slice(0, 6).map((ev, idx) => {
                  const banner = ev.banner_url || ev.bannerUrl || "";
                  const eventHref = ev.slug ? `/events/${ev.slug}` : (ev.id ? `/events/${ev.id}` : "/book");
                  return (
                    <Link 
                      key={String(ev.id ?? idx)} 
                      href={eventHref}
                      className="group rounded-2xl overflow-hidden border border-emerald-900/10 bg-white shadow-sm hover:shadow-md transition-shadow duration-200"
                    >
                      <article>
                        <div className="relative h-32 sm:h-40 bg-emerald-100">
                          {banner ? (
                            <Image src={banner} alt={ev.title || "Event"} fill className="object-cover group-hover:scale-105 transition-transform duration-200" unoptimized />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-emerald-700/60 text-sm">No banner</div>
                          )}
                          {ev.category && (
                            <span className="absolute left-2 sm:left-3 top-2 sm:top-3 inline-flex items-center px-2 sm:px-2.5 py-1 rounded-full text-xs font-medium bg-white/90 text-emerald-700 border border-emerald-200">
                              {ev.category}
                            </span>
                          )}
                        </div>
                        <div className="p-3 sm:p-4">
                          <h3 className="font-semibold text-base sm:text-lg leading-snug line-clamp-2 group-hover:text-emerald-700 transition-colors">{ev.title}</h3>
                          <p className="mt-1 text-sm text-emerald-700">{formatDate(ev.date, ev.time)}</p>
                          <p className="text-sm text-emerald-700/90">{ev.venue}</p>
                          <div className="mt-3 sm:mt-4 flex justify-end">
                            <span 
                              className="px-3 py-2 rounded-lg bg-emerald-600 group-hover:bg-emerald-700 text-white text-sm font-semibold transition-colors duration-200"
                            >
                              Book
                            </span>
                          </div>
                        </div>
                      </article>
                    </Link>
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

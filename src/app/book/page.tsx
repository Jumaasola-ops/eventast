"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs";
import { AddRounded, SearchRounded } from "@mui/icons-material";
import Image from "next/image";

type EventRow = {
  id: string;
  title: string;
  date: string; // ISO
  time?: string | null;
  venue: string;
  category?: string | null;
  banner_url?: string | null;
  tickets?: { name: string; price: number }[];
};

type SortKey = "popular" | "date" | "price-asc" | "price-desc";

function formatLongDate(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function minPrice(ev: EventRow) {
  const prices = (ev.tickets ?? []).map((t) => Number(t.price || 0));
  if (prices.length === 0) return 0;
  return Math.min(...prices);
}

export default function BookPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [afterDate, setAfterDate] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("popular");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/events", { cache: "no-store" });
        const json = await res.json();
        if (!cancelled) {
          if (!res.ok) throw new Error(json?.error || "Failed to load events");
          const rows: EventRow[] = Array.isArray(json.events) ? json.events : [];
          setEvents(rows);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load events");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => { if (e.category) set.add(String(e.category)); });
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [events]);

  const filtered = useMemo(() => {
    let list = [...events];

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((e) =>
        [e.title, e.venue, e.category].some((v) => String(v ?? "").toLowerCase().includes(q))
      );
    }

    if (category !== "All") {
      list = list.filter((e) => (e.category ?? "") === category);
    }

    if (afterDate) {
      const cutoff = new Date(afterDate).getTime();
      list = list.filter((e) => new Date(e.date).getTime() >= cutoff);
    }

    if (freeOnly) list = list.filter((e) => minPrice(e) === 0);

    switch (sortBy) {
      case "date":
        list.sort((a, b) => +new Date(a.date) - +new Date(b.date));
        break;
      case "price-asc":
        list.sort((a, b) => minPrice(a) - minPrice(b));
        break;
      case "price-desc":
        list.sort((a, b) => minPrice(b) - minPrice(a));
        break;
      default:
        // "popular": fallback to nearest date first
        list.sort((a, b) => +new Date(a.date) - +new Date(b.date));
    }

    return list;
  }, [events, query, category, afterDate, freeOnly, sortBy]);

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      {/* Hero / Header */}
      <section className="bg-gradient-to-b from-emerald-700 to-emerald-600 text-white">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Browse & Book Events</h1>
          <p className="mt-3 text-white/90 max-w-2xl">
            Explore curated events across music, tech, business, sports, and more. Filter, sort, and book with a modern, delightful experience.
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="sticky top-0 z-10 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-emerald-900/10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="col-span-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, location..."
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white/90 placeholder:text-gray-500"
              />
            </div>

            <div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/90"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <input
                type="date"
                value={afterDate}
                onChange={(e) => setAfterDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/90"
              />
            </div>

            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/90"
              >
                <option value="popular">Nearest date</option>
                <option value="date">Soonest date</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-gray-200 bg-white/90">
              <input
                type="checkbox"
                checked={freeOnly}
                onChange={(e) => setFreeOnly(e.target.checked)}
                className="peer appearance-none h-5 w-5 border border-gray-300 rounded-md checked:bg-emerald-600 checked:border-emerald-600 relative"
                aria-label="Show free events only"
              />
              <span className="text-sm">Free only</span>
            </label>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="py-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">
              {loading ? "Loading…" : error ? "Error" : `${filtered.length} events`}
            </h2>
            <Link
              href="/events/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:opacity-95"
            >
              <AddRounded fontSize="small" />
              <span>Create event</span>
            </Link>
          </div>

          {error ? (
            <div className="rounded-2xl border border-red-200 p-6 text-center text-red-700">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-300/40 p-12 text-center">
              <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
                <SearchRounded />
              </div>
              <p className="text-emerald-700 font-medium">No events match your filters</p>
              <p className="text-sm text-emerald-700/80">Try clearing the date or switching category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((ev) => (
                <article
                  key={ev.id}
                  className="group rounded-2xl overflow-hidden border border-emerald-900/10 bg-white shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="relative h-44 overflow-hidden">
                    <Image
                      src={ev.banner_url || "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=1600&auto=format&fit=crop"}
                      alt={ev.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span className="absolute left-3 top-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-white/90 text-emerald-700 border border-emerald-200">
                      {ev.category || "General"}
                    </span>
                    {minPrice(ev) === 0 && (
                      <span className="absolute right-3 top-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-600 text-white">
                        Free
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="font-semibold text-lg leading-snug line-clamp-2">{ev.title}</h3>
                    <p className="mt-1 text-sm text-emerald-700">{formatLongDate(ev.date)}</p>
                    <p className="text-sm text-emerald-700/90">{ev.venue}</p>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="text-sm font-semibold">
                        {minPrice(ev) === 0 ? (
                          <span className="text-emerald-600">Free</span>
                        ) : (
                          <>
                            <span className="text-emerald-700">$</span>
                            <span className="text-emerald-700">{minPrice(ev)}</span>
                          </>
                        )}
                      </div>

                      <SignedIn>
                        <Link
                          href={`/events/${ev.id}`}
                          className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-green-700 text-white text-sm font-semibold shadow hover:opacity-95"
                        >
                          Book Now
                        </Link>
                      </SignedIn>
                      <SignedOut>
                        <SignInButton mode="modal" forceRedirectUrl={`/events/${ev.id}`}>
                          <button className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-green-700 text-white text-sm font-semibold shadow hover:opacity-95">Book Now</button>
                        </SignInButton>
                      </SignedOut>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

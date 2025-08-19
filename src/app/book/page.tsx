"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs";
import { AddRounded, SearchRounded } from "@mui/icons-material";
import Image from "next/image";

type EventItem = {
  id: string;
  name: string;
  date: string; // ISO
  location: string;
  category: "Music" | "Business" | "Technology" | "Sports" | "Religious" | "Online";
  price: number; // 0 = free
  image: string;
  popularity: number; // sorting aid
};

const MOCK_EVENTS: EventItem[] = [
  {
    id: "1",
    name: "Emerald Tech Summit",
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
    location: "Innovation Hall, Downtown",
    category: "Technology",
    price: 149,
    image:
      "https://images.unsplash.com/photo-1518779578993-ec3579fee39f?q=80&w=1600&auto=format&fit=crop",
    popularity: 95,
  },
  {
    id: "2",
    name: "City Lights Music Fest",
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString(),
    location: "Riverside Arena",
    category: "Music",
    price: 89,
    image:
      "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=1600&auto=format&fit=crop",
    popularity: 98,
  },
  {
    id: "3",
    name: "Weekend 5K & Family Run",
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 21).toISOString(),
    location: "Central Park",
    category: "Sports",
    price: 0,
    image:
      "https://images.unsplash.com/photo-1502810190503-8303352d0dd1?q=80&w=1600&auto=format&fit=crop",
    popularity: 70,
  },
  {
    id: "4",
    name: "Startup Founders Workshop",
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 10).toISOString(),
    location: "Commerce Center",
    category: "Business",
    price: 59,
    image:
      "https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=1600&auto=format&fit=crop",
    popularity: 85,
  },
  {
    id: "5",
    name: "Mindfulness & Faith Conference",
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 28).toISOString(),
    location: "Unity Auditorium",
    category: "Religious",
    price: 20,
    image:
      "https://images.unsplash.com/photo-1478144592103-25e218a04891?q=80&w=1600&auto=format&fit=crop",
    popularity: 62,
  },
  {
    id: "6",
    name: "Remote Teams Masterclass",
    date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4).toISOString(),
    location: "Online • Zoom",
    category: "Online",
    price: 35,
    image:
      "https://images.unsplash.com/photo-1587613991181-3a7b1e586a45?q=80&w=1600&auto=format&fit=crop",
    popularity: 77,
  },
];

const CATEGORIES = ["All", "Music", "Business", "Technology", "Sports", "Religious", "Online"] as const;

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

export default function BookPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [afterDate, setAfterDate] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("popular");

  const filtered = useMemo(() => {
    let list = [...MOCK_EVENTS];

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((e) =>
        [e.name, e.location, e.category].some((v) => String(v).toLowerCase().includes(q))
      );
    }

    if (category !== "All") {
      list = list.filter((e) => e.category === category);
    }

    if (afterDate) {
      const cutoff = new Date(afterDate).getTime();
      list = list.filter((e) => new Date(e.date).getTime() >= cutoff);
    }

    if (freeOnly) list = list.filter((e) => e.price === 0);

    switch (sortBy) {
      case "date":
        list.sort((a, b) => +new Date(a.date) - +new Date(b.date));
        break;
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      default:
        list.sort((a, b) => b.popularity - a.popularity);
    }

    return list;
  }, [query, category, afterDate, freeOnly, sortBy]);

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
      <section className="sticky top-0 z-10 bg-white/80 dark:bg-neutral-900/70 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-emerald-900/10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="col-span-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, location..."
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/90 dark:bg-neutral-900/80 placeholder:text-gray-500"
              />
            </div>

            <div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/90 dark:bg-neutral-900/80"
              >
                {CATEGORIES.map((c) => (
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
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/90 dark:bg-neutral-900/80"
              />
            </div>

            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/90 dark:bg-neutral-900/80"
              >
                <option value="popular">Most popular</option>
                <option value="date">Soonest date</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/90 dark:bg-neutral-900/80">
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
            <h2 className="text-xl font-semibold">{filtered.length} events</h2>
            <Link
              href="/events/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:opacity-95"
            >
              <AddRounded fontSize="small" />
              <span>Create event</span>
            </Link>
          </div>

          {filtered.length === 0 ? (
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
                  className="group rounded-2xl overflow-hidden border border-emerald-900/10 bg-white dark:bg-neutral-900/80 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="relative h-44 overflow-hidden">
                    <Image
                      src={ev.image}
                      alt={ev.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span className="absolute left-3 top-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-white/90 text-emerald-700 border border-emerald-200">
                      {ev.category}
                    </span>
                    {ev.price === 0 && (
                      <span className="absolute right-3 top-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-600 text-white">
                        Free
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="font-semibold text-lg leading-snug line-clamp-2">{ev.name}</h3>
                    <p className="mt-1 text-sm text-emerald-700">{formatLongDate(ev.date)}</p>
                    <p className="text-sm text-emerald-700/90">{ev.location}</p>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="text-sm font-semibold">
                        {ev.price === 0 ? (
                          <span className="text-emerald-600">Free</span>
                        ) : (
                          <>
                            <span className="text-emerald-700">${""}</span>
                            <span className="text-emerald-700">{ev.price}</span>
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
                        <SignInButton mode="modal" redirectUrl={`/events/${ev.id}`}>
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

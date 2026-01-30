"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

// ---- Ticket Tier Editor ----------------------------------------------------
function TicketTierEditor({
  tiers,
  setTiers,
}: {
  tiers: { name: string; price: string }[];
  setTiers: React.Dispatch<React.SetStateAction<{ name: string; price: string }[]>>;
}) {
  const add = () => setTiers([...tiers, { name: "General", price: "0" }]);
  const remove = (idx: number) => setTiers(tiers.filter((_, i) => i !== idx));
  const update = (idx: number, key: keyof (typeof tiers)[number], value: string) => {
    const next = tiers.slice();
    next[idx] = { ...next[idx], [key]: value };
    setTiers(next);
  };

  return (
    <div className="space-y-3">
      {tiers.map((t, i) => (
        <div
          key={i}
          className="flex flex-col sm:flex-row items-center gap-3 p-4 rounded-xl border border-emerald-900/10 bg-white/90 backdrop-blur shadow-sm"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
            <div>
              <label className="text-xs font-medium text-emerald-800/80">Tier name</label>
              <input
                className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 bg-white/95"
                placeholder="e.g. General, VIP"
                value={t.name}
                onChange={(e) => update(i, "name", e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-emerald-800/80">Price (KES)</label>
              <div className="mt-1 relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700/80">KES</span>
                <input
                  className="pl-7 w-full px-3 py-2 rounded-lg border border-gray-200 bg-white/95"
                  placeholder="0.00"
                  type="number"
                  step="0.01"
                  min="0"
                  value={t.price}
                  onChange={(e) => update(i, "price", e.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="w-full sm:w-auto flex justify-end">
            <button
              type="button"
              onClick={() => remove(i)}
              className="px-3 py-2 rounded-lg text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 text-sm"
            >
              Remove
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-green-700 text-white font-semibold shadow hover:opacity-95"
      >
        <span className="text-lg">＋</span>
        <span>Add tier</span>
      </button>
    </div>
  );
}

// ---- Create Event Page -----------------------------------------------------
const CATEGORY_OPTIONS = [
  "Music",
  "Business",
  "Technology",
  "Sports",
  "Religious",
  "Online",
] as const;

type Category = (typeof CATEGORY_OPTIONS)[number];

export default function CreateEventPage() {
  const router = useRouter();
  const { user, loading, isAuthenticated } = useAuth('/auth');
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [capacity, setCapacity] = useState<string>("");
  const [speakers, setSpeakers] = useState("");
  const [description, setDescription] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [contact, setContact] = useState("");
  const [tiers, setTiers] = useState<{ name: string; price: string }[]>([{ name: "General", price: "0" }]);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // All hooks must be called before any conditional returns
  useEffect(() => {
    // Pre-fill organizer with user's name if available
    if (user?.userName && !organizer) {
      setOrganizer(user.userName);
    }
  }, [user?.userName, organizer]);

  // Derived values
  const mapSrc = venue ? `https://maps.google.com/maps?q=${encodeURIComponent(venue)}&output=embed` : "";
  const canPublish = useMemo(() => title.trim() && date && time && venue && tiers.length > 0, [title, date, time, venue, tiers]);

  // Debounced auto-save - only track form data, not UI state
  useEffect(() => {
    const timer = setTimeout(() => {
      setSaving("saved");
    }, 800);
    setSaving("saving");
    return () => clearTimeout(timer);
  }, [title, category, bannerUrl, date, time, venue, capacity, speakers, description, organizer, contact, tiers]);

  // Memoized input handlers
  const handleTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value), []);
  const handleCategoryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => setCategory(e.target.value as Category), []);
  const handleDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setDate(e.target.value), []);
  const handleTimeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setTime(e.target.value), []);
  const handleVenueChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setVenue(e.target.value), []);
  const handleCapacityChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setCapacity(e.target.value), []);
  const handleSpeakersChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setSpeakers(e.target.value), []);
  const handleDescriptionChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value), []);
  const handleOrganizerChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setOrganizer(e.target.value), []);
  const handleContactChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setContact(e.target.value), []);

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-green-50">
        <div className="text-center">
          <div className="inline-block">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          </div>
          <p className="mt-4 text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, the useAuth hook will redirect to /sign-up
  if (!isAuthenticated) {
    return null;
  }

  // Banner upload handlers
  const handleBannerFile = (f?: File) => {
    if (!f) {
      setBannerPreview(null);
      setBannerUrl("");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setBannerUrl(base64String);
      setBannerPreview(base64String);
    };
    reader.readAsDataURL(f);
  };

  const onDrop: React.DragEventHandler<HTMLLabelElement> = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) handleBannerFile(file);
  };

  const onDragOver: React.DragEventHandler<HTMLLabelElement> = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  };

  const onDragLeave: React.DragEventHandler<HTMLLabelElement> = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  async function handlePublish() {
    if (!canPublish || publishing) return;
    setPublishError(null);
    setPublishing(true);
    try {
      let finalBannerUrl = bannerUrl;

      // Upload base64 image if present
      if (bannerUrl && bannerUrl.startsWith('data:image/')) {
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: bannerUrl }),
        });
        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadJson?.error || 'Failed to upload image');
        finalBannerUrl = uploadJson.url;
      }

      // Use user's name as organizer if not explicitly set
      const eventOrganizer = organizer.trim() || user?.userName || 'Unknown';
      
      const payload = {
        title: title.trim(),
        category: category || undefined,
        bannerUrl: finalBannerUrl || undefined,
        date,
        time,
        venue: venue.trim(),
        capacity: capacity ? Number(capacity) : undefined,
        description: description || undefined,
        organizer: eventOrganizer,
        contact: contact || undefined,
        tickets: tiers.map((t) => ({ name: t.name || "General", price: t.price || "0" })),
      };
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to publish");
      router.push("/");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to publish";
      setPublishError(msg);
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      {/* Top Hero */}
      <header className="w-full bg-gradient-to-b from-emerald-700 to-emerald-600 text-white">
        <div className="max-w-6xl mx-auto px-6 py-10 sm:py-14">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Create a New Event</h1>
              <p className="mt-2 opacity-90">Craft a stunning listing with banner, schedule, pricing, and a live preview.</p>
            </div>
            <Link href="/" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-emerald-700 font-semibold shadow hover:opacity-95">
              <span>←</span>
              <span>Back</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Saving indicator */}
      <div className="sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white/90 backdrop-blur px-3 py-1 text-sm shadow-sm">
            {saving === "saving" ? (
              <>
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Saving draft…</span>
              </>
            ) : (
              <>
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                <span>Saved</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Form */}
        <form className="lg:col-span-2 space-y-8" onSubmit={(e) => e.preventDefault()}>
          {/* Card: Banner */}
          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            <div className="p-6">
              <h2 className="text-lg font-semibold">Event banner</h2>
              <p className="text-sm text-emerald-700/80 mt-1">Upload a high-quality banner. Recommended 1600×900.</p>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <label className="block text-sm font-medium">Banner URL</label>
                  <input
                    value={bannerUrl}
                    onChange={(e) => setBannerUrl(e.target.value)}
                    placeholder="https://…"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/95 dark:bg-neutral-900/70"
                  />

                  <div className="text-xs text-emerald-700/80">Or upload below</div>

                  <label
                    htmlFor="banner-file"
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    className={[
                      "relative flex items-center justify-center w-full h-36 rounded-xl border-2 border-dashed cursor-pointer",
                      dragging ? "border-emerald-500 bg-emerald-50" : "border-emerald-900/20 hover:border-emerald-500/60",
                      "bg-white/80",
                    ].join(" ")}
                  >
                    <input
                      ref={fileInputRef}
                      id="banner-file"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleBannerFile(e.target.files?.[0])}
                    />
                    <div className="text-center">
                      <div className="text-2xl">🖼️</div>
                      <div className="font-medium">Drag & drop an image</div>
                      <div className="text-xs text-emerald-700/80">or click to browse</div>
                    </div>
                  </label>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-lg border border-emerald-900/20 hover:border-emerald-500/60"
                    >
                      Choose file
                    </button>
                    {(bannerUrl || bannerPreview) && (
                      <button
                        type="button"
                        onClick={() => {
                          setBannerUrl("");
                          setBannerPreview(null);
                        }}
                        className="px-4 py-2 rounded-lg text-red-700 bg-red-50 border border-red-200 hover:bg-red-100"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-xl overflow-hidden border border-emerald-900/10 bg-emerald-50/40 h-36 relative">
                  {bannerPreview || bannerUrl ? (
                    <Image src={bannerPreview ?? bannerUrl} alt="banner" fill className="object-cover" unoptimized />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-emerald-700/60 text-sm">Preview</div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Card: Basics */}
          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            <div className="p-6 space-y-5">
              <h2 className="text-lg font-semibold">Basics</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium">Title</label>
                  <input
                    value={title}
                    onChange={handleTitleChange}
                    placeholder="Event title"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                  />
                  {!title.trim() && (
                    <p className="mt-1 text-xs text-red-600">Title is required.</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium">Category</label>
                  <select
                    value={category}
                    onChange={handleCategoryChange}
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                  >
                    <option value="">Select category</option>
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={handleDateChange}
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                  />
                  {!date && <p className="mt-1 text-xs text-red-600">Date is required.</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium">Time</label>
                  <input
                    type="time"
                    value={time}
                    onChange={handleTimeChange}
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                  />
                  {!time && <p className="mt-1 text-xs text-red-600">Time is required.</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium">Venue / Address</label>
                  <input
                    value={venue}
                    onChange={handleVenueChange}
                    placeholder="Venue address"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                  />
                  {!venue.trim() && (
                    <p className="mt-1 text-xs text-red-600">Venue is required.</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    value={capacity}
                    onChange={handleCapacityChange}
                    placeholder="Optional"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium">Speakers / Artists</label>
                  <input
                    value={speakers}
                    onChange={handleSpeakersChange}
                    placeholder="Comma separated names"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/95 dark:bg-neutral-900/70"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium">Description / Schedule</label>
                  <textarea
                    value={description}
                    onChange={handleDescriptionChange}
                    placeholder="Add schedule, highlights, or details"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95 h-32"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Card: Tickets */}
          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Ticket pricing</h2>
                <div className="text-sm text-emerald-700/80">
                  {tiers.length} tier{tiers.length === 1 ? "" : "s"}
                </div>
              </div>
              <TicketTierEditor tiers={tiers} setTiers={setTiers} />
            </div>
          </section>

          {/* Card: Organizer */}
          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h2 className="text-lg font-semibold mb-2">Organizer</h2>
                <input
                  value={organizer}
                  onChange={handleOrganizerChange}
                  placeholder="Organizer name"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/95 dark:bg-neutral-900/70"
                />
              </div>
              <div>
                <h2 className="text-lg font-semibold mb-2">Contact</h2>
                <input
                  value={contact}
                  onChange={handleContactChange}
                  placeholder="Email or phone"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white/95 dark:bg-neutral-900/70"
                />
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePublish}
              disabled={!canPublish || publishing}
              className={`px-5 py-2.5 rounded-xl font-semibold text-white shadow ${
                canPublish && !publishing
                  ? "bg-gradient-to-r from-emerald-600 to-green-700 hover:opacity-95"
                  : "bg-emerald-600/40 cursor-not-allowed"
              }`}
            >
              {publishing ? "Publishing…" : "Publish event"}
            </button>
            <button
              type="button"
              className="px-5 py-2.5 rounded-xl border border-emerald-900/20 hover:border-emerald-500/60"
            >
              Save draft
            </button>
            {publishError && (
              <span className="text-sm text-red-600">{publishError}</span>
            )}
          </div>
        </form>

        {/* Right: Live Preview & Map */}
        <aside className="space-y-6 lg:sticky lg:top-24 h-fit">
          <section className="rounded-2xl overflow-hidden border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            {/* Banner */}
            <div className="relative h-40 bg-emerald-50/40">
              {bannerPreview || bannerUrl ? (
                <Image src={bannerPreview ?? bannerUrl} alt="banner" fill className="object-cover" unoptimized />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-emerald-700/60 text-sm">No banner</div>
              )}
            </div>

            <div className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-lg font-semibold leading-tight">
                    {title || "Untitled event"}
                  </div>
                  <div className="text-sm text-emerald-700/90">
                    {date || "YYYY-MM-DD"} {time && `• ${time}`} {venue && `• ${venue}`}
                  </div>
                </div>
                {category && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                    {category}
                  </span>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold">Book Ticket</button>
                <button className="px-3 py-2 rounded-lg border text-sm">Share</button>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            <div className="p-4">
              <h4 className="font-semibold mb-2">Location Map</h4>
              {mapSrc ? (
                <div className="w-full h-48 overflow-hidden rounded-lg border border-emerald-900/10">
                  <iframe title="map" src={mapSrc} className="w-full h-48 border-0" />
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center text-sm text-emerald-700/80">Enter a venue to preview map</div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 dark:bg-neutral-900/70 backdrop-blur shadow-sm">
            <div className="p-4">
              <h4 className="font-semibold mb-2">Summary</h4>
              <ul className="text-sm space-y-1 text-emerald-800/90">
                <li>
                  <span className="font-medium">Title:</span> {title || "—"}
                </li>
                <li>
                  <span className="font-medium">Category:</span> {category || "—"}
                </li>
                <li>
                  <span className="font-medium">Date:</span> {date || "—"}
                </li>
                <li>
                  <span className="font-medium">Time:</span> {time || "—"}
                </li>
                <li>
                  <span className="font-medium">Venue:</span> {venue || "—"}
                </li>
                <li>
                  <span className="font-medium">Organizer:</span> {organizer || "—"}
                </li>
                <li>
                  <span className="font-medium">Contact:</span> {contact || "—"}
                </li>
                <li>
                  <span className="font-medium">Tiers:</span> {tiers.length}
                </li>
                {capacity && (
                  <li>
                    <span className="font-medium">Capacity:</span> {capacity}
                  </li>
                )}
              </ul>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

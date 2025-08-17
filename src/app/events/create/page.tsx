"use client";
import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";

function TicketTierEditor({
  tiers,
  setTiers,
}: {
  tiers: { name: string; price: string }[];
  setTiers: React.Dispatch<React.SetStateAction<{ name: string; price: string }[]>>;
}) {
  const update = (idx: number, key: string, value: string) => {
    const next = tiers.slice();
    next[idx] = { ...next[idx], [key]: value };
    setTiers(next);
  };
  const add = () => setTiers([...tiers, { name: "Regular", price: "0" }]);
  const remove = (idx: number) => setTiers(tiers.filter((_, i) => i !== idx));

  return (
    <div className="space-y-3">
      {tiers.map((t, i) => (
        <div key={i} className="flex items-center gap-3 p-3 border rounded-lg bg-white">
          <div className="flex-1">
            <input className="w-full px-3 py-2 rounded-md border" placeholder="Tier name (e.g. Regular)" value={t.name} onChange={(e) => update(i, "name", e.target.value)} />
            <input className="mt-2 w-40 px-3 py-2 rounded-md border" placeholder="Price" type="number" step="0.01" value={t.price} onChange={(e) => update(i, "price", e.target.value)} />
          </div>
          <button type="button" onClick={() => remove(i)} className="px-3 py-2 bg-red-50 text-red-600 rounded">Remove</button>
        </div>
      ))}
      <div>
        <button type="button" onClick={add} className="px-4 py-2 bg-emerald-600 text-white rounded-md">Add Tier</button>
      </div>
    </div>
  );
}

export default function CreateEventPage() {
  const [title, setTitle] = useState("");
  const [banner, setBanner] = useState("");
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [speakers, setSpeakers] = useState("");
  const [schedule, setSchedule] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [contact, setContact] = useState("");
  const [tiers, setTiers] = useState<{ name: string; price: string }[]>([]);
  const [preview, setPreview] = useState(false);
  const [reviews, setReviews] = useState<{ name: string; rating: number; text: string }[]>([]);
  const [newReview, setNewReview] = useState({ name: "", rating: 5, text: "" });

  const mapSrc = venue
    ? `https://maps.google.com/maps?q=${encodeURIComponent(venue)}&output=embed`
    : "";

  // handle file upload preview
  const handleBannerFile = (f?: File) => {
    if (!f) {
      setBannerPreview(null);
      return;
    }
    const url = URL.createObjectURL(f);
    setBannerPreview(url);
  };

  function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!newReview.name || !newReview.text) return;
    setReviews([...reviews, newReview]);
    setNewReview({ name: "", rating: 5, text: "" });
  }

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground] py-12">
      <div className="max-w-5xl mx-auto px-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Create Event</h1>
          <Link href="/" className="text-sm text-emerald-600 hover:underline">Back to home</Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <form className="lg:col-span-2 space-y-6" onSubmit={(e) => e.preventDefault()}>
            <div className="space-y-2">
              <label className="block text-sm font-medium mb-1">Event banner (URL or upload)</label>
              <input value={banner} onChange={(e) => setBanner(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 rounded-md border" />
              <div className="flex items-center gap-3">
                <input
                  id="banner-file"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleBannerFile(e.target.files ? e.target.files[0] : undefined)}
                  className="text-sm"
                />
                <button type="button" onClick={() => { setBanner(''); handleBannerFile(); }} className="text-sm text-neutral-500">Clear</button>
              </div>
              <div className="mt-2">
                <small className="text-xs text-neutral-500">Preview will appear in the event preview panel below.</small>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" className="w-full px-3 py-2 rounded border" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Time</label>
                <input value={time} onChange={(e) => setTime(e.target.value)} placeholder="Date & time" className="w-full px-3 py-2 rounded border" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Venue</label>
                <input value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Venue address" className="w-full px-3 py-2 rounded border" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Speakers / Artists</label>
              <input value={speakers} onChange={(e) => setSpeakers(e.target.value)} placeholder="Comma separated names" className="w-full px-3 py-2 rounded border" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Schedule / Description</label>
              <textarea value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="Add schedule or a long description" className="w-full px-3 py-2 rounded border h-28" />
            </div>

            <div>
              <h3 className="font-semibold mb-2">Ticket pricing tiers</h3>
              <TicketTierEditor tiers={tiers} setTiers={setTiers} />
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={() => setPreview(!preview)} className="px-4 py-2 rounded bg-emerald-600 text-white">{preview ? 'Hide Preview' : 'Preview Event'}</button>
              <button type="button" className="px-4 py-2 rounded border">Save draft (client-only)</button>
            </div>
          </form>

          <aside className="space-y-6 lg:sticky lg:top-24">
            <div className="p-4 rounded border">
              <h4 className="font-semibold mb-2">Organizer</h4>
              <input value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="Organizer name" className="w-full px-3 py-2 rounded border mb-2" />
              <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Contact email or phone" className="w-full px-3 py-2 rounded border" />
            </div>

            <div className="p-4 rounded border">
              <h4 className="font-semibold mb-2">Map</h4>
              {mapSrc ? (
                <div className="w-full h-40 overflow-hidden rounded">
                  <iframe title="map" src={mapSrc} className="w-full h-40 border-0" />
                </div>
              ) : (
                <div className="h-40 flex items-center justify-center text-sm text-emerald-600">Enter a venue to preview map</div>
              )}
            </div>

            <div className="p-4 rounded border bg-white">
              <h4 className="font-semibold mb-3">Live Preview</h4>
              <div className="space-y-3">
                <div className="w-full h-40 bg-gray-100 rounded overflow-hidden">
                  {(bannerPreview || banner) ? (
                    <div className="w-full h-40 relative">
                      <Image src={bannerPreview ?? banner} alt="banner" fill className="object-cover" unoptimized />
                    </div>
                  ) : (
                    <div className="w-full h-40 flex items-center justify-center text-neutral-400">No banner</div>
                  )}
                </div>
                <div>
                  <div className="text-lg font-semibold">{title || 'Untitled event'}</div>
                  <div className="text-sm text-emerald-600">{time} • {venue}</div>
                </div>
                <div className="flex gap-2">
                  <button className="flex-1 px-3 py-2 rounded bg-emerald-600 text-white">Book Ticket</button>
                  <button className="px-3 py-2 rounded border">Share</button>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {preview && (
          <div className="mt-12 p-6 rounded-lg border bg-white">
            <div className="mb-4">
              {banner ? (
                <div className="w-full h-48 relative rounded overflow-hidden">
                  <Image src={banner} alt="banner" fill className="object-cover" unoptimized />
                </div>
              ) : (
                <div className="w-full h-48 bg-gray-100 rounded flex items-center justify-center text-gray-400">No banner</div>
              )}
            </div>

            <h2 className="text-2xl font-bold mb-2">{title || 'Untitled event'}</h2>
            <div className="text-sm text-emerald-600 mb-4">{time} • {venue}</div>

            <div className="mb-6">
              <h3 className="font-semibold">About</h3>
              <p className="text-sm mt-2 whitespace-pre-wrap">{schedule || 'No description provided.'}</p>
            </div>

            <div className="mb-6">
              <h3 className="font-semibold">Organizer</h3>
              <p className="text-sm">{organizer || 'No organizer provided.'} {contact && (<span className="text-sm">• {contact}</span>)}</p>
            </div>

            <div className="mb-6">
              <h3 className="font-semibold">Tickets</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                {tiers.length === 0 && <div className="text-sm text-emerald-600">No ticket tiers defined.</div>}
                {tiers.map((t, i) => (
                  <div key={i} className="p-3 border rounded">
                    <div className="font-medium">{t.name || 'Tier'}</div>
                    <div className="text-sm text-emerald-600">{t.price ? `$${t.price}` : 'Free / not set'}</div>
                    <div className="mt-3">
                      <button className="px-3 py-2 rounded bg-emerald-600 text-white">Book Ticket</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-6 flex gap-3">
              <button className="px-4 py-2 rounded bg-emerald-600 text-white">Share on Facebook</button>
              <button className="px-4 py-2 rounded bg-emerald-600 text-white">Share on Twitter</button>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Reviews</h3>
              {reviews.length === 0 ? (
                <div className="text-sm text-emerald-600 mb-3">No reviews yet.</div>
              ) : (
                <ul className="space-y-3 mb-3">
                  {reviews.map((r, i) => (
                    <li key={i} className="p-3 border rounded">
                      <div className="font-medium">{r.name} • {r.rating}/5</div>
                      <div className="text-sm mt-1">{r.text}</div>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={submitReview} className="mt-3 space-y-2">
                <input className="w-full px-3 py-2 rounded border" placeholder="Your name" value={newReview.name} onChange={(e) => setNewReview({ ...newReview, name: e.target.value })} />
                <select value={newReview.rating} onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })} className="px-3 py-2 rounded border">
                  {[5,4,3,2,1].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
                <textarea className="w-full px-3 py-2 rounded border" placeholder="Review" value={newReview.text} onChange={(e) => setNewReview({ ...newReview, text: e.target.value })} />
                <div className="flex gap-2">
                  <button type="submit" className="px-3 py-2 bg-emerald-600 text-white rounded">Submit review</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

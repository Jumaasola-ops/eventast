// Simple in-memory data layer for events and bookings.
// This can be swapped for a real database later (e.g., Prisma + Postgres).

export type TicketTier = { name: string; price: number };

export type Event = {
  id: string;
  title: string;
  date: string; // ISO date
  time?: string;
  venue: string;
  category?: string;
  bannerUrl?: string;
  description?: string;
  organizer?: string;
  contact?: string;
  capacity?: number;
  tickets: TicketTier[]; // at least one tier
  createdAt: string;
  updatedAt: string;
};

export type Booking = {
  id: string;
  eventId: string;
  userEmail: string;
  userName?: string;
  tier: string; // tier name
  price: number;
  quantity: number;
  total: number;
  code: string; // ticket code
  createdAt: string;
};

export type EventInput = Omit<Event, "id" | "createdAt" | "updatedAt">;
export type EventPatch = Partial<Omit<Event, "id" | "createdAt" | "updatedAt">>;

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

// Ensure global singleton store across hot reloads without using `any`
declare global {
  var __EVENT_AST_STORE__: { events: Event[]; bookings: Booking[] } | undefined;
}

if (!globalThis.__EVENT_AST_STORE__) {
  globalThis.__EVENT_AST_STORE__ = { events: [], bookings: [] };
}

const store = globalThis.__EVENT_AST_STORE__!;

export function listEvents() {
  return store.events.slice().sort((a, b) => (a.date > b.date ? 1 : -1));
}

export function getEvent(id: string) {
  return store.events.find((e) => e.id === id) || null;
}

export function createEvent(input: EventInput) {
  const now = new Date().toISOString();
  const e: Event = {
    id: uid("evt"),
    createdAt: now,
    updatedAt: now,
    ...input,
  };
  store.events.push(e);
  return e;
}

export function updateEvent(id: string, patch: EventPatch) {
  const e = getEvent(id);
  if (!e) return null;
  Object.assign(e, patch, { updatedAt: new Date().toISOString() });
  return e;
}

export function deleteEvent(id: string) {
  const idx = store.events.findIndex((e) => e.id === id);
  if (idx >= 0) store.events.splice(idx, 1);
  return idx >= 0;
}

export function listBookings(eventId?: string) {
  return store.bookings.filter((b) => (eventId ? b.eventId === eventId : true));
}

export function createBooking(params: {
  eventId: string;
  userEmail: string;
  userName?: string;
  tier: string;
  price: number;
  quantity: number;
}) {
  const { eventId, userEmail, userName, tier, price, quantity } = params;
  const total = Math.max(0, Math.round(price * quantity * 100)) / 100;
  const code = uid("tkt").toUpperCase();
  const booking: Booking = {
    id: uid("bkg"),
    eventId,
    userEmail,
    userName,
    tier,
    price,
    quantity,
    total,
    code,
    createdAt: new Date().toISOString(),
  };
  store.bookings.push(booking);
  return booking;
}

export function getBookingByCode(code: string) {
  const b = store.bookings.find((x) => x.code === code) || null;
  return b;
}

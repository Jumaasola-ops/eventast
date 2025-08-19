import { NextRequest, NextResponse } from 'next/server';
import { listEvents as listMemoryEvents, createEvent as createMemoryEvent } from '../../../lib/db';
import { supabase, supabaseAdmin, ensureBaseTables, ensurePerEventTables } from '../../../lib/supabase';

export async function GET() {
  // Prefer Supabase if configured; fallback to in-memory store.
  if (supabase) {
    try {
      await ensureBaseTables();
      const { data, error } = await supabase.from('events').select('*').order('date', { ascending: true });
      if (error) throw error;
      return NextResponse.json({ events: data ?? [] });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch events';
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
  const events = listMemoryEvents();
  return NextResponse.json({ events });
}

export async function POST(req: NextRequest) {
  try {
    type TicketInput = { name: string; price: number | string };
    type IncomingBody = {
      title?: string;
      date?: string;
      time?: string;
      venue?: string;
      category?: string;
      bannerUrl?: string;
      description?: string;
      organizer?: string;
      contact?: string;
      capacity?: number;
      tickets?: TicketInput[];
    };

    const body = (await req.json()) as IncomingBody;
    const { title, date, time, venue, category, bannerUrl, description, organizer, contact, capacity } = body || {};
    const tickets: TicketInput[] = Array.isArray(body?.tickets) ? body.tickets! : [];
    if (!title || !date || !venue || tickets.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (supabaseAdmin || supabase) {
      await ensureBaseTables();
      const client = supabaseAdmin ?? supabase!;
      const payload = {
        title,
        date,
        time: time ?? null,
        venue,
        category: category ?? null,
        banner_url: bannerUrl ?? null,
        description: description ?? null,
        organizer: organizer ?? null,
        contact: contact ?? null,
        capacity: capacity ?? null,
        tickets: tickets.map((t) => ({ name: String(t.name), price: Number(t.price ?? 0) })),
      };
      const { data, error } = await client.from('events').insert(payload).select('*').single();
      if (error) throw error;
      const eventId = String((data as Record<string, unknown>).id as string);
      await ensurePerEventTables(eventId);
      return NextResponse.json({ event: data }, { status: 201 });
    }

    // Fallback: in-memory store if Supabase not configured
    const mem = createMemoryEvent({
      title,
      date,
      time,
      venue,
      category,
      bannerUrl,
      description,
      organizer,
      contact,
      capacity,
      tickets: tickets.map((t) => ({ name: String(t.name), price: Number(t.price ?? 0) })),
    });
    return NextResponse.json({ event: mem }, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to create event';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

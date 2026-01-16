import { NextRequest, NextResponse } from 'next/server';
import { listEvents as listMemoryEvents, createEvent as createMemoryEvent } from '@/lib/db';
import { supabase, supabaseAdmin, ensureBaseTables, ensurePerEventTables } from '@/lib/supabase';

export async function GET() {
  // Prefer Supabase if configured; fallback to in-memory store.
  if (supabase) {
    try {
      await ensureBaseTables();
      const { data, error } = await supabase.from('events').select('*').order('date', { ascending: true });
      if (error) throw error;
      
      // Sanitize tickets field to ensure valid JSON for each event
      const events = (data ?? []).map((event: any) => ({
        ...event,
        tickets: Array.isArray(event.tickets) ? event.tickets : (typeof event.tickets === 'string' ? JSON.parse(event.tickets) : [])
      }));
      
      return NextResponse.json({ events });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch events';
      console.error('[GET /backend/events] Supabase error:', message);
      console.log('[GET /backend/events] Falling back to in-memory store');
      // Fallback to in-memory if Supabase fails
      return NextResponse.json({ events: listMemoryEvents() });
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
      console.log('[POST /backend/events] Base tables ensured');
      const client = supabaseAdmin ?? supabase!;
      
      // Validate and sanitize tickets
      const sanitizedTickets = tickets.map((t) => {
        const price = Number(t.price ?? 0);
        if (isNaN(price) || price < 0) {
          throw new Error(`Invalid price for ticket "${t.name}": ${t.price}`);
        }
        return { name: String(t.name).trim(), price };
      });
      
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
        tickets: sanitizedTickets,
      };
      console.log('[POST /backend/events] Creating event with payload:', { title, date, venue, organizer });
      const { data, error } = await client.from('events').insert(payload).select('*').single();
      if (error) {
        console.error('[POST /backend/events] Supabase error:', error);
        throw error;
      }
      console.log('[POST /backend/events] Event created in Supabase:', data);
      const eventId = String((data as Record<string, unknown>).id as string);
      await ensurePerEventTables(eventId);
      console.log('[POST /backend/events] Per-event tables ensured for:', eventId);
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

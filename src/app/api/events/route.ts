import { NextRequest, NextResponse } from 'next/server';
import { listEvents as listMemoryEvents, createEvent as createMemoryEvent } from '@/lib/db';
import { supabase, supabaseAdmin } from '@/lib/supabase';

export async function GET() {
  // Prefer Supabase if configured; fallback to in-memory store.
  if (supabase) {
    try {
      const { data, error } = await supabase.from('events').select('*').order('date', { ascending: true });
      if (error) {
        console.error('[GET /api/events] Supabase error:', error.message, error.details);
        throw error;
      }
      return NextResponse.json({ events: data ?? [] });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch events';
      console.error('[GET /api/events] Error:', message);
      console.log('[GET /api/events] Falling back to in-memory store');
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
      return NextResponse.json({ error: 'Missing required fields: title, date, venue, and at least one ticket tier' }, { status: 400 });
    }

    // Use Supabase client if available
    if (supabaseAdmin || supabase) {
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
      if (error) {
        console.error('[POST /api/events] Error:', error);
        // Fallback to in-memory if Supabase fails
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
      }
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
    console.error('[POST /api/events] Error:', message, e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

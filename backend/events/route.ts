import { NextRequest, NextResponse } from 'next/server';
import { listEvents as listMemoryEvents, createEvent as createMemoryEvent } from '@/lib/db';
import { supabaseAdmin, ensureBaseTables } from '@/lib/supabase';

export async function GET() {
  try {
    if (!supabaseAdmin) {
      console.log('[GET /backend/events] Supabase not configured, using in-memory store');
      return NextResponse.json({ events: listMemoryEvents() });
    }

    await ensureBaseTables();

    const { data: events, error } = await supabaseAdmin
      .from('events')
      .select('*')
      .order('date', { ascending: true });

    if (error) {
      console.error('[GET /backend/events] Supabase query error:', error);
      return NextResponse.json({ events: listMemoryEvents() });
    }

    // Sanitize tickets field to ensure valid JSON for each event
    const sanitized = (events || []).map((event: any) => ({
      ...event,
      tickets: Array.isArray(event.tickets) ? event.tickets : (typeof event.tickets === 'string' ? JSON.parse(event.tickets) : [])
    }));

    return NextResponse.json({ events: sanitized });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to fetch events';
    console.error('[GET /backend/events] Error:', message);
    return NextResponse.json({ events: listMemoryEvents() });
  }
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
      organizerId?: string;
      contact?: string;
      capacity?: number;
      tickets?: TicketInput[];
    };

    const body = (await req.json()) as IncomingBody;
    const { title, date, time, venue, category, bannerUrl, description, organizer, organizerId, contact, capacity } = body || {};
    const tickets: TicketInput[] = Array.isArray(body?.tickets) ? body.tickets! : [];

    if (!title || !date || !venue || tickets.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!supabaseAdmin) {
      console.log('[POST /backend/events] Supabase not configured, using in-memory store');
      const mem = createMemoryEvent({
        title, date, time, venue, category, bannerUrl, description, organizer, contact, capacity,
        tickets: tickets.map((t) => ({ name: String(t.name), price: Number(t.price ?? 0) })),
      });
      return NextResponse.json({ event: mem }, { status: 201 });
    }

    await ensureBaseTables();

    // Validate and sanitize tickets
    const sanitizedTickets = tickets.map((t) => {
      const price = Number(t.price ?? 0);
      if (isNaN(price) || price < 0) {
        throw new Error(`Invalid price for ticket "${t.name}": ${t.price}`);
      }
      return { name: String(t.name).trim(), price };
    });

    const { data: eventData, error } = await supabaseAdmin
      .from('events')
      .insert([{
        title,
        date,
        time: time ?? null,
        venue,
        category: category ?? null,
        banner_url: bannerUrl ?? null,
        description: description ?? null,
        organizer: organizer ?? null,
        organizer_id: organizerId ?? null,
        contact: contact ?? null,
        capacity: capacity ?? null,
        tickets: sanitizedTickets,
      }])
      .select();

    if (error) {
      console.error('[POST /backend/events] Insert error:', error);
      throw new Error(error.message);
    }

    const event = eventData?.[0];
    console.log('[POST /backend/events] Event created:', { id: event?.id, title });

    return NextResponse.json({ event }, { status: 201 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to create event';
    console.error('[POST /backend/events] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

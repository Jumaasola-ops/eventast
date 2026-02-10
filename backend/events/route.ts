import { NextRequest, NextResponse } from 'next/server';
import { listEvents as listMemoryEvents, createEvent as createMemoryEvent } from '@/lib/db';
import { ensureBaseTables, ensurePerEventTables, getPg } from '@/lib/supabase';

export async function GET() {
  // Prefer Postgres if configured; fallback to in-memory store.
  const pg = getPg();
  if (pg) {
    try {
      await ensureBaseTables();
      const client = await pg.connect();
      try {
        const result = await client.query('SELECT * FROM events ORDER BY date ASC');
        
        // Sanitize tickets field to ensure valid JSON for each event
        const events = result.rows.map((event: any) => ({
          ...event,
          tickets: Array.isArray(event.tickets) ? event.tickets : (typeof event.tickets === 'string' ? JSON.parse(event.tickets) : [])
        }));
        
        return NextResponse.json({ events });
      } finally {
        client.release();
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch events';
      console.error('[GET /api/events] Database error:', message);
      console.log('[GET /api/events] Falling back to in-memory store');
      // Fallback to in-memory if Postgres fails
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

    const pg = getPg();
    if (pg) {
      await ensureBaseTables();
      console.log('[POST /api/events] Base tables ensured');
      
      // Validate and sanitize tickets
      const sanitizedTickets = tickets.map((t) => {
        const price = Number(t.price ?? 0);
        if (isNaN(price) || price < 0) {
          throw new Error(`Invalid price for ticket "${t.name}": ${t.price}`);
        }
        return { name: String(t.name).trim(), price };
      });
      
      const client = await pg.connect();
      try {
        const result = await client.query(
          `INSERT INTO events (title, date, time, venue, category, banner_url, description, organizer, contact, capacity, tickets)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           RETURNING *`,
          [
            title,
            date,
            time ?? null,
            venue,
            category ?? null,
            bannerUrl ?? null,
            description ?? null,
            organizer ?? null,
            contact ?? null,
            capacity ?? null,
            JSON.stringify(sanitizedTickets)
          ]
        );
        
        const data = result.rows[0];
        console.log('[POST /api/events] Event created:', { id: data.id, title });
        const eventId = String(data.id);
        await ensurePerEventTables(eventId);
        console.log('[POST /api/events] Per-event tables ensured for:', eventId);
        return NextResponse.json({ event: data }, { status: 201 });
      } finally {
        client.release();
      }
    }

    // Fallback: in-memory store if Postgres not configured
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

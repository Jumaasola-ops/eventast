import { NextRequest, NextResponse } from 'next/server';
import { listEvents as listMemoryEvents, createEvent as createMemoryEvent } from '@/lib/db';
import { supabase, supabaseAdmin, ensureBaseTables, ensurePerEventTables } from '@/lib/supabase';
import { verifyToken } from '@/lib/jwt';
import { cachedQuery, clearCachePattern } from '@/lib/cache';

export async function GET() {
  // Use cache for events list (10-minute TTL)
  const client = supabaseAdmin || supabase;
  if (client) {
    try {
      console.log('[GET /api/events] Fetching from Supabase...');
      const events = await cachedQuery(
        'events:list',
        [],
        async () => {
          const { data, error } = await client.from('events').select('*').order('date', { ascending: true });
          if (error) {
            console.error('[GET /api/events] Supabase error:', error.message, error.details);
            throw error;
          }
          // Sanitize tickets field to ensure valid JSON for each event
          return (data ?? []).map((event: any) => {
            try {
              return {
                ...event,
                tickets: Array.isArray(event.tickets) 
                  ? event.tickets 
                  : (typeof event.tickets === 'string' ? JSON.parse(event.tickets) : [])
              };
            } catch (e) {
              console.error('[GET /api/events] Error sanitizing event:', event.id, e);
              return { ...event, tickets: [] };
            }
          });
        },
        10 * 60 * 1000 // 10-minute cache TTL
      );
      console.log('[GET /api/events] Returning', events.length, 'events from cache');
      return NextResponse.json({ events });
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
    // Get user from auth token
    const token = req.cookies.get('auth_token')?.value;

    if (!token) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);

    if (!payload || !payload.userId) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const organizerId = payload.userId;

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
      try {
        await ensureBaseTables();
        console.log('[POST /api/events] Base tables ensured');
      } catch (e) {
        console.error('[POST /api/events] Error ensuring base tables:', e);
      }
      const client = supabaseAdmin ?? supabase!;
      // generate slug from title
      const slug = String(title || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

      const eventPayload = {
        title,
        slug: slug || null,
        date,
        time: time ?? null,
        venue,
        category: category ?? null,
        banner_url: bannerUrl ?? null,
        description: description ?? null,
        organizer: organizer ?? null,
        contact: contact ?? null,
        capacity: capacity ?? null,
        organizer_id: organizerId,
        tickets: tickets.map((t) => ({ name: String(t.name), price: Number(t.price ?? 0) })),
      };
      
      console.log('[POST /api/events] Creating event in Supabase:', { title, date, venue, organizer, organizerId });
      const { data, error } = await client.from('events').insert(eventPayload).select('*').single();
      if (error) {
        console.error('[POST /api/events] Supabase error:', error);
        console.log('[POST /api/events] Falling back to in-memory store');
        // Fallback to in-memory if Supabase fails
        const mem = createMemoryEvent({
          title,
          slug: slug || undefined,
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
      console.log('[POST /api/events] Event created in Supabase:', data);
      
      // Clear events cache after creating new event
      clearCachePattern('events');
      
      try {
        const eventId = String((data as Record<string, unknown>).id as string);
        await ensurePerEventTables(eventId);
        console.log('[POST /api/events] Per-event tables ensured for:', eventId);
      } catch (e) {
        console.error('[POST /api/events] Error ensuring per-event tables:', e);
      }
      return NextResponse.json({ event: data }, { status: 201 });
    }

    // Fallback: in-memory store if Supabase not configured
    const memSlug = String(title || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

    const mem = createMemoryEvent({
      title,
      slug: memSlug || undefined,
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

import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent } from '@/lib/db';
import { ensureBaseTables, supabaseAdmin } from '@/lib/supabase';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
    }

    // Try Supabase first
    if (supabaseAdmin) {
      try {
        await ensureBaseTables();
        const { data: events, error } = await supabaseAdmin
          .from('events')
          .select('*')
          .eq('id', id);

        if (!error && events && events.length > 0) {
          const data = events[0];
          // Sanitize tickets field to ensure valid JSON
          const event = {
            ...data,
            tickets: Array.isArray(data.tickets) ? data.tickets : (typeof data.tickets === 'string' ? JSON.parse(data.tickets) : [])
          };
          return NextResponse.json({ event });
        }

        if (error) {
          const message = error instanceof Error ? error.message : 'Database error';
          console.error('[GET /backend/events/:id] Database error:', message);
        } else {
          // Not found in database, try in-memory
          console.log('[GET /api/events/:id] Not found in database, checking in-memory store');
        }
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Database error';
        console.error('[GET /api/events/:id] Database error:', message);
      }
    }

    // Try in-memory store
    const memEvent = getMemoryEvent(id);
    if (memEvent) {
      return NextResponse.json({ event: memEvent });
    }

    // Not found anywhere
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to fetch event';
    console.error('[GET /backend/events/:id] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

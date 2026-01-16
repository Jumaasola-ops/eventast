import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent } from '@/lib/db';
import { supabase, ensureBaseTables } from '@/lib/supabase';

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
    if (supabase) {
      try {
        await ensureBaseTables();
        const { data, error } = await supabase
          .from('events')
          .select('*')
          .eq('id', id)
          .single();

        if (!error && data) {
          // Sanitize tickets field to ensure valid JSON
          const event = {
            ...data,
            tickets: Array.isArray(data.tickets) ? data.tickets : (typeof data.tickets === 'string' ? JSON.parse(data.tickets) : [])
          };
          return NextResponse.json({ event });
        }

        // Not found in Supabase or error occurred, try in-memory
        console.log('[GET /backend/events/:id] Not found in Supabase, checking in-memory store');
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Database error';
        console.error('[GET /backend/events/:id] Supabase error:', message);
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

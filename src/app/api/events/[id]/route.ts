import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent } from '@/lib/db';
import { supabase, supabaseAdmin, ensureBaseTables } from '@/lib/supabase';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
    }

    // Try Supabase first (use service role if available to bypass RLS)
    const client = supabaseAdmin || supabase;
    if (client) {
      try {
        await ensureBaseTables();
        const { data, error } = await client
          .from('events')
          .select('*')
          .eq('id', id)
          .single();

        if (!error && data) {
          // Sanitize tickets field
          const event = {
            ...data,
            tickets: Array.isArray(data.tickets) ? data.tickets : (typeof data.tickets === 'string' ? JSON.parse(data.tickets) : [])
          };
          return NextResponse.json({ event });
        }

        // Not found in Supabase or error occurred, try in-memory
        console.log('[GET /api/events/:id] Not found in Supabase, checking in-memory store');
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Database error';
        console.error('[GET /api/events/:id] Supabase error:', message);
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
    console.error('[GET /api/events/:id] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
    }

    // Try Supabase first
    const client = supabaseAdmin || supabase;
    if (client) {
      try {
        await ensureBaseTables();
        const { error } = await client
          .from('events')
          .delete()
          .eq('id', id);

        if (!error) {
          return NextResponse.json({ success: true, message: 'Event deleted successfully' }, { status: 200 });
        }

        console.log('[DELETE /api/events/:id] Supabase error:', error);
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Database error';
        console.error('[DELETE /api/events/:id] Supabase error:', message);
      }
    }

    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to delete event';
    console.error('[DELETE /api/events/:id] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

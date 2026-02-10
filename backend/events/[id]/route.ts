import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent } from '@/lib/db';
import { ensureBaseTables, getPg } from '@/lib/supabase';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
    }

    // Try Postgres first
    const pg = getPg();
    if (pg) {
      try {
        await ensureBaseTables();
        const client = await pg.connect();
        try {
          const result = await client.query('SELECT * FROM events WHERE id = $1', [id]);
          
          if (result.rows.length > 0) {
            const data = result.rows[0];
            // Sanitize tickets field to ensure valid JSON
            const event = {
              ...data,
              tickets: Array.isArray(data.tickets) ? data.tickets : (typeof data.tickets === 'string' ? JSON.parse(data.tickets) : [])
            };
            return NextResponse.json({ event });
          }

          // Not found in Postgres, try in-memory
          console.log('[GET /api/events/:id] Not found in database, checking in-memory store');
        } finally {
          client.release();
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

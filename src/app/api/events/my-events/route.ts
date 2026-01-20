import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/jwt';
import { supabase, supabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    // Get user from auth token
    const token = request.cookies.get('auth_token')?.value;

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

    const userId = payload.userId;

    // Fetch only events created by this user
    const client = supabaseAdmin || supabase;
    
    if (client) {
      try {
        // Try to filter by organizer_id first
        const query = client
          .from('events')
          .select('*')
          .order('date', { ascending: true });

        // Check if organizer_id column exists by attempting the query
        const { data, error } = await query.eq('organizer_id', userId);

        // If organizer_id column doesn't exist, fall back to getting all events
        if (error && error.message.includes('does not exist')) {
          console.log('[GET /api/events/my-events] organizer_id column not found, ensuring table...');
          // Return empty for now - user will get events once migration is applied
          return NextResponse.json({ events: [] }, { status: 200 });
        }

        if (error) {
          console.error('[GET /api/events/my-events] Supabase error:', error.message, error.details);
          throw error;
        }

        // Sanitize tickets field
        const events = (data ?? []).map((event: any) => {
          try {
            return {
              ...event,
              tickets: Array.isArray(event.tickets) 
                ? event.tickets 
                : (typeof event.tickets === 'string' ? JSON.parse(event.tickets) : [])
            };
          } catch (e) {
            console.error('[GET /api/events/my-events] Error sanitizing event:', event.id, e);
            return { ...event, tickets: [] };
          }
        });

        return NextResponse.json({ events });
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Failed to fetch events';
        console.error('[GET /api/events/my-events] Error:', message);
        return NextResponse.json({ error: message }, { status: 500 });
      }
    }

    return NextResponse.json({ events: [] }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/events/my-events] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch your events' },
      { status: 500 }
    );
  }
}


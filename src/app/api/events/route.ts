import { NextRequest, NextResponse } from 'next/server';
import { listEvents as listMemoryEvents } from '../../../lib/db';
import { supabase, supabaseAdmin, ensureBaseTables, ensurePerEventTables } from '../../../lib/supabase';

export async function GET() {
  // Prefer Supabase if configured; fallback to in-memory store.
  if (supabase) {
    try {
      await ensureBaseTables();
      const { data, error } = await supabase.from('events').select('*').order('date', { ascending: true });
      if (error) throw error;
      return NextResponse.json({ events: data ?? [] });
    } catch (e: any) {
      return NextResponse.json({ error: e?.message || 'Failed to fetch events' }, { status: 500 });
    }
  }
  const events = listMemoryEvents();
  return NextResponse.json({ events });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, date, time, venue, category, bannerUrl, description, organizer, contact, capacity, tickets } = body || {};
    if (!title || !date || !venue || !Array.isArray(tickets) || tickets.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (supabaseAdmin || supabase) {
      await ensureBaseTables();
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
        tickets: tickets.map((t: any) => ({ name: String(t.name), price: Number(t.price || 0) })),
      };
      const { data, error } = await client.from('events').insert(payload).select('*').single();
      if (error) throw error;
      const eventId = data.id as string;
      await ensurePerEventTables(eventId);
      return NextResponse.json({ event: data }, { status: 201 });
    }

    // Fallback: in-memory store if Supabase not configured
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to create event' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent, updateEvent as updateMemoryEvent, deleteEvent as deleteMemoryEvent } from '../../../../lib/db';
import { supabase, supabaseAdmin, ensureBaseTables } from '../../../../lib/supabase';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (supabase) {
    try {
      await ensureBaseTables();
      const { data, error } = await supabase.from('events').select('*').eq('id', id).single();
      if (error) throw error;
      return NextResponse.json({ event: data });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Not found';
      return NextResponse.json({ error: message }, { status: 404 });
    }
  }
  const event = getMemoryEvent(id);
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ event });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const patch = await req.json();
  const { id } = await params;
  if (supabaseAdmin || supabase) {
    try {
      await ensureBaseTables();
      const client = supabaseAdmin ?? supabase!;
      const { data, error } = await client.from('events').update(patch).eq('id', id).select('*').single();
      if (error) throw error;
      return NextResponse.json({ event: data });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Update failed';
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
  const event = updateMemoryEvent(id, patch);
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ event });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (supabaseAdmin || supabase) {
    try {
      await ensureBaseTables();
      const client = supabaseAdmin ?? supabase!;
      const { error } = await client.from('events').delete().eq('id', id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Delete failed';
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
  const ok = deleteMemoryEvent(id);
  if (!ok) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}

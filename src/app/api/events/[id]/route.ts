import { NextRequest, NextResponse } from 'next/server';
import { getEvent as getMemoryEvent, updateEvent as updateMemoryEvent, deleteEvent as deleteMemoryEvent } from '../../../../lib/db';
import { supabase, supabaseAdmin, ensureBaseTables } from '../../../../lib/supabase';

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  if (supabase) {
    try {
      await ensureBaseTables();
      const { data, error } = await supabase.from('events').select('*').eq('id', params.id).single();
      if (error) throw error;
      return NextResponse.json({ event: data });
    } catch (e: any) {
      return NextResponse.json({ error: e?.message || 'Not found' }, { status: 404 });
    }
  }
  const event = getMemoryEvent(params.id);
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ event });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const patch = await req.json();
  if (supabaseAdmin || supabase) {
    try {
      await ensureBaseTables();
      const client = supabaseAdmin ?? supabase!;
      const { data, error } = await client.from('events').update(patch).eq('id', params.id).select('*').single();
      if (error) throw error;
      return NextResponse.json({ event: data });
    } catch (e: any) {
      return NextResponse.json({ error: e?.message || 'Update failed' }, { status: 500 });
    }
  }
  const event = updateMemoryEvent(params.id, patch);
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ event });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  if (supabaseAdmin || supabase) {
    try {
      await ensureBaseTables();
      const client = supabaseAdmin ?? supabase!;
      const { error } = await client.from('events').delete().eq('id', params.id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    } catch (e: any) {
      return NextResponse.json({ error: e?.message || 'Delete failed' }, { status: 500 });
    }
  }
  const ok = deleteMemoryEvent(params.id);
  if (!ok) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}

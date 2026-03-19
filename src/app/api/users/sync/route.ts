import { NextRequest, NextResponse } from "next/server";
import { ensureBaseTables, supabaseAdmin } from '@/lib/supabase';

// POST body: { externalId?: string, email?: string, name?: string, imageUrl?: string }
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      externalId?: string;
      email?: string;
      name?: string;
      imageUrl?: string;
    };

    const externalId = body.externalId ? String(body.externalId) : null;
    const email = body.email ? String(body.email) : null;
    const name = body.name ? String(body.name) : null;
    const imageUrl = body.imageUrl ? String(body.imageUrl) : null;

    await ensureBaseTables();
    if (!supabaseAdmin) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

    let user;
    
    if (email) {
      // Upsert by email
      const { data, error } = await supabaseAdmin
        .from('users')
        .upsert(
          {
            external_id: externalId,
            email: email,
            name: name,
            image_url: imageUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'email' }
        )
        .select('id, created_at, updated_at, external_id, email, name, phone, image_url, role, status')
        .single();

      if (error) {
        console.error('[User Sync] Upsert by email failed:', error);
        throw error;
      }
      user = data;
    } else if (externalId) {
      // Try update first by external_id
      const { data: updateData, error: updateError } = await supabaseAdmin
        .from('users')
        .update({
          name: name,
          image_url: imageUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('external_id', externalId)
        .select('id, created_at, updated_at, external_id, email, name, phone, image_url, role, status');

      if (updateError) {
        console.error('[User Sync] Update failed:', updateError);
        throw updateError;
      }

      if (updateData && updateData.length > 0) {
        user = updateData[0];
      } else {
        // No existing user, insert new one
        const { data: insertData, error: insertError } = await supabaseAdmin
          .from('users')
          .insert({
            external_id: externalId,
            email: null,
            name: name,
            image_url: imageUrl,
          })
          .select('id, created_at, updated_at, external_id, email, name, phone, image_url, role, status')
          .single();

        if (insertError) {
          console.error('[User Sync] Insert failed:', insertError);
          throw insertError;
        }
        user = insertData;
      }
    } else {
      return NextResponse.json({ error: "externalId or email required" }, { status: 400 });
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "User sync error";
    console.error('[POST /api/users/sync]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

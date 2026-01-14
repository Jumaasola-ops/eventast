import { NextRequest, NextResponse } from 'next/server';
import { supabase, ensureStorageBucket } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    // Ensure storage bucket exists
    await ensureStorageBucket();
    
    if (!supabase) {
      // If Supabase Storage isn't available, return the base64 URL directly
      const { image } = await req.json() as { image?: string };
      if (!image) {
        return NextResponse.json({ error: 'No image provided' }, { status: 400 });
      }
      return NextResponse.json({ url: image }, { status: 200 });
    }

    const { image, filename } = await req.json() as { image?: string; filename?: string };

    if (!image || !image.startsWith('data:image/')) {
      return NextResponse.json({ error: 'Invalid image data' }, { status: 400 });
    }

    // Try to ensure storage bucket exists
    try {
      await ensureStorageBucket();
    } catch (e) {
      console.warn('Failed to ensure bucket exists:', e);
    }

    // Extract base64 data and mime type
    const matches = image.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!matches) {
      return NextResponse.json({ error: 'Invalid base64 format' }, { status: 400 });
    }

    const [, extension, base64Data] = matches;
    const buffer = Buffer.from(base64Data, 'base64');
    const filenameToUse = filename || `banner-${Date.now()}.${extension}`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('event-banners')
      .upload(filenameToUse, buffer, {
        contentType: `image/${extension}`,
        upsert: true,
      });

    if (error) {
      console.error('[POST /api/upload] Storage error:', error);
      // Fallback: return base64 if storage fails
      return NextResponse.json({ url: image }, { status: 200 });
    }

    // Get public URL
    const { data: publicData } = supabase.storage
      .from('event-banners')
      .getPublicUrl(data.path);

    return NextResponse.json({ url: publicData.publicUrl }, { status: 200 });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Upload failed';
    console.error('[POST /api/upload] Error:', message);
    // Return the base64 as fallback
    try {
      const { image } = await req.json() as { image?: string };
      if (image) {
        return NextResponse.json({ url: image }, { status: 200 });
      }
    } catch {}
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

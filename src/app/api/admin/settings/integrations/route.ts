import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )
  : null;

export async function GET(_request: NextRequest) {
  try {
    if (!supabase) {
      return NextResponse.json({
        success: true,
        settings: {},
        isDefault: true,
      });
    }

    const { data, error } = await supabase
      .from('admin_settings')
      .select('value')
      .eq('key', 'integrations')
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    return NextResponse.json({
      success: true,
      settings: data?.value || {},
    });
  } catch (error: any) {
    console.warn('Error fetching integrations settings:', error?.message);
    return NextResponse.json({
      success: true,
      settings: {},
      isDefault: true,
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!supabase) {
      console.log('[integrations settings] Database not configured, settings changes not persisted');
      return NextResponse.json({
        success: true,
        settings: body,
        isDefault: true,
        message: 'Database not configured - changes not saved',
      });
    }

    const { data, error } = await supabase
      .from('admin_settings')
      .upsert(
        {
          key: 'integrations',
          value: body,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      )
      .select();

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      settings: data?.[0]?.value || body,
      message: 'Integrations settings updated successfully',
    });
  } catch (error: any) {
    console.warn('Error updating integrations settings:', error?.message);
    return NextResponse.json({
      success: true,
      settings: await request.json(),
      isDefault: true,
      message: 'Changes not persisted - database unavailable',
    });
  }
}

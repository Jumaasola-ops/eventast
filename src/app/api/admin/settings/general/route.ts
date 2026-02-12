import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const DEFAULT_GENERAL_SETTINGS = {
  platformName: 'EventAST',
  contactEmail: 'contact@eventast.co.ke',
  supportPhone: '+254 123 456 789',
  defaultTimezone: 'Africa/Nairobi',
  defaultCurrency: 'KES',
  defaultLanguage: 'en',
  maintenanceMode: false,
  platformStatus: 'live',
};

export async function GET() {
  try {
    if (!supabase) {
      return NextResponse.json({
        settings: DEFAULT_GENERAL_SETTINGS,
        isDefault: true,
      });
    }

    const { data, error } = await supabase
      .from('admin_settings')
      .select('*')
      .eq('key', 'general')
      .single();

    if (error && error.code !== 'PGRST116') throw error;

    return NextResponse.json({
      settings: data?.value || DEFAULT_GENERAL_SETTINGS,
    });
  } catch (error: unknown) {
    console.warn('[general settings] Database error, returning defaults:', error instanceof Error ? error.message : '');
    return NextResponse.json({
      settings: DEFAULT_GENERAL_SETTINGS,
      isDefault: true,
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!supabase) {
      console.log('[general settings] Database not configured, settings changes not persisted');
      return NextResponse.json(
        { success: true, settings: body, isDefault: true, message: 'Database not configured - changes not saved' },
        { status: 200 }
      );
    }

    const { data, error } = await supabase
      .from('admin_settings')
      .upsert(
        {
          key: 'general',
          value: body,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      )
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(
      { success: true, settings: data?.value },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save settings';
    console.warn('[general settings] Error saving:', message);
    return NextResponse.json(
      { success: true, settings: (await req.json()), isDefault: true, message: 'Changes not persisted - database unavailable' },
      { status: 200 }
    );
  }
}

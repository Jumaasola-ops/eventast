import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '@/lib/supabase';

/**
 * Initialize database tables - call this once to set up the schema
 * For security, only allow in development or with admin key
 */
export async function POST(request: NextRequest) {
  try {
    // Check for admin authorization (dev-only or with secret key)
    const authHeader = request.headers.get('authorization');
    const adminKey = process.env.ADMIN_INIT_KEY || 'dev-only-key';
    
    if (process.env.NODE_ENV === 'production' && authHeader !== `Bearer ${adminKey}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const pg = getPg();
    if (!pg) {
      return NextResponse.json(
        { error: 'Database connection not configured' },
        { status: 500 }
      );
    }

    console.log('[Init DB] Starting database initialization...');
    await ensureBaseTables();
    console.log('[Init DB] Database tables initialized successfully');

    return NextResponse.json({
      success: true,
      message: 'Database tables initialized successfully',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Database initialization failed';
    console.error('[Init DB] Error:', message);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

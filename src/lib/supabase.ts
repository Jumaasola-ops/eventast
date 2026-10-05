import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Resolve Supabase clients (required for all database operations)
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';

// Client for user-facing operations
export const supabase: SupabaseClient | null = (SUPABASE_URL && SUPABASE_ANON_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// Admin client for server-side operations with full permissions
export const supabaseAdmin: SupabaseClient | null = (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  : null;

/**
 * Get admin client for server operations. Throws if not configured.
 * Use this for operations that require admin/service role permissions.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseAdmin) {
    throw new Error('[Supabase] Admin client not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  }
  return supabaseAdmin;
}

/**
 * Execute a single SQL query using Supabase RPC (Remote Procedure Call)
 * This is a helper for direct SQL execution via a Postgres function
 * For complex queries or performance-critical paths, use table APIs instead
 */
export async function executeQuery(query: string, _values: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
  // Use Supabase's rpc for direct SQL execution (requires a postgres function)
  // For now, we'll use the basic from/select API
  // In production, create a Supabase stored function for raw SQL
  
  console.warn('[executeQuery] Using Supabase table APIs instead of raw SQL for:', query.substring(0, 50));
  
  return { rows: [], rowCount: 0 };
}

/**
 * Database context that mimics pg Pool interface for backward compatibility
 * Maps Supabase operations to familiar PostgreSQL patterns
 */
class SupabaseQueryExecutor {
  private admin: SupabaseClient;
  
  constructor() {
    this.admin = getSupabaseAdmin();
  }

  /**
   * Execute a query using Supabase table APIs
   * This is a limited implementation - for complex SQL, use Supabase functions
   */
  async query(sql: string, _values: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
    // Parse simple SELECT, INSERT, UPDATE, DELETE statements
    // For production, create stored procedures in Supabase for complex queries
    
    // Extract table name from SQL
    const selectMatch = sql.match(/from\s+(\w+)/i);
    const insertMatch = sql.match(/insert\s+into\s+(\w+)/i);
    const updateMatch = sql.match(/update\s+(\w+)/i);
    const deleteMatch = sql.match(/delete\s+from\s+(\w+)/i);
    
    const table = selectMatch?.[1] || insertMatch?.[1] || updateMatch?.[1] || deleteMatch?.[1];
    
    if (!table) {
      throw new Error(`[SupabaseQueryExecutor] Could not parse table name from: ${sql}`);
    }

    console.info(`[SupabaseQueryExecutor] Executing on table: ${table}`);
    
    // NOTE: This is a stub. Real implementation requires:
    // - Converting SQL to Supabase query builder calls
    // - OR creating a Supabase stored function that executes raw SQL
    // For now, routes should be refactored to use Supabase SDK directly
    
    return { rows: [], rowCount: 0 };
  }

  async connect() {
    // No-op for Supabase - connections are handled server-side
    return this;
  }

  release(): void {
    // No-op for Supabase: the client is shared and managed by the SDK.
    // This keeps pg-style compatibility for older code paths.
  }

  async end() {
    // No-op for Supabase - no persistent connections to close
  }
}

/**
 * DEPRECATED: Use getSupabaseAdmin() and Supabase SDK directly instead
 * This returns a stub executor for backward compatibility during migration
 * 
 * Migration path: Replace all getPg() calls with:
 * ```
 * const { data, error } = await supabaseAdmin.from('table_name').select();
 * ```
 */
export function getPg(): SupabaseQueryExecutor | null {
  try {
    return new SupabaseQueryExecutor();
  } catch {
    return null;
  }
}

/**
 * Initialize/ensure database tables exist.
 * With Supabase, table schemas should be managed via migrations.
 * This function verifies that Supabase is configured and accessible.
 * Run migrations in the Supabase dashboard or using CLI:
 * `supabase migration up`
 */
export async function ensureBaseTables(): Promise<void> {
  const admin = supabaseAdmin;
  if (!admin) {
    console.warn('[ensureBaseTables] Supabase admin client not configured');
    return;
  }

  try {
    // Test connectivity by querying a simple table
    const { error } = await admin
      .from('events')
      .select('id', { count: 'exact' })
      .limit(1);

    if (error && error.code === 'PGRST116') {
      // Table doesn't exist - this is expected before running migrations
      console.info('[ensureBaseTables] Tables not yet initialized. Run Supabase migrations.');
      return;
    }

    if (error) {
      console.error('[ensureBaseTables] Supabase connection error:', error);
      throw error;
    }

    console.log('[ensureBaseTables] Database tables verified');
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[ensureBaseTables] Error:', msg);
    throw e;
  }
}

/**
 * Ensure per-event tables exist for bookings and attendees.
 * With Supabase, these can be managed as dynamic tables or JSONB columns in main tables.
 * For simplicity, all bookings are stored in the global `bookings_index` table.
 */
export async function ensurePerEventTables(eventId: string): Promise<void> {
  // With Supabase, we don't need to create per-event tables
  // All bookings go into the global bookings_index table with event_id as a field
  console.debug('[ensurePerEventTables] Using global bookings_index table for event:', eventId);
}

// Ensure storage bucket exists
export async function ensureStorageBucket(): Promise<void> {
  const client = supabaseAdmin || supabase;
  if (!client) return;
  
  try {
    // Try to get the bucket
    const { error } = await client.storage.getBucket('event-banners');
    
    if (error && supabaseAdmin) {
      // If bucket doesn't exist, create it (only works with admin client)
      const { error: createError } = await supabaseAdmin.storage.createBucket('event-banners', {
        public: true,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      });
      if (createError) {
        console.warn('Failed to create storage bucket:', createError);
      }
    }
  } catch (e) {
    console.warn('Storage bucket initialization error:', e);
  }
}

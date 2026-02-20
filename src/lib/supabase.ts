import { createClient, SupabaseClient } from '@supabase/supabase-js';
import pg from 'pg';

// Resolve Supabase clients (optional; null when not configured)
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';

export const supabase: SupabaseClient | null = (SUPABASE_URL && SUPABASE_ANON_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export const supabaseAdmin: SupabaseClient | null = (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  : null;

// Postgres connection (optional; null when not configured)
let cachedPool: any | null | undefined;
let tablesInitialized = false;

function getConnectionString(): string | null {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.SUPABASE_DB_URL,
    process.env.SUPABASE_POSTGRES_URL,
    process.env.PG_CONNECTION_STRING,
  ];
  const conn = (candidates.find(Boolean) as string | undefined) || null;
  
  if (conn) {
    const which = ['DATABASE_URL', 'POSTGRES_URL', 'POSTGRES_PRISMA_URL', 'SUPABASE_DB_URL', 'SUPABASE_POSTGRES_URL', 'PG_CONNECTION_STRING'].find(
      (name) => process.env[name] === conn
    );
    console.log(`[getConnectionString] Using ${which}`);
  }
  
  return conn;
}

export function getPg(): any | null {
  if (cachedPool !== undefined) return cachedPool;
  const conn = getConnectionString();
  if (!conn) {
    console.log('[getPg] No database connection string found');
    cachedPool = null;
    return cachedPool;
  }
  // Log which connection string is being used (redact the password)
  const redactedConn = conn.replace(/(:\/\/)([^:]+):([^@]+)@/, '$1[user]:[redacted]@');
  console.log('[getPg] Creating pool with:', redactedConn);
  cachedPool = new pg.Pool({ connectionString: conn, ssl: getSslOption(conn) });
  
  // Auto-initialize database tables on first connection
  if (!tablesInitialized) {
    tablesInitialized = true;
    ensureBaseTables().catch((err) => {
      console.error('[PG Pool] Failed to initialize tables:', err instanceof Error ? err.message : String(err));
    });
  }
  
  return cachedPool;
}

function getSslOption(conn: string): any | undefined {
  // Enable SSL in common managed Postgres environments unless explicitly disabled
  const shouldEnable = /amazonaws|supabase|render|fly\.io|neon|timescaledb|heroku/i.test(conn);
  if (!shouldEnable) return undefined;
  return { rejectUnauthorized: false };
}

// Ensure base tables exist. No-ops if no Postgres connection is configured.
export async function ensureBaseTables(): Promise<void> {
  const pg = getPg();
  if (!pg) {
    console.log('[ensureBaseTables] No Postgres connection configured');
    return;
  }
  let client;
  try {
    client = await pg.connect();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[ensureBaseTables] Failed to connect to database:', msg);
    throw e;
  }
  try {
    await client.query('begin');

    // UUID support
    await client.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');

    // events table (used via Supabase client). Keep schema minimal and flexible.
    await client.query(`
      CREATE TABLE IF NOT EXISTS events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        title text NOT NULL,
        slug text NULL,
        date date NOT NULL,
        time text NULL,
        venue text NOT NULL,
        category text NULL,
        banner_url text NULL,
        description text NULL,
        organizer text NULL,
        organizer_id text NULL,
        contact text NULL,
        capacity integer NULL,
        tickets jsonb NULL
      )
    `);

    // Global bookings index (fast lookups by code and analytics)
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings_index (
        code text PRIMARY KEY,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        event_id text NOT NULL,
        user_email text NOT NULL,
        user_name text NULL,
        tier text NOT NULL,
        price numeric NOT NULL,
        quantity integer NOT NULL,
        total numeric NOT NULL,
        payment_method text NULL,
        payment_status text NULL,
        payment_reference text NULL,
        checked_in_at timestamptz NULL
      )
    `);
    await client.query('CREATE INDEX IF NOT EXISTS bookings_index_event_id_idx ON bookings_index (event_id)');
    await client.query('CREATE INDEX IF NOT EXISTS bookings_index_user_email_idx ON bookings_index (user_email)');
    await client.query('CREATE INDEX IF NOT EXISTS bookings_index_checked_in_at_idx ON bookings_index (checked_in_at)');

    // Payment sessions (for external payment providers)
    await client.query(`
      CREATE TABLE IF NOT EXISTS payments_sessions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        event_id text NOT NULL,
        user_email text NOT NULL,
        user_name text NULL,
        tier text NOT NULL,
        price numeric NOT NULL,
        quantity integer NOT NULL,
        total numeric NOT NULL,
        payment_method text NOT NULL,
        status text NOT NULL,
        provider_reference text NULL,
        authorization_url text NULL,
        metadata jsonb NULL
      )
    `);
    await client.query('CREATE INDEX IF NOT EXISTS payments_sessions_event_id_idx ON payments_sessions (event_id)');

    // Lightweight users/profile store
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        external_id text NULL,
        email text NOT NULL,
        name text NULL,
        phone text NULL,
        image_url text NULL,
        role text NULL,
        status text NULL
      )
    `);
    await client.query('CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email)');

    // Categories
    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        name text NOT NULL UNIQUE
      )
    `);

    // Disputes & refunds
    await client.query(`
      CREATE TABLE IF NOT EXISTS disputes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        user_email text NOT NULL,
        order_code text NOT NULL,
        reason text NULL,
        amount numeric NOT NULL DEFAULT 0,
        status text NOT NULL DEFAULT 'open'
      )
    `);
    await client.query('CREATE INDEX IF NOT EXISTS disputes_user_email_idx ON disputes (user_email)');

    // Support tickets / engagement
    await client.query(`
      CREATE TABLE IF NOT EXISTS support_tickets (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        name text NULL,
        email text NULL,
        subject text NOT NULL,
        status text NOT NULL DEFAULT 'open'
      )
    `);

    // Fundraising campaigns
    await client.query(`
      CREATE TABLE IF NOT EXISTS fundraisers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        organizer_id text NULL,
        organizer_email text NOT NULL,
        title text NOT NULL,
        slug text NOT NULL UNIQUE,
        category text NULL,
        story text NULL,
        goal_amount numeric NOT NULL,
        currency text NOT NULL DEFAULT 'KES',
        cover_image_url text NULL,
        status text NOT NULL DEFAULT 'draft',
        metadata jsonb NULL
      )
    `);
    await client.query('CREATE INDEX IF NOT EXISTS fundraisers_status_idx ON fundraisers (status)');
    await client.query('CREATE INDEX IF NOT EXISTS fundraisers_created_at_idx ON fundraisers (created_at)');

    // Individual donations per fundraiser
    await client.query(`
      CREATE TABLE IF NOT EXISTS fundraiser_donations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        fundraiser_id uuid NOT NULL REFERENCES fundraisers(id) ON DELETE CASCADE,
        donor_name text NULL,
        donor_message text NULL,
        amount numeric NOT NULL,
        currency text NOT NULL DEFAULT 'KES',
        country text NULL,
        payment_provider text NULL,
        payment_reference text NULL,
        is_public boolean NOT NULL DEFAULT true
      )
    `);
    await client.query('CREATE INDEX IF NOT EXISTS fundraiser_donations_fundraiser_id_idx ON fundraiser_donations (fundraiser_id, created_at DESC)');

    // Auth audit logs for tracking sign-ins and sign-ups
    await client.query(`
      CREATE TABLE IF NOT EXISTS auth_audit_logs (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        user_id uuid NULL,
        user_email text NOT NULL,
        event_type text NOT NULL,
        ip_address text NULL,
        user_agent text NULL,
        status text NOT NULL DEFAULT 'success',
        failure_reason text NULL,
        device_info jsonb NULL,
        location jsonb NULL
      )
    `);
    await client.query('CREATE INDEX IF NOT EXISTS auth_audit_logs_user_id_idx ON auth_audit_logs (user_id)');
    await client.query('CREATE INDEX IF NOT EXISTS auth_audit_logs_user_email_idx ON auth_audit_logs (user_email)');
    await client.query('CREATE INDEX IF NOT EXISTS auth_audit_logs_event_type_idx ON auth_audit_logs (event_type)');
    await client.query('CREATE INDEX IF NOT EXISTS auth_audit_logs_created_at_idx ON auth_audit_logs (created_at DESC)');
    await client.query('CREATE INDEX IF NOT EXISTS auth_audit_logs_user_date_idx ON auth_audit_logs (user_id, created_at DESC)');

    await client.query('commit');
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
}

// Ensure per-event tables exist for bookings and attendees
export async function ensurePerEventTables(eventId: string): Promise<void> {
  const pg = getPg();
  if (!pg) return;
  const safeId = String(eventId).replace(/[^a-zA-Z0-9_-]/g, '');
  const bookingsTable = `e_${safeId}_bookings`;
  const attendeesTable = `e_${safeId}_attendees`;

  const client = await pg.connect();
  try {
    await client.query('begin');

    await client.query(`
      CREATE TABLE IF NOT EXISTS ${bookingsTable} (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        user_email text NOT NULL,
        user_name text NULL,
        tier text NOT NULL,
        price numeric NOT NULL,
        quantity integer NOT NULL,
        total numeric NOT NULL,
        code text NOT NULL,
        status text NOT NULL,
        payment_method text NULL,
        payment_status text NULL,
        payment_reference text NULL
      )
    `);
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS ${bookingsTable}_code_idx ON ${bookingsTable} (code)`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS ${attendeesTable} (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        user_email text NOT NULL,
        user_name text NULL,
        code text NOT NULL,
        checked_in boolean NOT NULL DEFAULT false,
        checkin_time timestamptz NULL
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS ${attendeesTable}_code_idx ON ${attendeesTable} (code)`);

    await client.query('commit');
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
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

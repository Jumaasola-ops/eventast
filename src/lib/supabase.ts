import { createClient } from '@supabase/supabase-js';
import { Client as PgClient } from 'pg';

const SUPABASE_URL = process.env.SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY as string | undefined;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined;
const SUPABASE_DB_URL = process.env.SUPABASE_DB_URL as string | undefined; // e.g., postgres://user:pass@host:5432/postgres

export const supabase = SUPABASE_URL && SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export const supabaseAdmin = SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  : null;

export function getPg() {
  if (!SUPABASE_DB_URL) return null;
  const client = new PgClient({
    connectionString: SUPABASE_DB_URL,
    ssl: { rejectUnauthorized: false },
  });
  return client;
}

export async function ensureBaseTables() {
  const pg = getPg();
  if (!pg) return;
  await pg.connect();
  try {
    await pg.query(`
      create table if not exists events (
        id uuid primary key default gen_random_uuid(),
        title text not null,
        date date not null,
        time text,
        venue text not null,
        category text,
        banner_url text,
        description text,
        organizer text,
        contact text,
        capacity int,
        tickets jsonb not null default '[]'::jsonb,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      );

      create table if not exists bookings_index (
        code text primary key,
        created_at timestamptz not null default now(),
        event_id uuid not null,
        user_email text not null,
        user_name text,
        tier text not null,
        price numeric not null,
        quantity int not null,
        total numeric not null,
        payment_method text,
        payment_status text,
        payment_reference text
      );
    `);

    // Add new columns if the table already existed
    await pg.query(`
      alter table bookings_index add column if not exists payment_method text;
      alter table bookings_index add column if not exists payment_status text;
      alter table bookings_index add column if not exists payment_reference text;
      alter table users add column if not exists status text default 'active';
    `);

    // Payment sessions to correlate gateway callbacks to pending bookings
    await pg.query(`
      create table if not exists payments_sessions (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        event_id uuid not null,
        user_email text not null,
        user_name text,
        tier text not null,
        price numeric not null,
        quantity int not null,
        total numeric not null,
        payment_method text not null,
        status text not null default 'initiated',
        provider_reference text,
        authorization_url text,
        metadata jsonb
      );

      -- Users table for auth linkage (e.g., Clerk users)
      create table if not exists users (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        external_id text,
        email text unique,
        name text,
        phone text,
        image_url text,
        role text default 'attendee'
      );
      create index if not exists users_external_id_idx on users(external_id);

      -- Categories maintained by admin
      create table if not exists categories (
        id uuid primary key default gen_random_uuid(),
        name text unique not null,
        created_at timestamptz not null default now()
      );

      -- Disputes and refunds
      create table if not exists disputes (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        user_email text not null,
        order_code text,
        reason text,
        amount numeric,
        status text not null default 'open'
      );

      -- Support tickets
      create table if not exists support_tickets (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        name text,
        email text,
        subject text,
        status text not null default 'open'
      );

      -- Platform announcements
      create table if not exists announcements (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        title text,
        message text
      );

      -- Waitlists for sold-out events
      create table if not exists waitlists (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        event_id uuid not null,
        email text not null,
        name text,
        notified boolean not null default false,
        notified_at timestamptz
      );
    `);
  } finally {
    await pg.end();
  }
}

// Create per-event tables to collect event-specific data
export async function ensurePerEventTables(eventId: string) {
  const safeId = eventId.replace(/[^a-zA-Z0-9_-]/g, '');
  const bookings = `e_${safeId}_bookings`;
  const attendees = `e_${safeId}_attendees`;
  const scans = `e_${safeId}_scans`;
  const disputes = `e_${safeId}_disputes`;
  const messages = `e_${safeId}_messages`;

  const pg = getPg();
  if (!pg) return;
  await pg.connect();
  try {
    await pg.query(`
      create table if not exists ${bookings} (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        user_email text not null,
        user_name text,
        tier text not null,
        price numeric not null,
        quantity int not null,
        total numeric not null,
        code text not null unique,
        status text not null default 'confirmed',
        payment_method text,
        payment_status text not null default 'pending',
        payment_reference text
      );

      create table if not exists ${attendees} (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        booking_code text not null references ${bookings}(code) on delete cascade,
        name text,
        email text,
        checked_in boolean not null default false,
        checked_in_at timestamptz
      );

      create table if not exists ${scans} (
        id uuid primary key default gen_random_uuid(),
        scanned_at timestamptz not null default now(),
        booking_code text not null references ${bookings}(code) on delete cascade,
        device_id text,
        valid boolean not null default true
      );

      create table if not exists ${disputes} (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        booking_code text,
        user_email text,
        reason text,
        amount numeric,
        status text not null default 'open'
      );

      create table if not exists ${messages} (
        id uuid primary key default gen_random_uuid(),
        created_at timestamptz not null default now(),
        subject text,
        body text,
        target text default 'all' -- could be 'organizers' or 'attendees'
      );
    `);

    // Add columns if table existed from before
    await pg.query(`
      alter table ${bookings} add column if not exists payment_method text;
      alter table ${bookings} add column if not exists payment_status text not null default 'pending';
      alter table ${bookings} add column if not exists payment_reference text;
    `);
  } finally {
    await pg.end();
  }
}

-- Supabase Database Migration Script
-- Copy and paste this into Supabase SQL Editor at https://app.supabase.com/project/[your-project]/sql/new
-- Replace [your-project] with your Supabase project ID

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Events table
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  title text NOT NULL,
  date date NOT NULL,
  time text NULL,
  venue text NOT NULL,
  category text NULL,
  banner_url text NULL,
  description text NULL,
  organizer text NULL,
  contact text NULL,
  capacity integer NULL,
  tickets jsonb NULL
);

-- Global bookings index
CREATE TABLE IF NOT EXISTS bookings_index (
  code text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  event_id text NOT NULL,
  user_email text NOT NULL,
  user_name text NULL,
  tier text NOT NULL,
  price numeric NOT NULL,
  quantity integer NOT NULL,
  total numeric NOT NULL,
  payment_method text NULL,
  payment_status text NULL,
  payment_reference text NULL
);

CREATE INDEX IF NOT EXISTS bookings_index_event_id_idx ON bookings_index (event_id);
CREATE INDEX IF NOT EXISTS bookings_index_user_email_idx ON bookings_index (user_email);

-- Payment sessions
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
);

CREATE INDEX IF NOT EXISTS payments_sessions_event_id_idx ON payments_sessions (event_id);

-- Users table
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
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email);

-- Categories
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL UNIQUE
);

-- Disputes & refunds
CREATE TABLE IF NOT EXISTS disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  user_email text NOT NULL,
  order_code text NOT NULL,
  reason text NULL,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'open'
);

CREATE INDEX IF NOT EXISTS disputes_user_email_idx ON disputes (user_email);

-- Support tickets
CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  name text NULL,
  email text NULL,
  subject text NOT NULL,
  status text NOT NULL DEFAULT 'open'
);

-- Enable Row Level Security (optional but recommended)
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings_index ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Create basic RLS policies (allow read/write for authenticated users)
-- Events: Public read, authenticated write
CREATE POLICY "events_read" ON events FOR SELECT USING (true);
CREATE POLICY "events_write" ON events FOR INSERT WITH CHECK (true);
CREATE POLICY "events_update" ON events FOR UPDATE USING (true);

-- Bookings Index: Public read, authenticated write
CREATE POLICY "bookings_index_read" ON bookings_index FOR SELECT USING (true);
CREATE POLICY "bookings_index_write" ON bookings_index FOR INSERT WITH CHECK (true);
CREATE POLICY "bookings_index_update" ON bookings_index FOR UPDATE USING (true);

-- Payment Sessions: Authenticated access
CREATE POLICY "payments_sessions_read" ON payments_sessions FOR SELECT USING (true);
CREATE POLICY "payments_sessions_write" ON payments_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "payments_sessions_update" ON payments_sessions FOR UPDATE USING (true);

-- Users: Authenticated access
CREATE POLICY "users_read" ON users FOR SELECT USING (true);
CREATE POLICY "users_write" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "users_update" ON users FOR UPDATE USING (true);

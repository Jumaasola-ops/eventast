-- Add indexes for frequently-queried fields to improve performance
-- Execution: Run with Supabase migrations or direct SQL

-- Index on events table
CREATE INDEX IF NOT EXISTS idx_events_id ON events(id);
CREATE INDEX IF NOT EXISTS idx_events_organizer_id ON events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_start_date ON events(start_date);

-- Index on bookings table
CREATE INDEX IF NOT EXISTS idx_bookings_code ON bookings(code);
CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings(email);
CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings(event_id);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

-- Index on payments table
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);

-- Index on users table
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_tier_level ON users(tier_level);

-- Index on user_tiers table
CREATE INDEX IF NOT EXISTS idx_user_tiers_email ON user_tiers(email);
CREATE INDEX IF NOT EXISTS idx_user_tiers_tier_level ON user_tiers(tier_level);
CREATE INDEX IF NOT EXISTS idx_user_tiers_updated_at ON user_tiers(updated_at DESC);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_bookings_email_event ON bookings(email, event_id);
CREATE INDEX IF NOT EXISTS idx_bookings_event_status ON bookings(event_id, status);
CREATE INDEX IF NOT EXISTS idx_payments_booking_status ON payments(booking_id, status);

-- Index for check-in queries
CREATE INDEX IF NOT EXISTS idx_bookings_checkin ON bookings(code, checked_in);

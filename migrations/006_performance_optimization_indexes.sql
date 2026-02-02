-- Performance Optimization: Additional Database Indexes
-- Improves query performance for frequently accessed columns

-- Index on event_id for faster event lookups
CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings_index(event_id);

-- Index on tier for booking aggregation by tier
CREATE INDEX IF NOT EXISTS idx_bookings_tier ON bookings_index(tier);

-- Index on status for cancellation stats
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings_index(status);

-- Composite index on event_id and created_at for time-based queries
CREATE INDEX IF NOT EXISTS idx_bookings_event_created ON bookings_index(event_id, created_at);

-- Composite index on event_id and tier for combined queries
CREATE INDEX IF NOT EXISTS idx_bookings_event_tier ON bookings_index(event_id, tier);

-- Index on checked_in_at for QR scanning queries
CREATE INDEX IF NOT EXISTS idx_bookings_checkin ON bookings_index(checked_in_at);

-- Index on event_id for checking-in status
CREATE INDEX IF NOT EXISTS idx_bookings_event_checkin ON bookings_index(event_id, checked_in_at);

-- Index on events table for frequent lookups
CREATE INDEX IF NOT EXISTS idx_events_id_capacity ON events(id, capacity);

-- Index on user_email for user lookups
CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings_index(user_email);

-- Partial index on unchecked-in bookings (common query)
CREATE INDEX IF NOT EXISTS idx_bookings_unchecked ON bookings_index(event_id)
WHERE checked_in_at IS NULL;

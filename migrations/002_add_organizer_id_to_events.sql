-- Add organizer_id column to events table to track which user created each event
ALTER TABLE events
ADD COLUMN IF NOT EXISTS organizer_id TEXT;

-- Add index for efficient filtering by organizer_id
CREATE INDEX IF NOT EXISTS events_organizer_id_idx ON events(organizer_id);

-- Add foreign key constraint (optional, if you have a users table)
-- ALTER TABLE events
-- ADD CONSTRAINT fk_events_organizer
-- FOREIGN KEY (organizer_id) REFERENCES users(id);

-- Add checked_in_at column to bookings_index for QR scanning check-in tracking
ALTER TABLE bookings_index
ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Create index on checked_in_at for efficient querying
CREATE INDEX IF NOT EXISTS idx_bookings_index_checked_in_at ON bookings_index(checked_in_at);

-- Add comment for documentation
COMMENT ON COLUMN bookings_index.checked_in_at IS 'Timestamp when the ticket was scanned/checked in at the event';

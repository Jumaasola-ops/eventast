-- Fix malformed JSON in tickets field
-- Run this in Supabase SQL Editor

-- Update all events with malformed or empty tickets to a valid default
UPDATE events
SET tickets = '[]'::jsonb
WHERE tickets IS NULL 
   OR tickets::text = '' 
   OR tickets::text = 'null'
   OR tickets::text ~ '^[^[]' -- Starts with non-bracket character (malformed)
   OR tickets::text ~ '[^]]\s*$'; -- Ends with non-bracket character (malformed)

-- Verify the fix
SELECT id, title, tickets FROM events;

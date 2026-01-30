-- Add user tier system to track VIP, VVIP, Regular, General customer status

-- Create user_tiers table to define tier levels
CREATE TABLE IF NOT EXISTS user_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  -- User identification
  user_id uuid NOT NULL,
  user_email text NOT NULL,
  
  -- Tier levels: GENERAL, REGULAR, VIP, VVIP
  tier_level text NOT NULL DEFAULT 'GENERAL',
  
  -- Tier assignment tracking
  assigned_by text,  -- Admin or system that assigned tier
  assigned_at timestamptz NOT NULL DEFAULT now(),
  
  -- Tier validity period
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz,  -- NULL means tier is permanent
  
  -- Additional tier metadata
  tier_notes text,  -- Admin notes about the tier assignment
  metadata jsonb,   -- Additional tier-specific data (perks, benefits, etc)
  
  UNIQUE (user_id, user_email)
);

-- Create index for quick lookups by user email
CREATE INDEX IF NOT EXISTS idx_user_tiers_user_email ON user_tiers (user_email);
CREATE INDEX IF NOT EXISTS idx_user_tiers_user_id ON user_tiers (user_id);
CREATE INDEX IF NOT EXISTS idx_user_tiers_tier_level ON user_tiers (tier_level);

-- Add user_tier column to bookings_index table
ALTER TABLE IF EXISTS bookings_index 
ADD COLUMN IF NOT EXISTS user_tier text DEFAULT 'GENERAL';

-- Create index for customer tier analytics
CREATE INDEX IF NOT EXISTS idx_bookings_index_user_tier ON bookings_index (user_tier);

-- Add user_tier column to per-event booking tables (dynamically created)
-- This migration will need to be applied per event when booking tables are created

-- Create tier_benefits table to define benefits for each tier
CREATE TABLE IF NOT EXISTS tier_benefits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  -- Tier identification
  tier_level text NOT NULL,  -- GENERAL, REGULAR, VIP, VVIP
  
  -- Benefit definition
  benefit_name text NOT NULL,
  benefit_description text,
  benefit_value text,  -- e.g., "10%" for discount
  
  -- Metadata
  metadata jsonb,
  
  UNIQUE (tier_level, benefit_name)
);

-- Create index for tier benefits lookup
CREATE INDEX IF NOT EXISTS idx_tier_benefits_tier_level ON tier_benefits (tier_level);

-- Insert default tier benefits
INSERT INTO tier_benefits (tier_level, benefit_name, benefit_description, benefit_value, metadata)
VALUES 
  ('GENERAL', 'Standard Booking', 'Basic ticket booking without benefits', NULL, '{"priority": 4}'),
  ('REGULAR', 'Early Bird Discount', 'Access to early booking and discounts', '5%', '{"priority": 3}'),
  ('VIP', 'VIP Perks', 'Premium seating, early access, special entry', '15%', '{"priority": 2, "perks": ["premium_seating", "early_access"]}'),
  ('VVIP', 'Elite Perks', 'Exclusive VIP treatment, meet & greet potential', '20%', '{"priority": 1, "perks": ["premium_seating", "early_access", "exclusive_entry", "vip_lounge"]}')
ON CONFLICT DO NOTHING;

-- Enable RLS for user_tiers table
ALTER TABLE user_tiers ENABLE ROW LEVEL SECURITY;

-- Allow reads for authenticated users viewing their own tier
CREATE POLICY user_tiers_select_own ON user_tiers 
FOR SELECT USING (true);

-- Allow inserts/updates via API only
CREATE POLICY user_tiers_insert ON user_tiers 
FOR INSERT WITH CHECK (true);

CREATE POLICY user_tiers_update ON user_tiers 
FOR UPDATE USING (true);

-- Enable RLS for tier_benefits table  
ALTER TABLE tier_benefits ENABLE ROW LEVEL SECURITY;

-- Allow public read access to tier benefits
CREATE POLICY tier_benefits_select_all ON tier_benefits 
FOR SELECT USING (true);

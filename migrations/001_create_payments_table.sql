-- Create payments table for M-Pesa and other payment methods
-- This tracks all payment transactions

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Payment details
  phone_number VARCHAR(20) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'KES',
  
  -- Event and booking reference
  event_id UUID,
  ticket_id UUID,
  booking_id UUID,
  
  -- M-Pesa specific fields
  mpesa_receipt_number VARCHAR(20),
  checkout_request_id VARCHAR(100) UNIQUE,
  merchant_request_id VARCHAR(100),
  
  -- Payment status: PENDING, PAID, FAILED, CANCELLED
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  
  -- Payment method: mpesa, paystack, etc
  payment_method VARCHAR(20) NOT NULL DEFAULT 'mpesa',
  
  -- Metadata (raw callback data, etc)
  metadata JSONB,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Idempotency: track processed callbacks
  callback_processed_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT fk_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL,
  CONSTRAINT fk_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_payments_checkout_request_id 
  ON payments(checkout_request_id);
CREATE INDEX IF NOT EXISTS idx_payments_phone_number 
  ON payments(phone_number);
CREATE INDEX IF NOT EXISTS idx_payments_status 
  ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_event_id 
  ON payments(event_id);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id 
  ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_at 
  ON payments(created_at);

-- Enable Row Level Security
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Allow public reads (for debugging), writes only via API
CREATE POLICY payments_select_all ON payments FOR SELECT USING (true);

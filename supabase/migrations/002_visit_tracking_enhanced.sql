-- Enhanced Visit Tracking with Arrival/Departure Confirmation
-- Migration: 002_visit_tracking_enhanced.sql

-- Add new columns to kraamzorger_visits for proper time tracking
ALTER TABLE kraamzorger_visits
ADD COLUMN IF NOT EXISTS arrival_time TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS arrival_confirmed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS departure_time TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS departure_confirmed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS actual_duration_minutes INTEGER,
ADD COLUMN IF NOT EXISTS parent_notes TEXT;

-- Update status enum to include new states
-- First, drop the existing check constraint
ALTER TABLE kraamzorger_visits
DROP CONSTRAINT IF EXISTS kraamzorger_visits_status_check;

-- Add new check constraint with expanded status values
ALTER TABLE kraamzorger_visits
ADD CONSTRAINT kraamzorger_visits_status_check
CHECK (status IN (
  'scheduled',
  'arrived',
  'arrival_confirmed',
  'departed',
  'departure_recorded',
  'pending_approval',
  'approved',
  'disputed',
  'cancelled'
));

-- Create index for confirmation tracking
CREATE INDEX IF NOT EXISTS idx_kraamzorger_visits_confirmations
ON kraamzorger_visits(arrival_confirmed_at, departure_confirmed_at);

-- Comments for documentation
COMMENT ON COLUMN kraamzorger_visits.arrival_time IS 'Time entered by kraamzorger when they arrived';
COMMENT ON COLUMN kraamzorger_visits.arrival_confirmed_at IS 'Timestamp when parent confirmed the arrival time';
COMMENT ON COLUMN kraamzorger_visits.departure_time IS 'Time entered by kraamzorger when they left';
COMMENT ON COLUMN kraamzorger_visits.departure_confirmed_at IS 'Timestamp when parent confirmed the departure time';
COMMENT ON COLUMN kraamzorger_visits.actual_duration_minutes IS 'Calculated duration between arrival and departure';

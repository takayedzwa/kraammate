-- Allow bookings without baby_id (for prenatal bookings before baby is born)
-- Parents can update the booking with baby details after birth

ALTER TABLE kraamzorger_bookings
  ALTER COLUMN baby_id DROP NOT NULL;

-- Also update kraamzorger_visits to allow null baby_id
ALTER TABLE kraamzorger_visits
  ALTER COLUMN baby_id DROP NOT NULL;

-- Add a comment to document why this is nullable
COMMENT ON COLUMN kraamzorger_bookings.baby_id IS 'Nullable to allow bookings before baby is born. Update after birth.';
COMMENT ON COLUMN kraamzorger_visits.baby_id IS 'Nullable to allow visits for bookings made before baby is born.';

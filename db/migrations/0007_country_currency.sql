-- The party's country (phone numbers and date style) and the currency its budget is in.
-- Existing parties keep a null country, which reads exactly as before: US numbers and dates.
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "country" text;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "currency" text DEFAULT 'USD' NOT NULL;

-- Guest engagement: the "who's coming" list, comments on invites, reminder and album emails,
-- and the public demo party.
-- New switches default to off on existing parties, so nothing changes for a party already shared.
-- New parties turn them on when they are created (app/actions/events.ts).

ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "showGuests" boolean DEFAULT false NOT NULL;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "comments" boolean DEFAULT false NOT NULL;
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "emailGuests" boolean DEFAULT true NOT NULL;

-- A guest's email is optional. Only the host sees it, and Seeya uses it for at most a
-- day-before reminder and an "album is up" email per party, each with an unsubscribe link.
ALTER TABLE "rsvps" ADD COLUMN IF NOT EXISTS "email" text;
ALTER TABLE "rsvps" ADD COLUMN IF NOT EXISTS "emailOptOut" boolean DEFAULT false NOT NULL;
ALTER TABLE "rsvps" ADD COLUMN IF NOT EXISTS "remindedAt" timestamp with time zone;
ALTER TABLE "rsvps" ADD COLUMN IF NOT EXISTS "albumMailedAt" timestamp with time zone;

CREATE TABLE IF NOT EXISTS "invite_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"eventId" uuid NOT NULL,
	"name" text NOT NULL,
	"body" text NOT NULL,
	-- Hash of the commenter's device cookie, so they can delete their own comment.
	"ownerKey" text NOT NULL,
	"byHost" boolean DEFAULT false NOT NULL,
	"hiddenAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "invite_comments_event_idx" ON "invite_comments" ("eventId", "createdAt");

-- Private messages between a guest and the host, one conversation per reply.
-- Off on existing parties, so nothing changes for a party already shared. New parties turn it
-- on when they are created (app/actions/events.ts).

ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "guestChat" boolean DEFAULT false NOT NULL;

CREATE TABLE IF NOT EXISTS "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"eventId" uuid NOT NULL,
	"rsvpId" uuid NOT NULL,
	"fromHost" boolean DEFAULT false NOT NULL,
	"body" text NOT NULL,
	-- When the other side opened it. Null means unread.
	"seenAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "chat_messages_rsvp_idx" ON "chat_messages" ("rsvpId", "createdAt");
CREATE INDEX IF NOT EXISTS "chat_messages_event_idx" ON "chat_messages" ("eventId", "createdAt");

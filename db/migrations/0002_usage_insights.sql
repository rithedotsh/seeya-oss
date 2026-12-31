-- Usage insights. Written only when SEEYA_INSIGHTS=1; other installs leave these tables empty.
-- IP addresses are never stored: "ipKey" is a keyed hash used to spot abuse, cleared
-- after 30 days, and "visitor" is a hash that changes every day so nobody can be
-- followed from one day to the next. Rows are deleted after 180 days.

CREATE TABLE IF NOT EXISTS "app_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"userId" text,
	"eventId" uuid,
	"visitor" text,
	"ipKey" text,
	"country" text,
	"device" text,
	"path" text,
	"referrer" text,
	"props" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "app_events_created_idx" ON "app_events" ("createdAt");
CREATE INDEX IF NOT EXISTS "app_events_name_created_idx" ON "app_events" ("name", "createdAt");
CREATE INDEX IF NOT EXISTS "app_events_ip_created_idx" ON "app_events" ("ipKey", "createdAt");
CREATE INDEX IF NOT EXISTS "app_events_user_created_idx" ON "app_events" ("userId", "createdAt");

-- One row per alert sent, so the same problem pings the admin at most every few hours.
CREATE TABLE IF NOT EXISTS "app_alerts" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"message" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "app_alerts_kind_key_idx" ON "app_alerts" ("kind", "key", "createdAt");

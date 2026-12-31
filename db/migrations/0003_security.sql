-- Abuse protection: rate limit counters, upload bookkeeping and guest reports.

-- Shared fixed-window counters for rate limits (lib/rate-limit.ts).
CREATE TABLE IF NOT EXISTS "rate_hits" (
	"key" text PRIMARY KEY NOT NULL,
	"n" integer NOT NULL,
	"windowStart" timestamp with time zone DEFAULT now() NOT NULL
);

-- better-auth's rate limiter, stored in the database so it works across app instances.
CREATE TABLE IF NOT EXISTS "rateLimit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL UNIQUE,
	"count" integer NOT NULL,
	"lastRequest" bigint NOT NULL
);

-- Blob ETags recorded when an album upload finishes (see lib/album.ts).
ALTER TABLE "album_items" ADD COLUMN IF NOT EXISTS "etags" jsonb;

-- Reports from guests about an invite or an album photo (lib/reports.ts).
CREATE TABLE IF NOT EXISTS "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"eventId" uuid NOT NULL,
	"targetId" uuid,
	"reason" text NOT NULL,
	"details" text NOT NULL DEFAULT '',
	"ipKey" text NOT NULL,
	"resolvedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "reports_once" ON "reports" ("kind", "eventId", coalesce("targetId", '00000000-0000-0000-0000-000000000000'::uuid), "ipKey");
CREATE INDEX IF NOT EXISTS "reports_open" ON "reports" ("createdAt") WHERE "resolvedAt" IS NULL;

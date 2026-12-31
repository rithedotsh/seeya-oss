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

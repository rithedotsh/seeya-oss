-- Party games: rooms that guests join with a short code, play on their phones, and watch on the TV.
-- New tables only. Nothing existing is changed.

CREATE TABLE IF NOT EXISTS "game_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	-- The four-letter code guests type at /play. Freed again once a room is old.
	"code" text NOT NULL UNIQUE,
	"hostId" text NOT NULL,
	-- Set when the host starts the room from a party, so the TV can use its name and colour.
	"eventId" uuid,
	"title" text,
	-- The whole game state (phase, round, deck, timers). See lib/games/engine.ts.
	"state" jsonb DEFAULT '{}'::jsonb NOT NULL,
	-- Bumped on every change, so phones and the TV only re-render when something moved.
	"version" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "game_rooms_host_idx" ON "game_rooms" ("hostId", "createdAt");

CREATE TABLE IF NOT EXISTS "game_players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"roomId" uuid NOT NULL REFERENCES "game_rooms"("id") ON DELETE CASCADE,
	"name" text NOT NULL,
	"nameKey" text NOT NULL,
	"avatar" integer DEFAULT 0 NOT NULL,
	-- Hash of the player's device cookie. The cookie itself is never stored.
	"tokenHash" text NOT NULL UNIQUE,
	"score" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"joinedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"seenAt" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "game_players_name_idx" ON "game_players" ("roomId", "nameKey");

CREATE TABLE IF NOT EXISTS "game_moves" (
	"roomId" uuid NOT NULL REFERENCES "game_rooms"("id") ON DELETE CASCADE,
	"game" integer NOT NULL,
	"round" integer NOT NULL,
	"stage" text NOT NULL,
	"playerId" uuid NOT NULL,
	"value" jsonb NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	PRIMARY KEY ("roomId", "game", "round", "stage", "playerId")
);

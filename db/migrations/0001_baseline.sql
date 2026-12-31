-- Baseline: every table as of the first open source release.
-- It only creates what is missing, so it is safe on databases that already have these tables.
-- Never edit this file. Change the schema by adding a new numbered file (see db/README.md).

CREATE TABLE IF NOT EXISTS "account" (
	"id" text PRIMARY KEY NOT NULL,
	"accountId" text NOT NULL,
	"providerId" text NOT NULL,
	"userId" text NOT NULL,
	"accessToken" text,
	"refreshToken" text,
	"idToken" text,
	"accessTokenExpiresAt" timestamp,
	"refreshTokenExpiresAt" timestamp,
	"scope" text,
	"password" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "album_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"albumId" uuid NOT NULL,
	"kind" text NOT NULL,
	"status" text DEFAULT 'uploading' NOT NULL,
	"ownerKey" text NOT NULL,
	"byHost" boolean DEFAULT false NOT NULL,
	"uploaderName" text DEFAULT '' NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"fileName" text DEFAULT '' NOT NULL,
	"contentType" text NOT NULL,
	"bytes" double precision DEFAULT 0 NOT NULL,
	"origPath" text NOT NULL,
	"viewPath" text,
	"thumbPath" text,
	"w" integer DEFAULT 1200 NOT NULL,
	"h" integer DEFAULT 1200 NOT NULL,
	"duration" real,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "album_slideshows" (
	"albumId" uuid PRIMARY KEY NOT NULL,
	"itemIds" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "albums" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"eventId" uuid NOT NULL,
	"token" text NOT NULL,
	"pin" text NOT NULL,
	"accessKey" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"uploadsOpen" boolean DEFAULT true NOT NULL,
	"approval" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "albums_eventId_unique" UNIQUE("eventId"),
	CONSTRAINT "albums_token_unique" UNIQUE("token")
);

CREATE TABLE IF NOT EXISTS "baby_games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"eventId" uuid NOT NULL,
	"uploadToken" text NOT NULL,
	"playToken" text NOT NULL,
	"uploadsOpen" boolean DEFAULT true NOT NULL,
	"guessingOpen" boolean DEFAULT false NOT NULL,
	"deadline" date,
	"extraNames" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"message" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "baby_games_eventId_unique" UNIQUE("eventId"),
	CONSTRAINT "baby_games_uploadToken_unique" UNIQUE("uploadToken"),
	CONSTRAINT "baby_games_playToken_unique" UNIQUE("playToken")
);

CREATE TABLE IF NOT EXISTS "baby_guesses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"gameId" uuid NOT NULL,
	"name" text NOT NULL,
	"nameKey" text NOT NULL,
	"answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "baby_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"gameId" uuid NOT NULL,
	"name" text NOT NULL,
	"pathname" text NOT NULL,
	"w" integer DEFAULT 1200 NOT NULL,
	"h" integer DEFAULT 1200 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"selected" boolean DEFAULT false NOT NULL,
	"sortKey" real NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "budget_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"eventId" uuid NOT NULL,
	"category" text NOT NULL,
	"label" text NOT NULL,
	"plannedCents" integer DEFAULT 0 NOT NULL,
	"actualCents" integer DEFAULT 0 NOT NULL,
	"paid" boolean DEFAULT false NOT NULL,
	"dueDate" date,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"kind" text DEFAULT 'birthday' NOT NULL,
	"hostName" text,
	"startsAt" timestamp with time zone NOT NULL,
	"endsAt" timestamp with time zone,
	"timezone" text DEFAULT 'America/New_York' NOT NULL,
	"locationName" text,
	"address" text,
	"hideAddress" boolean DEFAULT false NOT NULL,
	"description" text,
	"announcement" text,
	"announcementAt" timestamp with time zone,
	"giftMode" text DEFAULT 'none' NOT NULL,
	"giftNote" text,
	"fundUrl" text,
	"rsvpDeadline" date,
	"kidsCap" integer,
	"accent" text DEFAULT 'tangerine' NOT NULL,
	"questions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"photos" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"photoAlbumUrl" text,
	"theme" text DEFAULT 'confetti' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "gifts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"eventId" uuid NOT NULL,
	"title" text NOT NULL,
	"url" text,
	"claimedByRsvpId" uuid,
	"claimedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "guests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"eventId" uuid NOT NULL,
	"token" text NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"groupName" text,
	"expectedAdults" integer DEFAULT 2 NOT NULL,
	"expectedKids" integer DEFAULT 0 NOT NULL,
	"openedAt" timestamp with time zone,
	"nudgedAt" timestamp with time zone,
	"notes" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "menu_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"eventId" uuid NOT NULL,
	"name" text NOT NULL,
	"unit" text DEFAULT 'servings' NOT NULL,
	"perAdult" real DEFAULT 1 NOT NULL,
	"perKid" real DEFAULT 0.5 NOT NULL,
	"source" text,
	"notes" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "push_subscriptions_endpoint_unique" UNIQUE("endpoint")
);

CREATE TABLE IF NOT EXISTS "rsvps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"eventId" uuid NOT NULL,
	"guestId" uuid,
	"editToken" text NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"status" text NOT NULL,
	"adults" integer DEFAULT 0 NOT NULL,
	"kids" integer DEFAULT 0 NOT NULL,
	"kidsAges" text,
	"kidsDetails" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"diet" text,
	"allergies" text,
	"note" text,
	"answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"waitlisted" boolean DEFAULT false NOT NULL,
	"hiddenAt" timestamp with time zone,
	"duplicateOf" uuid,
	"thankedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"token" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"ipAddress" text,
	"userAgent" text,
	"userId" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);

CREATE TABLE IF NOT EXISTS "tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" text NOT NULL,
	"eventId" uuid NOT NULL,
	"title" text NOT NULL,
	"dueDate" date,
	"owner" text,
	"done" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"emailVerified" boolean DEFAULT false NOT NULL,
	"image" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);

CREATE TABLE IF NOT EXISTS "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE "account" ADD CONSTRAINT "account_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "session" ADD CONSTRAINT "session_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

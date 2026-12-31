import {
  pgTable,
  text,
  timestamp,
  boolean,
  uuid,
  integer,
  date,
  jsonb,
  real,
  doublePrecision,
} from 'drizzle-orm/pg-core'

// --- Better Auth required tables -------------------------------------------
// Column names are camelCase to match Better Auth's defaults. Do not rename.

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- App tables ------------------------------------------------------------

export type Question = {
  id: string
  label: string
  type: 'text' | 'choice' | 'yesno'
  options?: string[]
  required: boolean
}

// focusY is the vertical crop point (0 = top, 100 = bottom) the host picked for wide crops like the envelope.
export type EventPhoto = { id: string; pathname: string; w: number; h: number; focusY?: number }

export const events = pgTable('events', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  kind: text('kind').notNull().default('birthday'),
  hostName: text('hostName'),
  startsAt: timestamp('startsAt', { withTimezone: true }).notNull(),
  endsAt: timestamp('endsAt', { withTimezone: true }),
  timezone: text('timezone').notNull().default('America/New_York'),
  // Two-letter country: how phone numbers are read and dates are written. Null for parties made
  // before hosts could pick one; they count as US parties (db/migrations/0007_country_currency.sql).
  country: text('country'),
  currency: text('currency').notNull().default('USD'),
  locationName: text('locationName'),
  address: text('address'),
  hideAddress: boolean('hideAddress').notNull().default(false),
  description: text('description'),
  announcement: text('announcement'),
  announcementAt: timestamp('announcementAt', { withTimezone: true }),
  giftMode: text('giftMode').notNull().default('none'),
  giftNote: text('giftNote'),
  fundUrl: text('fundUrl'),
  rsvpDeadline: date('rsvpDeadline'),
  kidsCap: integer('kidsCap'),
  accent: text('accent').notNull().default('tangerine'),
  questions: jsonb('questions').$type<Question[]>().notNull().default([]),
  photos: jsonb('photos').$type<EventPhoto[]>().notNull().default([]),
  photoAlbumUrl: text('photoAlbumUrl'),
  theme: text('theme').notNull().default('confetti'),
  status: text('status').notNull().default('open'),
  // Guest engagement switches (db/migrations/0004_guest_engagement.sql).
  showGuests: boolean('showGuests').notNull().default(false),
  comments: boolean('comments').notNull().default(false),
  emailGuests: boolean('emailGuests').notNull().default(true),
  guestChat: boolean('guestChat').notNull().default(false),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const pushSubscriptions = pgTable('push_subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  endpoint: text('endpoint').notNull().unique(),
  p256dh: text('p256dh').notNull(),
  auth: text('auth').notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const rsvps = pgTable('rsvps', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  eventId: uuid('eventId').notNull(),
  guestId: uuid('guestId'),
  editToken: text('editToken').notNull(),
  name: text('name').notNull(),
  phone: text('phone'),
  status: text('status').notNull(),
  adults: integer('adults').notNull().default(0),
  kids: integer('kids').notNull().default(0),
  kidsAges: text('kidsAges'),
  kidsDetails: jsonb('kidsDetails').$type<{ age: number | null; gender: 'boy' | 'girl' | '' }[]>().notNull().default([]),
  diet: text('diet'),
  allergies: text('allergies'),
  note: text('note'),
  answers: jsonb('answers').$type<Record<string, string>>().notNull().default({}),
  waitlisted: boolean('waitlisted').notNull().default(false),
  // Hidden replies stay in the database but drop out of the host's lists and counts.
  hiddenAt: timestamp('hiddenAt', { withTimezone: true }),
  duplicateOf: uuid('duplicateOf'),
  thankedAt: timestamp('thankedAt', { withTimezone: true }),
  email: text('email'),
  emailOptOut: boolean('emailOptOut').notNull().default(false),
  remindedAt: timestamp('remindedAt', { withTimezone: true }),
  albumMailedAt: timestamp('albumMailedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const inviteComments = pgTable('invite_comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  eventId: uuid('eventId').notNull(),
  name: text('name').notNull(),
  body: text('body').notNull(),
  ownerKey: text('ownerKey').notNull(),
  byHost: boolean('byHost').notNull().default(false),
  hiddenAt: timestamp('hiddenAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})
export type InviteCommentRow = typeof inviteComments.$inferSelect

// Private messages between one guest (their reply) and the host.
export const chatMessages = pgTable('chat_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  eventId: uuid('eventId').notNull(),
  rsvpId: uuid('rsvpId').notNull(),
  fromHost: boolean('fromHost').notNull().default(false),
  body: text('body').notNull(),
  seenAt: timestamp('seenAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})
export type ChatMessageRow = typeof chatMessages.$inferSelect

export const guests = pgTable('guests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  eventId: uuid('eventId').notNull(),
  token: text('token').notNull(),
  name: text('name').notNull(),
  phone: text('phone'),
  groupName: text('groupName'),
  expectedAdults: integer('expectedAdults').notNull().default(2),
  expectedKids: integer('expectedKids').notNull().default(0),
  openedAt: timestamp('openedAt', { withTimezone: true }),
  nudgedAt: timestamp('nudgedAt', { withTimezone: true }),
  notes: text('notes'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const tasks = pgTable('tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  eventId: uuid('eventId').notNull(),
  title: text('title').notNull(),
  dueDate: date('dueDate'),
  owner: text('owner'),
  done: boolean('done').notNull().default(false),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const budgetItems = pgTable('budget_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  eventId: uuid('eventId').notNull(),
  category: text('category').notNull(),
  label: text('label').notNull(),
  plannedCents: integer('plannedCents').notNull().default(0),
  actualCents: integer('actualCents').notNull().default(0),
  paid: boolean('paid').notNull().default(false),
  dueDate: date('dueDate'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const menuItems = pgTable('menu_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  eventId: uuid('eventId').notNull(),
  name: text('name').notNull(),
  unit: text('unit').notNull().default('servings'),
  perAdult: real('perAdult').notNull().default(1),
  perKid: real('perKid').notNull().default(0.5),
  source: text('source'),
  notes: text('notes'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const gifts = pgTable('gifts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  eventId: uuid('eventId').notNull(),
  title: text('title').notNull(),
  url: text('url'),
  claimedByRsvpId: uuid('claimedByRsvpId'),
  claimedAt: timestamp('claimedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export type GiftRow = typeof gifts.$inferSelect
export type EventRow = typeof events.$inferSelect
export type RsvpRow = typeof rsvps.$inferSelect
export type GuestRow = typeof guests.$inferSelect
export type TaskRow = typeof tasks.$inferSelect
export type BudgetRow = typeof budgetItems.$inferSelect
export type MenuRow = typeof menuItems.$inferSelect

// --- Guess Who's the Baby game ---------------------------------------------
// Separate from RSVPs: guests reach it by two unguessable links (upload, play).
// Tables are created on first use by ensureBabyTables() in lib/baby.ts.

export const babyGames = pgTable('baby_games', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  eventId: uuid('eventId').notNull().unique(),
  uploadToken: text('uploadToken').notNull().unique(),
  playToken: text('playToken').notNull().unique(),
  uploadsOpen: boolean('uploadsOpen').notNull().default(true),
  guessingOpen: boolean('guessingOpen').notNull().default(false),
  deadline: date('deadline'),
  extraNames: jsonb('extraNames').$type<string[]>().notNull().default([]),
  // What guests read on the upload page and in the shared chat message. Null uses guestMessage()'s default.
  message: text('message'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const babyPhotos = pgTable('baby_photos', {
  id: uuid('id').primaryKey().defaultRandom(),
  gameId: uuid('gameId').notNull(),
  name: text('name').notNull(),
  pathname: text('pathname').notNull(),
  w: integer('w').notNull().default(1200),
  h: integer('h').notNull().default(1200),
  // pending | approved | rejected. Only approved + selected photos are in the game.
  status: text('status').notNull().default('pending'),
  selected: boolean('selected').notNull().default(false),
  // Random order so the photo number in the game says nothing about who uploaded first.
  sortKey: real('sortKey').notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const babyGuesses = pgTable('baby_guesses', {
  id: uuid('id').primaryKey().defaultRandom(),
  gameId: uuid('gameId').notNull(),
  name: text('name').notNull(),
  nameKey: text('nameKey').notNull(),
  answers: jsonb('answers').$type<Record<string, string>>().notNull().default({}),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export type BabyGameRow = typeof babyGames.$inferSelect
export type BabyPhotoRow = typeof babyPhotos.$inferSelect
export type BabyGuessRow = typeof babyGuesses.$inferSelect

// --- Shared party album ------------------------------------------------------
// Guests reach it by one long unguessable link plus a password the host sets.
// Tables are created on first use by ensureAlbumTables() in lib/album.ts.

export const albums = pgTable('albums', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('userId').notNull(),
  eventId: uuid('eventId').notNull().unique(),
  token: text('token').notNull().unique(),
  // The host can read it back to share it, so it is stored as typed.
  pin: text('pin').notNull(),
  // Guests' unlock cookies hold this value. A new password or a new link changes it, which signs everyone out.
  accessKey: text('accessKey').notNull(),
  enabled: boolean('enabled').notNull().default(true),
  uploadsOpen: boolean('uploadsOpen').notNull().default(true),
  // When on, guest uploads wait for the host before anyone else sees them.
  approval: boolean('approval').notNull().default(false),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const albumItems = pgTable('album_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  albumId: uuid('albumId').notNull(),
  kind: text('kind').notNull(), // photo | video
  // uploading | live | pending (waiting for the host)
  status: text('status').notNull().default('uploading'),
  // sha256 of the uploader's device cookie, so they can edit or remove their own uploads.
  ownerKey: text('ownerKey').notNull(),
  byHost: boolean('byHost').notNull().default(false),
  uploaderName: text('uploaderName').notNull().default(''),
  caption: text('caption').notNull().default(''),
  fileName: text('fileName').notNull().default(''),
  contentType: text('contentType').notNull(),
  bytes: doublePrecision('bytes').notNull().default(0),
  // Original file, a ~2000px JPEG for the viewer (photos), and a small JPEG for the grid (or a video's poster).
  origPath: text('origPath').notNull(),
  viewPath: text('viewPath'),
  thumbPath: text('thumbPath'),
  w: integer('w').notNull().default(1200),
  h: integer('h').notNull().default(1200),
  duration: real('duration'),
  // Blob ETag of each file when the upload finished. A file replaced later (with a leftover
  // upload token) no longer matches and is not served. Null for items from before this check.
  etags: jsonb('etags').$type<Record<string, string>>(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

// The photos the host picked for the TV slideshow, in the order they play. One row per album.
export const albumSlideshows = pgTable('album_slideshows', {
  albumId: uuid('albumId').primaryKey(),
  itemIds: jsonb('itemIds').$type<string[]>().notNull().default([]),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export type AlbumRow = typeof albums.$inferSelect
export type AlbumItemRow = typeof albumItems.$inferSelect

// --- Party games -------------------------------------------------------------
// Rooms guests join with a four-letter code at /play. Created by db/migrations/0005_party_games.sql.
// lib/games/rooms.ts reads and writes these with plain SQL, inside row locks.

export const gameRooms = pgTable('game_rooms', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  hostId: text('hostId').notNull(),
  eventId: uuid('eventId'),
  title: text('title'),
  state: jsonb('state').notNull().default({}),
  version: integer('version').notNull().default(0),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const gamePlayers = pgTable('game_players', {
  id: uuid('id').primaryKey().defaultRandom(),
  roomId: uuid('roomId').notNull(),
  name: text('name').notNull(),
  nameKey: text('nameKey').notNull(),
  avatar: integer('avatar').notNull().default(0),
  tokenHash: text('tokenHash').notNull().unique(),
  score: integer('score').notNull().default(0),
  active: boolean('active').notNull().default(true),
  joinedAt: timestamp('joinedAt', { withTimezone: true }).notNull().defaultNow(),
  seenAt: timestamp('seenAt', { withTimezone: true }).notNull().defaultNow(),
})

export const gameMoves = pgTable('game_moves', {
  roomId: uuid('roomId').notNull(),
  game: integer('game').notNull(),
  round: integer('round').notNull(),
  stage: text('stage').notNull(),
  playerId: uuid('playerId').notNull(),
  value: jsonb('value').notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

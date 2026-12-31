// Brings the database up to date by applying the numbered SQL files in db/migrations/.
// Usage: pnpm db:setup   (reads DATABASE_URL from the environment)
// It also runs when the Docker image starts and before each Vercel build ("vercel-build"
// in package.json). Set SEEYA_SKIP_DB_SETUP=1 to turn off the build-time run.
//
// Each file runs once, in name order, inside its own transaction, and is recorded in the
// seeya_migrations table. An advisory lock stops two app instances migrating at once.
import { readdirSync, readFileSync } from 'node:fs'
import pg from 'pg'

const onBuild = process.argv.includes('--on-build')
if (onBuild && process.env.SEEYA_SKIP_DB_SETUP === '1') process.exit(0)

const url = process.env.DATABASE_URL
if (!url) {
  console.error('db:setup: DATABASE_URL is not set')
  process.exit(onBuild ? 0 : 1)
}

const dir = new URL('../db/migrations/', import.meta.url)
const files = readdirSync(dir)
  .filter((f) => /^\d{4}_[a-z0-9_]+\.sql$/.test(f))
  .sort()

// Any 64-bit number works; it only has to be the same for every Seeya instance.
const LOCK_ID = 7_354_009_221

const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  await client.query('SELECT pg_advisory_lock($1)', [LOCK_ID])
  await client.query(`CREATE TABLE IF NOT EXISTS "seeya_migrations" (
    "name" text PRIMARY KEY,
    "appliedAt" timestamp with time zone DEFAULT now() NOT NULL
  )`)
  const { rows } = await client.query('SELECT "name" FROM "seeya_migrations"')
  const done = new Set(rows.map((r) => r.name))
  const pending = files.filter((f) => !done.has(f))

  for (const file of pending) {
    const sql = readFileSync(new URL(file, dir), 'utf8')
    try {
      await client.query('BEGIN')
      await client.query(sql)
      await client.query('INSERT INTO "seeya_migrations" ("name") VALUES ($1)', [file])
      await client.query('COMMIT')
      console.log(`db:setup: applied ${file}`)
    } catch (err) {
      await client.query('ROLLBACK')
      console.error(`db:setup: ${file} failed, nothing from it was applied`)
      throw err
    }
  }
  console.log(
    pending.length ? `db:setup: ${pending.length} migration(s) applied` : 'db:setup: database is up to date',
  )
} finally {
  await client.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]).catch(() => {})
  await client.end()
}

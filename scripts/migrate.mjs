// Creates any missing Seeya tables. Safe to run on every start.
// Usage: pnpm db:setup   (reads DATABASE_URL from the environment)
// On Vercel it also runs before each build (see "vercel-build" in package.json).
// Set SEEYA_SKIP_DB_SETUP=1 to turn that off.
import { readFileSync } from 'node:fs'
import pg from 'pg'

const onBuild = process.argv.includes('--on-build')
if (onBuild && process.env.SEEYA_SKIP_DB_SETUP === '1') process.exit(0)

const url = process.env.DATABASE_URL
if (!url) {
  console.error('db:setup: DATABASE_URL is not set')
  process.exit(onBuild ? 0 : 1)
}

const sql = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')
const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  await client.query(sql)
  console.log('db:setup: schema is up to date')
} finally {
  await client.end()
}

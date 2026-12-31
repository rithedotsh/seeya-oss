// Saves every table to backups/<timestamp>.json so a bad deploy can't lose guest replies.
// Run it by hand with: pnpm backup  (reads DATABASE_URL from .env.local)
import { mkdirSync, writeFileSync } from 'node:fs'
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('backup: DATABASE_URL is not set (expected in .env.local)')
  process.exit(1)
}

const client = new pg.Client({ connectionString: url })
await client.connect()
const { rows: tables } = await client.query(
  `select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`,
)
const dump = { takenAt: new Date().toISOString(), tables: {} }
for (const { table_name } of tables) {
  const { rows } = await client.query(`select * from "${table_name}"`)
  dump.tables[table_name] = rows
}
await client.end()

mkdirSync('backups', { recursive: true })
const file = `backups/${dump.takenAt.replace(/[:.]/g, '-')}.json`
writeFileSync(file, JSON.stringify(dump, null, 1))
const counts = Object.entries(dump.tables)
  .map(([t, rows]) => `${t} ${rows.length}`)
  .join(', ')
console.log(`backup: saved ${file} (${counts})`)

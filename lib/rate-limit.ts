import { headers } from 'next/headers'
import { pool } from '@/lib/db'
import { ipKey } from '@/lib/client-ip'

// Fixed-window counters kept in Postgres, so every serverless instance shares them.
// The table is created by db/migrations (and lazily here, for installs that skipped setup).

let ready: Promise<unknown> | null = null
function ensureTable() {
  ready ??= pool
    .query(
      `create table if not exists rate_hits (
        "key" text primary key,
        "n" integer not null,
        "windowStart" timestamptz not null default now()
      )`,
    )
    .catch((err) => {
      ready = null
      throw err
    })
  return ready
}

/**
 * Counts one hit on `key` and says whether it is still within `max` hits per `windowSec`.
 * Fails open: if the database is unreachable the request is allowed, so a limiter
 * outage never takes the site down with it.
 */
export async function hit(key: string, max: number, windowSec: number) {
  try {
    await ensureTable()
    const { rows } = await pool.query(
      `insert into rate_hits ("key", "n", "windowStart") values ($1, 1, now())
       on conflict ("key") do update set
         "n" = case when rate_hits."windowStart" > now() - make_interval(secs => $2) then rate_hits."n" + 1 else 1 end,
         "windowStart" = case when rate_hits."windowStart" > now() - make_interval(secs => $2) then rate_hits."windowStart" else now() end
       returning "n"`,
      [key, windowSec],
    )
    // Now and then, clear out windows that ended long ago.
    if (Math.random() < 0.01)
      pool.query(`delete from rate_hits where "windowStart" < now() - interval '2 days'`).catch(() => {})
    return (rows[0]?.n ?? 0) <= max
  } catch (err) {
    console.error('rate limit check failed', err)
    return true
  }
}

/** The calling visitor's IP key, for use inside server actions and route handlers. */
export async function currentIpKey(h?: Headers) {
  return ipKey(h ?? (await headers()))
}

/** Checks several limits at once; false as soon as any is over. Every limit is counted. */
export async function allow(...limits: [key: string, max: number, windowSec: number][]) {
  const results = await Promise.all(limits.map(([k, m, w]) => hit(k, m, w)))
  return results.every(Boolean)
}

export const SLOW_DOWN = 'Too many tries from your network. Please wait a few minutes and try again.'

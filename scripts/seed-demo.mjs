// Fills a fresh Seeya install with a made-up party, so you can click around (or record a demo)
// without inviting real people. Every name, number and photo here is invented.
//
//   pnpm db:seed
//
// Needs: the app running at SITE_URL (default http://localhost:3000), DATABASE_URL,
// and local file storage (STORAGE_DIR or ALBUM_LOCAL_DIR, default ./.album-local).
// The photos are copied to local disk, so on an install that stores files in S3 or
// Vercel Blob the demo party loads but its photos won't show.
// Signs in as demo@seeya.local / demo-party-2027 (creating that host if needed).

import { randomBytes, randomUUID } from 'node:crypto'
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import pg from 'pg'

const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
// Where this script can reach the app. Inside the Docker container that's the container itself.
const API_URL = (process.env.SEED_API_URL || (process.env.HOSTNAME === '0.0.0.0' ? `http://127.0.0.1:${process.env.PORT || 3000}` : SITE_URL)).replace(/\/$/, '')
const DATABASE_URL = process.env.DATABASE_URL
const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR || process.env.ALBUM_LOCAL_DIR || '.album-local')
const DEMO = { email: 'demo@seeya.local', password: 'demo-party-2027', name: 'Demo Host' }
const ASSETS = new URL('./demo/photos/', import.meta.url)

if (!DATABASE_URL) {
  console.error('seed: DATABASE_URL is not set')
  process.exit(1)
}

const token = (bytes = 12) => randomBytes(bytes).toString('base64url')

async function demoUserId() {
  const headers = { 'Content-Type': 'application/json', Origin: SITE_URL }
  let res = await fetch(`${API_URL}/api/auth/sign-in/email`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email: DEMO.email, password: DEMO.password }),
  })
  if (!res.ok) {
    res = await fetch(`${API_URL}/api/auth/sign-up/email`, { method: 'POST', headers, body: JSON.stringify(DEMO) })
  }
  if (!res.ok) throw new Error(`seed: could not sign in or sign up the demo host (${res.status}). Is the app running at ${API_URL}?`)
  return (await res.json()).user.id
}

const day = (offsetDays, hour = 0, minute = 0) => {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + offsetDays)
  d.setUTCHours(hour, minute, 0, 0)
  return d
}

const GUESTS = [
  ['The Okafor family', 'going', 2, 2, 'Veg', 'Can’t wait!'],
  ['Mei & Daniel', 'going', 2, 0, 'No preference', 'We’ll bring dessert 🍰'],
  ['Rosa Martín', 'going', 1, 1, 'Veg', ''],
  ['Lucas Moreau', 'maybe', 1, 0, 'Non-veg', 'Flight lands at 5, will try!'],
  ['The Haddad crew', 'going', 2, 3, 'No preference', ''],
  ['Jordan Lee', 'going', 1, 0, 'Vegan', 'Count me in'],
  ['Ana & Tomás', 'going', 2, 1, 'Non-veg', ''],
  ['Grace Kim', 'no', 0, 0, null, 'So sorry, out of town. Have the best time!'],
  ['Sam & Alex', 'going', 2, 0, 'No preference', ''],
  ['Fatima Z.', 'maybe', 1, 2, 'Veg', ''],
  ['Noah Fischer', 'going', 1, 0, 'Non-veg', 'Bringing my speaker 🎶'],
  ['The Nguyen family', 'going', 2, 2, 'No preference', ''],
]
const NOT_REPLIED = ['Elena Petrova', 'Chris O’Neill', 'The Santos family']
const BABY_NAMES = ['Mei', 'Daniel', 'Lucas', 'Jordan', 'Ana', 'Noah', 'Grace', 'Fatima']

async function main() {
  const userId = await demoUserId()
  const db = new pg.Client({ connectionString: DATABASE_URL })
  await db.connect()
  try {
    const existing = await db.query(`select id from events where "userId" = $1 and title = $2`, [userId, 'Leo turns 7 🦖'])
    if (existing.rowCount) {
      console.log('seed: demo party already exists, nothing to do')
      return
    }

    // The party ----------------------------------------------------------------
    const eventId = randomUUID()
    await db.query(
      `insert into events (id, "userId", slug, title, kind, "hostName", "startsAt", "endsAt", timezone, "locationName",
         address, description, "giftMode", "giftNote", "rsvpDeadline", accent, theme, questions)
       values ($1,$2,$3,$4,'birthday',$5,$6,$7,'America/Los_Angeles',$8,$9,$10,'wishlist',$11,$12,'tangerine','confetti',$13)`,
      [
        eventId,
        userId,
        'leo-turns-7',
        'Leo turns 7 🦖',
        'Maya & Chris',
        day(12, 1, 0),
        day(12, 4, 0),
        'Our backyard',
        '123 Example Street, Springfield',
        'Dinosaurs, cake and a bouncy castle. Come hungry and bring your loudest roar!',
        'No pressure on gifts. Your company is the best present.',
        day(9).toISOString().slice(0, 10),
        JSON.stringify([{ id: 'shirt', label: 'Kids’ T-shirt size for the dino tees?', type: 'text', required: false }]),
      ],
    )

    // Guest list and replies -----------------------------------------------------
    for (const [i, [name, status, adults, kids, diet, note]] of GUESTS.entries()) {
      const guestId = randomUUID()
      await db.query(
        `insert into guests (id, "userId", "eventId", token, name, "expectedAdults", "expectedKids", "openedAt")
         values ($1,$2,$3,$4,$5,$6,$7,now())`,
        [guestId, userId, eventId, token(9), name, Math.max(adults, 1), kids],
      )
      const kidsDetails = Array.from({ length: kids }, (_, k) => ({ age: 3 + ((i + k) % 6), gender: k % 2 ? 'girl' : 'boy' }))
      await db.query(
        `insert into rsvps ("userId", "eventId", "guestId", "editToken", name, status, adults, kids, "kidsDetails", diet, note, "createdAt")
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, now() - ($12 || ' hours')::interval)`,
        [userId, eventId, guestId, token(18), name, status, adults, kids, JSON.stringify(kidsDetails), diet, note || null, String(80 - i * 6)],
      )
    }
    for (const name of NOT_REPLIED) {
      await db.query(
        `insert into guests ("userId", "eventId", token, name, "expectedAdults", "expectedKids") values ($1,$2,$3,$4,2,1)`,
        [userId, eventId, token(9), name],
      )
    }

    // Planning --------------------------------------------------------------------
    const tasks = [
      ['Send invites', -21, true],
      ['Book the bouncy castle', -14, true],
      ['Order the dino cake', -5, false],
      ['Nudge anyone who has not replied', -4, false],
      ['Shopping run', -1, false],
    ]
    for (const [title, offset, done] of tasks) {
      await db.query(`insert into tasks ("userId", "eventId", title, "dueDate", done) values ($1,$2,$3,$4,$5)`, [
        userId,
        eventId,
        title,
        day(12 + offset).toISOString().slice(0, 10),
        done,
      ])
    }
    for (const [name, unit, perAdult, perKid] of [
      ['Pizza', 'slices', 2.5, 1.5],
      ['Fruit cups', 'cups', 0.5, 1],
      ['Lemonade', 'cups', 1.5, 2],
      ['Dino cupcakes', 'cupcakes', 1, 1],
    ]) {
      await db.query(
        `insert into menu_items ("userId", "eventId", name, unit, "perAdult", "perKid") values ($1,$2,$3,$4,$5,$6)`,
        [userId, eventId, name, unit, perAdult, perKid],
      )
    }
    for (const [category, label, planned, actual] of [
      ['Food', 'Pizza and snacks', 18000, 16500],
      ['Food', 'Cake', 8000, 8500],
      ['Fun', 'Bouncy castle', 22000, 22000],
      ['Decor', 'Balloons and banners', 4000, 0],
    ]) {
      await db.query(
        `insert into budget_items ("userId", "eventId", category, label, "plannedCents", "actualCents") values ($1,$2,$3,$4,$5,$6)`,
        [userId, eventId, category, label, planned, actual],
      )
    }
    for (const title of ['Dinosaur puzzle (100 pieces)', 'Glow-in-the-dark stars', 'Picture book about volcanoes']) {
      await db.query(`insert into gifts ("userId", "eventId", title) values ($1,$2,$3)`, [userId, eventId, title])
    }

    // Shared album ----------------------------------------------------------------
    await db.query(`select 1 from albums limit 0`).catch(() => {
      throw new Error('seed: album tables are missing. Run pnpm db:setup first.')
    })
    const albumId = randomUUID()
    const albumToken = token(18)
    await db.query(
      `insert into albums (id, "userId", "eventId", token, pin, "accessKey") values ($1,$2,$3,$4,'dinoparty',$5)`,
      [albumId, userId, eventId, albumToken, token(18)],
    )
    const photos = (await readdir(ASSETS)).filter((f) => f.endsWith('.jpg')).sort()
    const uploaders = ['Mei', 'Noah', 'Ana', 'Demo Host', 'Jordan', 'Sam']
    const itemIds = []
    for (const [i, file] of photos.entries()) {
      const id = randomUUID()
      const dir = `album/${albumId}/${token(12)}`
      const target = path.join(STORAGE_DIR, dir)
      await mkdir(target, { recursive: true })
      for (const [name, src] of [
        ['original.jpg', new URL(file, ASSETS)],
        ['view.jpg', new URL(file, ASSETS)],
        ['thumb.jpg', new URL(`thumbs/${file}`, ASSETS)],
      ]) {
        await copyFile(src, path.join(target, name))
        await writeFile(path.join(target, `${name}.type`), 'image/jpeg')
      }
      const byHost = uploaders[i % uploaders.length] === 'Demo Host'
      await db.query(
        `insert into album_items (id, "albumId", kind, status, "ownerKey", "byHost", "uploaderName", "fileName", "contentType",
           bytes, "origPath", "viewPath", "thumbPath", w, h, "createdAt")
         values ($1,$2,'photo','live',$3,$4,$5,$6,'image/jpeg',300000,$7,$8,$9,1600,1200, now() - ($10 || ' minutes')::interval)`,
        [
          id,
          albumId,
          byHost ? `host:${userId}` : `demo:${i}`,
          byHost,
          uploaders[i % uploaders.length],
          file,
          `${dir}/original.jpg`,
          `${dir}/view.jpg`,
          `${dir}/thumb.jpg`,
          String(120 - i * 7),
        ],
      )
      itemIds.push(id)
    }
    await db.query(`insert into album_slideshows ("albumId", "itemIds") values ($1,$2)`, [albumId, JSON.stringify(itemIds)])

    // Guess Who's the Baby ------------------------------------------------------------
    const gameId = randomUUID()
    await db.query(
      `insert into baby_games (id, "userId", "eventId", "uploadToken", "playToken", "guessingOpen") values ($1,$2,$3,$4,$5,true)`,
      [gameId, userId, eventId, token(9), token(9)],
    )
    const babies = (await readdir(new URL('babies/', ASSETS))).filter((f) => f.endsWith('.jpg')).sort()
    const babyIds = []
    for (const [i, file] of babies.entries()) {
      const pathname = `baby/${gameId}/${token(12)}.jpg`
      await mkdir(path.dirname(path.join(STORAGE_DIR, pathname)), { recursive: true })
      await copyFile(new URL(`babies/${file}`, ASSETS), path.join(STORAGE_DIR, pathname))
      await writeFile(path.join(STORAGE_DIR, `${pathname}.type`), 'image/jpeg')
      const id = randomUUID()
      babyIds.push(id)
      await db.query(
        `insert into baby_photos (id, "gameId", name, pathname, w, h, status, selected, "sortKey") values ($1,$2,$3,$4,900,900,'approved',true,$5)`,
        [id, gameId, BABY_NAMES[i % BABY_NAMES.length], pathname, Math.random()],
      )
    }
    for (const player of ['Noah', 'Grace', 'Lucas', 'Fatima', 'Mei']) {
      const answers = Object.fromEntries(babyIds.map((id) => [id, BABY_NAMES[Math.floor(Math.random() * BABY_NAMES.length)]]))
      await db.query(`insert into baby_guesses ("gameId", name, "nameKey", answers) values ($1,$2,$3,$4)`, [
        gameId,
        player,
        player.toLowerCase(),
        JSON.stringify(answers),
      ])
    }

    console.log(`seed: done. Sign in at ${SITE_URL}/sign-in as ${DEMO.email} / ${DEMO.password}`)
    console.log(`      invite:  ${SITE_URL}/i/leo-turns-7`)
    console.log(`      album:   ${SITE_URL}/a/${albumToken}  (password: dinoparty)`)
  } finally {
    await db.end()
  }
}

await main()

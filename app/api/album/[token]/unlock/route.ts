import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import {
  accessCookie,
  clearFails,
  deviceCookie,
  findAlbum,
  ipKeyOf,
  json,
  noteFail,
  samePin,
  tooManyTries,
} from '@/lib/album'
import { makeToken, rsvpCookieOptions } from '@/lib/form'
import { getOrigin } from '@/lib/session'
import { hit } from '@/lib/rate-limit'

// Guests type the host's password here. A right answer leaves a cookie so they stay in on this phone.
export async function POST(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  const album = await findAlbum(token)
  if (!album || !album.enabled) return json({ error: 'This album link is not valid.' }, 404)

  const ipKey = ipKeyOf(request)
  if (await tooManyTries(album.id, ipKey))
    return json({ error: 'Too many tries. Wait a few minutes, or ask the host for the password.' }, 429)

  // Across all networks, too: stops guessing spread over many IPs. Far above a real party's sign-ins.
  if (!(await hit(`album:unlock:${album.id}`, 1500, 3600)))
    return json({ error: 'Too many tries. Wait a few minutes, or ask the host for the password.' }, 429)

  const body = await request.json().catch(() => ({}))
  const pin = typeof body.pin === 'string' ? body.pin : ''
  if (!pin.trim() || !samePin(pin, album.pin)) {
    await noteFail(album.id, ipKey)
    return json({ error: "That's not it. Check with the host and try again." }, 401)
  }
  await clearFails(album.id, ipKey)

  const jar = await cookies()
  const options = rsvpCookieOptions(await getOrigin())
  jar.set(accessCookie(album), album.accessKey, options)
  if (!jar.get(deviceCookie)) jar.set(deviceCookie, makeToken(18), options)
  return json({ ok: true })
}

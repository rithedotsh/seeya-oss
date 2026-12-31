import { createHash } from 'node:crypto'
import { cookies } from 'next/headers'
import { rsvpCookieOptions } from '@/lib/form'

export const commentCookie = 'seeya_comment'
export const MAX_COMMENT_LENGTH = 500
// A few hundred notes is a lot for one party; this only stops scripted floods.
export const MAX_COMMENTS_PER_EVENT = 400

export const commentCookieOptions = rsvpCookieOptions

export const commentOwnerKey = (device: string) => createHash('sha256').update(`comment:${device}`).digest('base64url')

/** The owner key of the current browser, so the invite can show a delete button on its own comments. */
export async function myCommentKey() {
  const device = (await cookies()).get(commentCookie)?.value
  return device ? commentOwnerKey(device) : null
}

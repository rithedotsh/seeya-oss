// Seeya Enterprise Edition. Licensed under ee/LICENSE, not the AGPL. See ee/README.md.
import { phoneKey } from '@/lib/form'
import { eeEnabled } from '@/ee/license'

// Confirmation texts go out through Twilio once these three are set and SEEYA_EE=1.
const SID = process.env.TWILIO_ACCOUNT_SID
const TOKEN = process.env.TWILIO_AUTH_TOKEN
const FROM = process.env.TWILIO_FROM_NUMBER

export const textsEnabled = eeEnabled && Boolean(SID && TOKEN && FROM)
// The opt-in wording only shows once texts can actually be sent.
export const textsOptIn = textsEnabled

export async function sendText(phone: string, body: string) {
  const digits = phoneKey(phone)
  if (!textsEnabled || !digits) return
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${SID}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${SID}:${TOKEN}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: `+1${digits}`, From: FROM!, Body: body }),
  })
  if (!res.ok) console.error('Text failed', res.status, await res.text())
}

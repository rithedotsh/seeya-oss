// Text-message confirmations, sent through your own Twilio account. Off until it is set up.
import { phoneDigits } from '@/lib/countries'

// Confirmation texts go out through Twilio once all three of these are set.
const SID = process.env.TWILIO_ACCOUNT_SID
const TOKEN = process.env.TWILIO_AUTH_TOKEN
const FROM = process.env.TWILIO_FROM_NUMBER

export const textsEnabled = Boolean(SID && TOKEN && FROM)
// The opt-in wording only shows once texts can actually be sent.
export const textsOptIn = textsEnabled

export async function sendText(phone: string, body: string, country: string | null) {
  const digits = phoneDigits(phone, country)
  if (!textsEnabled || !digits) return
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${SID}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${SID}:${TOKEN}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: `+${digits}`, From: FROM!, Body: body }),
  })
  if (!res.ok) console.error('Text failed', res.status, await res.text())
}

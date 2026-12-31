import { initBotId } from 'botid/client/core'

// Vercel BotID quietly checks that sign-ups come from a real browser (no puzzle for people).
// The server side is the captcha plugin in lib/auth.ts. Both only run on Vercel.
if (process.env.NEXT_PUBLIC_SEEYA_BOTID === '1') {
  initBotId({
    protect: [{ path: '/api/auth/sign-up/email', method: 'POST' }],
  })
}

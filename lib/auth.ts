import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { after } from 'next/server'
import { onSignIn, onSignInFailed, onSignup } from '@/lib/watch'
import { captcha } from 'better-auth/plugins'
import { checkBotId } from 'botid/server'
import { PRIVATE_RANGES } from '@/lib/client-ip'
import { pool } from '@/lib/db'
import { features } from '@/lib/features'
import { sendEmail, simpleEmail } from '@/lib/email'

// Runs insights work after the response is sent, so sign-in never waits on it.
function later(task: () => Promise<unknown>) {
  try {
    after(() => task().catch(() => {}))
  } catch {
    void task().catch(() => {})
  }
}

type HookCtx = { headers?: Headers; request?: Request; path?: string } | null | undefined
const headersOf = (ctx: HookCtx) => ctx?.headers ?? ctx?.request?.headers ?? null

export const auth = betterAuth({
  database: pool,
  baseURL:
    process.env.BETTER_AUTH_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : undefined),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    // FEATURE_SIGNUPS=false closes new sign-ups (existing hosts can still sign in).
    disableSignUp: !features.signups,
    // Forgot password: the link works once, for an hour, and signs out every other device.
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const { text, html } = simpleEmail({
        greeting: `Hi ${user.name || 'there'},`,
        lines: ['Someone asked to reset the password for your Seeya account. If it was you, pick a new one here.'],
        button: { label: 'Choose a new password', url },
        footer: "The link works for one hour. If you didn't ask for this, ignore this email and your password stays the same.",
      })
      await sendEmail({ to: user.email, subject: 'Reset your Seeya password', text, html })
    },
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          // Self-hosted: the public address of your install, e.g. https://party.example.com
          ...(process.env.SITE_URL ? [process.env.SITE_URL] : []),
          ...(process.env.VERCEL_URL
            ? [`https://${process.env.VERCEL_URL}`]
            : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  // Usage insights (only when SEEYA_INSIGHTS=1): new sign-ups, sign-ins and wrong passwords.
  databaseHooks: {
    user: {
      create: {
        after: async (user, ctx) => {
          const headers = headersOf(ctx)
          later(() => onSignup(user, { headers }))
        },
      },
    },
    session: {
      create: {
        after: async (session, ctx) => {
          if (ctx?.path?.startsWith('/sign-up')) return
          const headers = headersOf(ctx)
          later(() => onSignIn(session.userId, { headers, ip: session.ipAddress, userAgent: session.userAgent }))
        },
      },
    },
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/sign-in/email') return
      if (!(ctx.context.returned instanceof APIError)) return
      const email = typeof ctx.body?.email === 'string' ? ctx.body.email : ''
      const headers = headersOf(ctx)
      later(() => onSignInFailed(email, { headers }))
    }),
  },
  // Counts live in the database so every serverless instance shares them
  // (the default in-memory store resets per instance and barely limits anything).
  rateLimit: {
    enabled: process.env.NODE_ENV === 'production',
    storage: 'database',
    window: 60,
    max: 300,
    customRules: {
      '/sign-in/email': { window: 300, max: 10 },
      '/sign-up/email': { window: 3600, max: 5 },
      '/forget-password': { window: 3600, max: 5 },
      '/request-password-reset': { window: 3600, max: 5 },
    },
  },
  // Sign-ups must come from a real browser (Vercel BotID, invisible to people). Vercel only;
  // self-hosted installs rely on the rate limits above. Set SEEYA_BOTID=0 to switch it off.
  plugins: process.env.VERCEL && process.env.SEEYA_BOTID !== '0'
    ? [captcha({ provider: 'vercel-botid', checkBotId: () => checkBotId(), endpoints: ['/sign-up/email'] })]
    : [],
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  // Which header holds the visitor's IP for the limits above, matching lib/client-ip.ts.
  // Vercel sets its header itself, so visitors can't fake their IP to dodge limits. Self-hosted,
  // the right-most x-forwarded-for address that isn't a private proxy hop is used.
  advanced: {
    ipAddress: process.env.VERCEL
      ? { ipAddressHeaders: ['x-vercel-forwarded-for', 'x-forwarded-for'] }
      : { ipAddressHeaders: ['x-forwarded-for', 'x-real-ip'], trustedProxies: PRIVATE_RANGES },
  },
})

import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { after } from 'next/server'
import { onSignIn, onSignInFailed, onSignup } from '@/lib/watch'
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
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
})

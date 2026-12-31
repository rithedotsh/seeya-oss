import { betterAuth } from 'better-auth'
import { pool } from '@/lib/db'
import { features } from '@/lib/features'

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
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
})

// The public demo party at /demo: sample data only, reset every day (app/api/cron/demo).
export const DEMO_SLUG = 'demo'
export const DEMO_USER_ID = 'seeya-demo-host'
export const isDemo = (slug: string) => slug === DEMO_SLUG

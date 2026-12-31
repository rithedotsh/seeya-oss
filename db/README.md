# Database migrations

Seeya keeps its schema as numbered SQL files in `db/migrations/`. `pnpm db:setup`
(`scripts/migrate.mjs`) applies the ones a database hasn't had yet, in order, and records
each in the `seeya_migrations` table. It runs when the Docker image starts and before
each Vercel build, so upgrading is just pulling the new version.

## Changing the schema

1. Edit `lib/db/schema.ts` so the app's types match.
2. Add the next file, for example `db/migrations/0002_add_event_cover_color.sql`:

   ```sql
   ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "coverColor" text;
   ```

3. Run `pnpm db:setup` against your local database and check the app.

Rules:

- Never edit or rename a file that has been released. Fix mistakes with a new file.
- Each file runs inside one transaction, so a failing file changes nothing.
- Prefer `IF NOT EXISTS` / `IF EXISTS`, and add columns as nullable or with a default,
  so a file is safe on databases in slightly different states.
- Don't use `CREATE INDEX CONCURRENTLY` (it can't run in a transaction).

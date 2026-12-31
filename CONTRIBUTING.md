# Contributing to Seeya

Thanks for wanting to help. Seeya is meant to be the friendliest free way to invite
people to a party, so changes that make it simpler for hosts and guests are the most
welcome.

## Getting set up

See [Run it yourself](README.md#run-it-yourself) in the README. The quickest start is
`docker compose up`, or `pnpm install && pnpm dev` with a local Postgres.

## Good first contributions

- **Invite themes.** Themes are listed in `lib/invite.ts`, their animated backgrounds are in `components/invite/theme-layer.tsx`, and party-type defaults in `lib/templates.ts`.
- **Party games.** The baby photo game in `lib/baby.ts`, `components/baby/` and
  `app/tv/` is a good model for a new TV game.
- **Accessibility fixes and bug reports.**

## Rules of the road

- Never commit real guest data: names, phone numbers, photos, or database backups.
  Use made-up names and generated images in screenshots and tests.
- Never commit secrets. Put them in `.env` (it's gitignored) and add the name, with
  no value, to `.env.example`.
- Code in `/ee` is under a commercial license. Everything else is AGPL-3.0.
- Every pull request needs the [CLA](CLA.md) box ticked.

## Reporting a security problem

See [SECURITY.md](SECURITY.md). In short: please don't open a public issue. Email flowstateworks@gmail.com instead, and we'll reply
as soon as we can.

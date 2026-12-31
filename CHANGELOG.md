# Changelog

All notable changes to Seeya are listed here. Versions follow [Semantic Versioning](https://semver.org).

## [Unreleased]

### Added

- Optional usage insights, an `/admin` dashboard and abuse alerts, all off unless `SEEYA_INSIGHTS=1`.
- The Seeya logo in the README.

## [1.0.0] - 2026-12-31

The first open source release.

### Added

- Animated invites with themes, a countdown, add to calendar, maps, and a gift list or gift fund.
- One-link replies with adults, kids and their ages, food preferences and allergies. Personal reply links for each family.
- Host dashboard with live counts, filters, CSV export, guests you add by hand, and WhatsApp reminders.
- Party planning: tasks, a menu sized to the headcount, and a budget.
- Shared party album with a link and password, full-quality uploads (HEIC included), and zip download.
- TV slideshow and the Guess Who's the Baby game.
- Push notifications for hosts.
- Docker and docker compose setup, with a prebuilt image for amd64 and arm64 on GitHub Container Registry.
- Versioned database migrations, applied when the app starts.
- One storage layer for every upload: server disk, S3-compatible storage or Vercel Blob.
- Password reset by email over SMTP.
- `SITE_URL` read at runtime, and a `/api/health` endpoint for uptime checks.
- Unit tests, ESLint and CI.
- Feature flags: `FEATURE_ALBUM`, `FEATURE_GAMES` and `FEATURE_SIGNUPS`.
- A demo party seed (`pnpm db:seed`) with made-up guests and generated photos.
- Open core split: text-message confirmations live in `/ee` under a commercial license.

[1.0.0]: https://github.com/rithesh-commits/seeya-oss/releases/tag/v1.0.0

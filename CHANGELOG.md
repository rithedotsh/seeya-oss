# Changelog

All notable changes to Seeya are listed here. Versions follow [Semantic Versioning](https://semver.org).

## [Unreleased]

### Added

- Private messages: guests who replied can chat with the host on the invite, without an account. On for new parties, off for existing ones until the host turns it on under Invite, More options.
- Two new Seeya Games. Who Said It: everyone answers in secret, then the room guesses who wrote what. Photo Bingo: race to photograph three in a row, with photos going into the party album behind its password.
- Six more quiz packs, and packs to pick from in Zingers and Most Likely To.
- "Throw your own": guests who said they're coming get a link to start a party with the same look, after replying, after a game and in the album. "Sent with seeya" on the invite is now a link. `/admin` shows how many guests became hosts.
- Parties in any country: local phone numbers and WhatsApp links, date style, every time zone and a budget currency. Existing parties read as before until the host picks a country.
- 12 animated invite themes: rainbow, jungle, space, under the sea, little cloud, garden tea, taco night, candlelit supper, winter cabin, harvest, board games and retro arcade. Pick one under Invite, or from a matching party idea in Plan. See them all at `/themes`.
- Draw your own invite theme: one file of shapes and colors, no code. `pnpm check:themes` checks that it's safe, readable and light enough for older phones, and CI runs the same check. The guide is in `themes/README.md`.
- Pages for kids' birthdays, baby showers, game nights, potlucks and New Year's Eve, each with a button that starts a party with the to-dos, food and questions filled in. There is also a page for every party game.
- "What to bring": a list on the invite where guests claim a dish, so nothing comes twice.
- A sitemap and `robots.txt` with your server's own address (`SITE_URL`). Turned-off features are left out.
- Free party tools at `/tools`, with no account: a food calculator, an invitation wording maker and a to-do list with dates.
- Connect ChatGPT, Claude or another assistant to your server at `/mcp`. It can work out food, write wording, make a checklist and hand over a link to a filled-in invite. It can't see accounts, parties or guests. `/assistants` explains how.
- Links to a new party can carry its name, date, time and words.
- A help page at `/support`, and what's needed to list your own copy in the ChatGPT and Claude directories: `OPENAI_APPS_CHALLENGE` answers OpenAI's domain check, and the privacy page covers AI assistants and how long data is kept.
- With usage insights on, `/admin` shows how many visitors and hosts each search engine and AI assistant sent.
- A gray print shop card on a party's Invite tab, for hosts only. The shop runs only on seeya.events, and the card is a plain link to it. Hide it with `FEATURE_PRINT_LINK=off`.

### Changed

- Invites, albums, game rooms and host pages now tell search engines to stay out, and `robots.txt` asks AI crawlers not to open them.
- Text messages can go to any country your Twilio account allows, not only the US and Canada. Limit the countries in Twilio's Messaging geo permissions.

### Fixed

- Deleting a party now also deletes its cover photos and baby photos when files are kept on the server's disk or in S3. Before, only Vercel Blob copies were deleted.
- Deleting a party now also deletes the comments on its invite.
- Saving an invite no longer drops the end time of a party that ends at midnight or later.
- A new party less than 9 days away no longer starts with replies already closed.
- `FEATURE_GAMES=off` now also turns off the Seeya Games pages.
- The Plan page (party ideas, AI planner, to-dos, food and budget) had no link to it. It's now at the top of the Invite tab.
- A guest who can't come any more no longer keeps the dish or gift they claimed.
- Players with the same score in Seeya Games now share a place, and a tie for first is called a tie.
- Guests on the waitlist no longer count as coming on the invite.
- The stamp on a guest's reply ticket no longer covers the date and time, and shows on dark themes.

## [1.1.0] - 2026-12-31

### Added

- Optional usage insights, an `/admin` dashboard and abuse alerts, all off unless `SEEYA_INSIGHTS=1`.
- The Seeya logo in the README.
- Seeya Games: five party games for the TV, played on phones.
- A "who's coming" list, comments on invites, reminder and "album is up" emails, and a demo party at `/demo`.
- A downloadable invitation card with a QR code, in story and square shapes.
- A GIF maker on the host's album page.
- Party theme ideas with mood boards, and an optional AI party planner that runs on the host's own key.
- Guests can text, WhatsApp, email or copy their own reply link, see every reply made on their device at `/replies`, and get a lost link back with "Find my reply". Hosts can text a guest their link too.
- Emails to admins for each new host and party, a daily check and a weekly report, with a test button on `/admin`.
- Guests can report an invite or an album photo. Accounts in `SEEYA_ADMIN_EMAILS` review reports at `/admin/reports` and can take a party down or remove a photo.

### Changed

- Signed-in hosts can open the home page instead of being sent to their events.
- Simpler host and admin screens.
- All of Seeya is now open source under the AGPL. Text-message confirmations moved out of `/ee`, and the commercial license and the `SEEYA_EE` setting are gone. Texts turn on when the three `TWILIO_` settings are filled in, so clear them if you had them set but don't want texts.

### Security

- A reply can only be changed from the browser or personal link that made it. Before, anyone who knew a guest's phone number could overwrite their reply.
- Rate limits on sign-up, sign-in, password reset, replies, album uploads and password tries, album and baby game uploads, and party creation, shared across app instances.
- Album uploads must really be photos or videos: web pages, SVGs, programs and archives are refused, and each album has a storage cap.
- Stricter security headers, a minimum password length of 8, and updated dependencies.
- Behind a reverse proxy, limits use the right-most public address in `X-Forwarded-For`, so a guest can't dodge them by sending their own header.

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

[Unreleased]: https://github.com/rithedotsh/seeya-oss/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/rithedotsh/seeya-oss/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/rithedotsh/seeya-oss/releases/tag/v1.0.0

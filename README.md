<div align="center">

<img src="docs/media/logo.png" alt="seeya!" width="260">

### The open source Evite alternative, with party games for the TV

Send an animated invite, collect replies from one link, share photos, and play games on everyone's phones.<br>
Self-host it for free, or use it free at **[seeya.events](https://seeya.events)**.

[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)
[![Build](https://img.shields.io/github/actions/workflow/status/rithedotsh/seeya-oss/ci.yml?branch=main&label=build)](https://github.com/rithedotsh/seeya-oss/actions/workflows/ci.yml)
[![Self-host with Docker](https://img.shields.io/badge/self--host-Docker-2496ED?logo=docker&logoColor=white)](#quick-start)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

[Open a sample party](https://seeya.events/demo) · [Play the games](https://seeya.events/games) · [Watch the 1-minute demo](docs/media/demo.mp4) · [Self-host](#quick-start) · [Roadmap](#roadmap) · [Contribute](CONTRIBUTING.md)

<a href="docs/media/demo.mp4"><img src="docs/media/hero.gif" alt="A guest opens an animated invite and replies, guests share photos, and the TV runs a slideshow and a baby photo game" width="800"></a>

</div>

## Why Seeya

Party invite sites make money from your guests. Free invites come with ads, upsells
and "premium" envelopes, and your guest list is the product. Seeya is a party invite
app you can read, change and run yourself, built for parties at home: birthdays,
New Year's, baby showers, game nights.

- **Guests just tap a link.** No app, no account, no password. It works in WhatsApp,
  iMessage and any text app.
- **Hosts get real numbers.** Adults, kids and their ages, food preferences, allergies,
  and a list of who still hasn't replied, with a ready-made nudge message.
- **The party keeps going after the invite.** A shared album for everyone's photos, a
  TV slideshow, and a baby photo guessing game played on everyone's phones.
- **Your guests' data stays yours.** No ads, no tracking cookies, no data sales. A
  self-hosted install sends nothing to us or anyone else.

## 🎮 Seeya Games

**Game night on the TV, played on everyone's phones.** Open `/games` on a laptop or smart TV, guests
scan the code (or type it at `/play`), and you're playing. No app, no guest accounts, up to 24 players a
room. Try it at [seeya.events/games](https://seeya.events/games).

<img src="docs/media/games-tv-quiz.png" alt="A Quiz Rush question on the TV with four coloured answers" width="640">
<p>
  <img src="docs/media/games-phone-quiz.png" alt="The same question on a phone, as four big buttons" width="200">
  <img src="docs/media/games-phone-doodle.png" alt="Drawing on a phone in Doodle Dash" width="200">
  <img src="docs/media/games-tv-doodle.png" alt="The drawing appearing live on the TV" width="380">
</p>

| Game | How it plays | Players |
| --- | --- | --- |
| ⚡ **Quiz Rush** | Trivia in eleven packs, from food to movies to one for little kids. Tap the answer on your phone; faster right answers score more. | 1+ |
| 🎤 **Zingers** | Everyone writes the funniest answer to the same prompt, then votes. Names stay hidden until the reveal. | 3+ |
| 👉 **Most Likely To** | "Who's most likely to…" Point at a player. Score by agreeing with the room. | 3+ |
| 🎯 **Dial It In** | One player secretly sees a spot on a scale (Cold ↔ Hot) and gives a clue. Everyone slides to guess. | 2+ |
| ✏️ **Doodle Dash** | One phone draws, the TV shows it live, everyone races to type the answer. | 2+ |
| 💬 **Who Said It** | Everyone answers the same question in secret. Answers go up one at a time, and the room guesses who wrote each one. | 3+ |
| 📸 **Photo Bingo** | Nine things to find around the party. Snap each one, get three in a row. Photos can go into the party album, behind its password, and show on the TV. | 2+ |
| 👶 **Guess Who's the Baby** | Guests upload childhood photos before the party, then guess on the night. Lives on each party's Games tab. | Your guest list |

Under the hood, the rules are pure functions in [`lib/games/engine.ts`](lib/games/engine.ts) (tested in
`tests/party-games.test.ts`), rooms are three Postgres tables, every move runs inside a row lock so taps can't
race, and screens stay in sync by polling a tiny endpoint that answers "nothing changed" in a few
milliseconds. No extra services to run. Every question, prompt and drawing word is in
[`lib/games/content.ts`](lib/games/content.ts), so adding a pack is a one-file pull request.

## How it compares

|                                         | **Seeya** | Evite (free) | Paperless Post | Partiful | Gathio |
| --------------------------------------- | :-------: | :----------: | :------------: | :------: | :----: |
| Open source                             | ✅        | ❌           | ❌             | ❌       | ✅     |
| Self-host on your own server            | ✅        | ❌           | ❌             | ❌       | ✅     |
| No ads shown to guests                  | ✅        | ❌           | ✅             | ✅       | ✅     |
| Animated, themed invites                | ✅        | ✅           | ✅             | ✅       | ❌     |
| Shared photo album                      | ✅        | ✅           | –              | ✅       | ❌     |
| TV slideshow and party games            | ✅        | –            | –              | –        | ❌     |
| Co-hosts                                | ❌        | ✅           | ✅             | ✅       | –     |
| One message to every guest at once      | ❌        | ✅           | ✅             | ✅       | –     |
| Date poll                               | ❌        | –           | –             | ✅       | –     |
| iPhone and Android apps                 | ❌        | ✅           | ✅             | ✅       | –     |

<sub>Based on each product's public pages in December 2026 and January 2027. A dash means we found no mention of it. If something here is wrong
or out of date, please [open an issue](https://github.com/rithedotsh/seeya-oss/issues/new/choose)
and we'll fix it.</sub>

## Features

<table>
<tr>
<td width="33%" valign="top">
<img src="docs/media/invite-open.jpg" alt="An opened invite with a cover photo, the party name and the date">
<h4>Invites people open</h4>
An envelope that opens, animated themes, a live countdown, add to calendar, maps and a
gift list or gift fund.
</td>
<td width="33%" valign="top">
<img src="docs/media/rsvp.jpg" alt="The reply form with Going, Maybe and Can't go buttons">
<h4>One-tap replies</h4>
Going, maybe or can't go, how many adults and kids, food and allergies. Guests can change
their reply any time from their own link, and text, WhatsApp or email it to themselves.
</td>
<td width="33%" valign="top">
<img src="docs/media/invite-envelope.jpg" alt="A sealed envelope that says the hosts sent you something">
<h4>Made for group chats</h4>
One link for the whole group, or a personal link for each family. Rich previews in
WhatsApp and iMessage.
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/media/dashboard-replies.jpg" alt="The host dashboard with counts of adults, kids, maybes and people still to reply">
<h4>Every reply in one place</h4>
Live counts, filters for kids and allergies, CSV export, and guests you add yourself
after a phone call.
</td>
<td valign="top">
<img src="docs/media/tv-slideshow.jpg" alt="A party photo full screen on a TV">
<h4>Shared album and slideshow</h4>
Guests add photos and videos with a link and password, HEIC included. Download it all as a
zip, or play it on the TV.
</td>
<td valign="top">
<img src="docs/media/tv-baby-game.jpg" alt="Eight illustrated baby photos on a TV under the title Meet the babies">
<h4>Party games on the TV</h4>
Seven <a href="#-seeya-games">Seeya Games</a> played on phones, plus Guess Who's the Baby:
guests upload childhood photos and the TV does the big reveal.
</td>
</tr>
</table>

**16 animated themes to pick from**, 12 of them drawn from a single file each, so
[adding your own](themes/README.md) takes no code:

<img src="docs/screenshots/invite-themes.jpg" alt="Twelve invites, each with a different drawn theme: jungle, space, sea, moon and clouds, garden tea, tacos, candlelit supper, winter cabin, harvest, game night, arcade and rainbow" width="800">

There's also party planning (tasks, a menu sized to your headcount, a budget, theme ideas
and an optional AI planner on the host's own Claude key), private messages between
a guest and the host, push notifications when someone replies, one-tap WhatsApp reminders, and animated themes
in your choice of colors. Parties work in any
country, with local phone numbers, dates, time zones and budget currency.

## Quick start

You need Docker and about 1 GB of memory.

```bash
git clone https://github.com/rithedotsh/seeya-oss.git
cd seeya-oss
cp .env.example .env
# In .env, set BETTER_AUTH_SECRET (run: openssl rand -base64 32) and SITE_URL
docker compose up -d
```

Open http://localhost:3000 and create your host account. This pulls the prebuilt image
(`ghcr.io/rithedotsh/seeya`, for amd64 and arm64, so a Raspberry Pi works too). Postgres
runs next to the app, and the tables are created on first start. To build from source
instead, run `docker compose up -d --build`.

**Want to click around first?** Load a made-up demo party, with guests, replies, an album
and a baby photo game:

```bash
docker compose exec app node scripts/seed-demo.mjs
```

Then sign in as `demo@seeya.local` with the password `demo-party-2027`. Every name and
photo in it is invented.

### Or deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frithedotsh%2Fseeya-oss&env=DATABASE_URL,BETTER_AUTH_SECRET,CONTACT_EMAIL&envDescription=A%20Postgres%20URL%20(Neon%20works%20well)%2C%20a%20random%20secret%2C%20and%20the%20email%20shown%20on%20your%20privacy%20page&envLink=https%3A%2F%2Fgithub.com%2Frithedotsh%2Fseeya-oss%2Fblob%2Fmain%2F.env.example&project-name=seeya&repository-name=seeya)

You'll need a Postgres database (a free [Neon](https://neon.tech) one is fine) and a
[Vercel Blob](https://vercel.com/docs/vercel-blob) store for photos. The tables are
created on every deploy.

## Self-hosting guide

### Putting it on the internet

Point a domain at your server, set `SITE_URL` to that address, and put a reverse proxy
with HTTPS in front of port 3000. With [Caddy](https://caddyserver.com), the whole
config is:

```
party.example.com {
	reverse_proxy localhost:3000
	request_body {
		max_size 600MB
	}
}
```

With nginx, add `client_max_body_size 600m;` and pass `X-Forwarded-For`
(`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`), so rate limits and the
album's password lockout count tries per guest, not per proxy.

`SITE_URL` is read when the app starts, so after changing it run `docker compose up -d` to
restart. No rebuild needed. For uptime checks, `/api/health` returns 200 while the app can
reach its database.

### Photo storage

Every upload (album photos and videos, invite cover photos, baby game photos) goes to one
place. Pick it with environment variables:

| Storage | Set | Good for |
| --- | --- | --- |
| Server disk (default) | nothing, or `STORAGE_DIR` | One server. Docker keeps files in the `uploads` volume. |
| S3-compatible | `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, plus `S3_ENDPOINT` for R2, MinIO or B2 | Keeping files off the server. Videos upload straight to the bucket. |
| Vercel Blob | `BLOB_READ_WRITE_TOKEN` | Deploying on Vercel. Works from any host. |

Files stay private in every option: Seeya checks who's asking and streams each file itself,
with seeking for videos. S3 needs one CORS rule on the bucket. See
[docs/storage.md](docs/storage.md) for that, provider examples, and how to move between
options.

### Email

Set `SMTP_URL` (any provider: Resend, Postmark, Amazon SES, Gmail with an app password) and
`EMAIL_FROM` so hosts can reset a forgotten password. Without it, Seeya still works, and the
"Forgot your password?" page explains that this server can't send email yet.

### Feature flags

Every feature is on by default. Turn one off with an environment variable, and its
pages, links and API routes go away.

| Variable                 | Turns off                                             |
| ------------------------ | ----------------------------------------------------- |
| `FEATURE_ALBUM=off`      | The shared album and the TV slideshow                 |
| `FEATURE_GAMES=off`      | Seeya Games, the baby photo game and TV screens       |
| `FEATURE_SIGNUPS=off`    | New host sign-ups and the pages that invite new hosts |
| `FEATURE_PRINT_LINK=off` | The gray print shop card on a party's Invite tab      |

The print shop runs only on seeya.events, because someone has to print and ship the orders. Hosts see one gray card with a plain link to it. Guests never see it, and the link sends
nothing about your party or server.

### Backups and upgrades

Everything lives in two Docker volumes: `pgdata` (the database) and `uploads` (photos
and videos). Back up both, for example with
`docker compose exec db pg_dump -U seeya seeya > seeya.sql` and a copy of the `uploads`
volume.

To upgrade:

```bash
git pull
docker compose pull
docker compose up -d
```

`latest` is the newest release. Set `SEEYA_VERSION` in `.env` to pin a version (like `1.2.0`)
or to follow `edge`, the main branch.

Database changes are applied when the app starts.

### Telemetry

None. A self-hosted Seeya has no analytics and makes no calls home. It talks to the
services you set up, like S3, Vercel Blob, SMTP or push notifications. The only other
request it makes is for emoji images when it draws a link preview with an emoji in the
party name, from the jsDelivr CDN. Usage insights are off unless you set `SEEYA_INSIGHTS=1`,
and even then they stay in your own database (see below).

The optional AI planner is the one feature that talks to an AI company. It does nothing until a
host adds their own key, and then the host's browser calls Anthropic or OpenAI directly. Your
server never sees the key.

All settings are listed in [`.env.example`](.env.example).

### Usage insights (optional)

Set `SEEYA_INSIGHTS=1` to see how your install is used. Seeya then keeps a small log in your
own database: sign-ups, page views by route (never the secret part of invite or album links),
clicks on marked buttons, parties made, replies and uploads. It also counts how many
new hosts were a guest at someone's party first, and which search engine or AI assistant sent
people. There are no cookies or third-party scripts, browsers that send Global Privacy Control or Do Not Track are skipped,
IP addresses are only stored as a keyed hash that is wiped after 30 days, and everything is
deleted after 180 days. The Privacy page explains this to visitors only while it's on.

Accounts listed in `SEEYA_ADMIN_EMAILS` get a dashboard at `/admin`, a push notification for
each new host and party, and a warning when something looks like abuse: lots of wrong passwords,
many accounts from one network, reply floods or bulk uploads. Set `SEEYA_ALERT_WEBHOOK` to an
[ntfy](https://ntfy.sh) topic or a Slack or Discord webhook to get them there too.

With email set up (see Email above), the same people also get an email for each new host and
party. Set `SEEYA_ALERT_EMAILS` to send these somewhere else. **Tools → Send test emails** on
`/admin` checks that they arrive.

### AI assistants

ChatGPT, Claude and other assistants that support MCP can connect to `/mcp` on your server. They
can work out party food, write invitation wording, make a checklist and hand over a link to a
filled-in invite. There is no sign-in, because the tools can't read or change anything on your
server. `/assistants` shows people how to connect.

### Scheduled jobs (optional)

Seeya has no scheduler of its own. Set `CRON_SECRET` and have one (Vercel Cron, systemd, cron +
curl) call these with the header `Authorization: Bearer $CRON_SECRET`:

| Call | How often | What it does |
| --- | --- | --- |
| `GET /api/cron/guests` | Daily | Emails guests a reminder the day before, and a link once the album has photos |
| `GET /api/cron/digest` | Daily | Sends admins a security and usage check for the last 24 hours |
| `GET /api/cron/weekly` | Weekly | Emails admins a usage report (needs `SEEYA_INSIGHTS=1`) |
| `GET /api/cron/demo` | Daily | Restores the sample party at `/demo` |

For example, in a crontab:

```
0 9 * * * curl -fsS -H "Authorization: Bearer YOUR_SECRET" https://party.example.com/api/cron/guests
```

### Text messages (optional)

Set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_FROM_NUMBER` to text guests who leave
their mobile number a confirmation with their reply link. The form tells them so. Twilio bills you
for each message, and Seeya has daily limits per number, party and network. Texts can go
to any country your Twilio account allows, so in Twilio's Messaging geo permissions switch on only
the countries you expect guests from.

### Guest emails and the demo party

Guests can leave an email when they reply. With email set up, they get a copy of their reply with
a private link to change it, and they can ask for that link again with "Find my reply". The daily
guest job above adds a reminder the day before and a link once the shared album has photos. They also get a
note when the host answers their private message. Every email has an unsubscribe link, and hosts can switch these off per party. Without email, guests can
still text, WhatsApp or copy their link, and `/replies` lists every reply made on that device.

`/demo` opens a sample party anyone can try without an account. It is created on the first visit.
The daily demo job wipes visitors' replies and comments and restores the sample.

## Development

```bash
pnpm install
cp .env.example .env.local   # point DATABASE_URL at a local Postgres
pnpm db:setup
pnpm dev
pnpm db:seed                 # optional: the demo party
```

Before opening a pull request, run `pnpm typecheck`, `pnpm lint` and `pnpm test`. CI runs the
same checks, applies the database migrations to a real Postgres, and builds.

In development, album uploads are saved to `.album-local/`, so you don't need a Blob
store. Built with Next.js, React, Tailwind CSS, Postgres with Drizzle, and Better Auth.

## Free and open source

All of Seeya is open source under the AGPL: invites, replies, the album, the slideshow, the
games, the party planner and text messages. Host it yourself for free, with your own email and
text message accounts. Every feature on seeya.events is free today too. Printed cards and gifts from
its print shop cost money, and the shop isn't part of this code.

**Our promise:** a feature that is open source today stays open source.

## Roadmap

- [x] Local disk and S3-compatible storage for every upload
- [x] Password reset by email
- [x] A published Docker image and a health check endpoint
- [x] Seeya Games: trivia, a write-and-vote game, Most Likely To, a clue game and live drawing
- [x] More games and question packs: Who Said It, Photo Bingo and more packs for the rest
- [x] More invite themes, and a way for anyone to add one ([guide](themes/README.md))
- [ ] Co-hosts, a guest limit with a waitlist, and your own questions in games
- [ ] Translations
- [ ] One-click deploys for Railway, Render and Fly.io

Have an idea? [Open a feature request](https://github.com/rithedotsh/seeya-oss/issues/new/choose).

## Contributing

New invite themes, party games, translations, accessibility fixes and bug reports are
all welcome. An invite theme is the easiest start: one file of shapes and colors, no code
([how to draw one](themes/README.md)). For the rest, see [CONTRIBUTING.md](CONTRIBUTING.md) and issues labeled
[`good first issue`](https://github.com/rithedotsh/seeya-oss/labels/good%20first%20issue).

Pull requests need the [Contributor License Agreement](CLA.md) box ticked. You keep the
copyright to your work. The CLA lets the project use it in the hosted version at seeya.events
and offer the code under other licenses, while this repository stays AGPL.

Please read the [Code of Conduct](CODE_OF_CONDUCT.md). To report a security problem,
see [SECURITY.md](SECURITY.md).

## License

[GNU AGPL v3.0](LICENSE), for everything in this repository. You can use, change and host Seeya
for free. If you run a modified version for other people, you must share your changes under the
same license.

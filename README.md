# seeya!

**Invites people actually reply to.** Seeya is a free, open source way to invite friends
to a party at home: one link on WhatsApp or text, real headcounts, gentle nudges, a
private shared photo album, and party games for the TV. No ads, no upsells sent to your
guests, and no selling their data.

Use it free at **[seeya.events](https://seeya.events)**, or run it on your own server.

<p>
  <img src="docs/screenshots/invite-envelope.png" alt="An invite opening as an envelope" width="260">
  <img src="docs/screenshots/invite-fireworks.png" alt="A New Year's invite with the Fireworks theme" width="260">
</p>
<img src="docs/screenshots/tv-baby-game.png" alt="The Guess Who's the Baby game on a TV" width="640">

## What it does

- **Invites that feel like opening a card.** Animated themes, a countdown, add to
  calendar, maps, and a one-tap reply. Guests don't need an account or an app.
- **Replies you can count on.** Who's coming, how many adults and kids, food
  preferences, and a list of people to nudge, with a ready-made WhatsApp or text message.
- **Party planning.** Tasks, a menu sized to your headcount, a budget, and a gift list
  where guests can claim items, or a gift fund link.
- **Shared party album.** Guests add photos and videos from their phones with a link and
  password. Full quality, HEIC included, and you can download everything as a zip.
- **TV slideshow and games.** Play the album on the TV, or run Guess Who's the Baby:
  guests upload childhood photos, everyone guesses on their phone, and the TV does the
  big reveal.
- **Private by design.** Album pages aren't indexed by search engines, there are no
  tracking cookies, and self-hosted installs have no analytics at all.

## Run it yourself

### With Docker (recommended)

You need Docker and about 1 GB of memory.

```bash
git clone https://github.com/rithesh-commits/seeya-oss.git
cd seeya-oss
cp .env.example .env
# Edit .env: set BETTER_AUTH_SECRET (openssl rand -base64 32) and SITE_URL
docker compose up -d
```

Open http://localhost:3000 and create your host account. Postgres runs alongside the
app, the tables are created on first start, and everything is kept in two Docker
volumes: `pgdata` (the database) and `uploads` (album photos and videos). Back those up
to keep everything safe.

To put it on the internet, point a domain at the server and run a reverse proxy with
HTTPS in front of port 3000 (Caddy is the easiest). Set `SITE_URL` to that
address.

### On Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frithesh-commits%2Fseeya-oss&env=DATABASE_URL,BETTER_AUTH_SECRET,CONTACT_EMAIL&envDescription=A%20Postgres%20URL%20(Neon%20works%20well)%2C%20a%20random%20secret%2C%20and%20the%20email%20shown%20on%20your%20privacy%20page&envLink=https%3A%2F%2Fgithub.com%2Frithesh-commits%2Fseeya-oss%2Fblob%2Fmain%2F.env.example&project-name=seeya&repository-name=seeya)

You'll need a Postgres database (a free [Neon](https://neon.tech) one is fine) and a
Vercel Blob store for photos. The tables are created automatically on each deploy.

### For development

```bash
pnpm install
cp .env.example .env.local   # point DATABASE_URL at a local Postgres
pnpm db:setup
pnpm dev
```

In development, album uploads are saved to `.album-local/` so you don't need a Blob
store. All settings are listed in [`.env.example`](.env.example).

### Photo storage

The shared album can keep files on the server's disk (`ALBUM_LOCAL_FILES=1`) or in
[Vercel Blob](https://vercel.com/docs/vercel-blob), which works from any host.
Invite cover photos and the baby photo game currently need Vercel Blob
(`BLOB_READ_WRITE_TOKEN`). Support for S3-compatible storage is a welcome contribution.

## Free and paid

Seeya is **open core**. Everything guests touch, including invites, replies, the album,
the slideshow and the games, is open source under the AGPL and free on seeya.events.

A few extras that cost real money to run or matter mostly to businesses live in
[`/ee`](ee/README.md) under a separate commercial license, and power the paid plans on
seeya.events. Today that's text-message confirmations. Planned: custom domains, more
storage, removing the Seeya branding, co-hosts and planner accounts. The free edition
never needs anything in `/ee`.

## Contributing

New invite themes, party games, accessibility improvements and bug fixes are all welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md). Every pull request needs the
[Contributor License Agreement](CLA.md) box ticked.

## License

- Everything outside `/ee`: [GNU AGPL v3.0](LICENSE). You can use, change and host
  Seeya for free. If you run a modified version for other people, you must share your
  changes under the same license.
- Everything inside `/ee`: [Seeya Enterprise Edition License](ee/LICENSE).
- "Seeya" and the Seeya logo are the project owner's trademarks. If you run a modified
  version publicly, please give it a different name.

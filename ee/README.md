# Seeya Enterprise Edition (`/ee`)

Everything in this folder is **not** open source. It is licensed under
[`ee/LICENSE`](./LICENSE): free to try in development, but running it in production
needs a commercial agreement. The rest of Seeya (invites, RSVPs, the shared album,
the TV slideshow and the party games) is AGPL-3.0 and always will be.

These features only switch on when `SEEYA_EE=1` is set. Without it, Seeya runs as
the fully open source version and the code here is never used.

## What lives here

| Feature | Folder | Status |
| --- | --- | --- |
| Text-message RSVP confirmations (Twilio) | `ee/sms` | Built, off by default |

Nothing else is planned for this folder. New features go in the open source part of Seeya.

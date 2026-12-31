# Seeya Enterprise Edition (`/ee`)

Everything in this folder is **not** open source. It is licensed under
[`ee/LICENSE`](./LICENSE): free to try in development, but running it in production
needs a commercial agreement. The rest of Seeya (invites, RSVPs, the shared album,
the TV slideshow and the party games) is AGPL-3.0 and always will be.

These features only switch on when `SEEYA_EE=1` is set. Without it, Seeya runs as
the free edition and the code here is never used.

## What lives here

| Feature | Folder | Status |
| --- | --- | --- |
| Text-message RSVP confirmations (Twilio) | `ee/sms` | Built, off by default |

## Planned for Seeya Cloud

These are the features that pay for the hosted version at seeya.events. They will
be added here as they're built:

- Custom domains for invite links
- More photo and video storage for the shared album
- Removing the Seeya branding from invites
- Text-message reminders before the party
- Co-hosts who can manage the same event
- Planner accounts for running many events

Free, generous features that guests touch should stay in the open core. If a
feature only matters to businesses or costs real money per use, it belongs here.

# Changelog

## 4.1.0 (2026-12-22)

- New look inspired by Apple Watch and WHOOP: concentric rings for habits, focus and streak, a circular focus timer, ring-style calendar and gauge tiles.
- Pitch black dark theme and a separate, warm "paper" light theme (not just an inverse of dark).
- Choose Dark, Light or Auto, then an accent: a colourful set (Activity, Ocean, Sunset, Aurora, Berry, Forest) or shades of one colour. Offered on the sign-in screen and the welcome step, and in Settings. Stored per device.
- New daily focus goal setting (synced). Firestore rules now allow the `focusGoal` field.
- Fixed outdated text and a few spacing issues.

## 4.0.0

- Multi-user: anyone can sign in with Google and gets a private data space. Cloud sync is optional.
- Onboarding asks for a name (pre-filled from Google) and offers starter habit packs.
- Name and daily cue are editable in Settings. Personal defaults removed.
- Faster real-time sync across devices (changes are pushed after about 300 ms).
- Account controls: sign out, sign out and clear this device, delete account and cloud data.
- Installable app (PWA) with offline support.
- Split into `index.html`, `styles.css` and `app.js`, with a strict Content-Security-Policy (no inline scripts).
- Stricter Firestore rules with field validation and size limits.
- Added tests (static checks, logic, two-device sync simulation), CI, deployment scripts and docs.

## 3.x

- Analytics, insights, weekly reviews, focus timer, themes, archive, and bug fixes. See the Git history.

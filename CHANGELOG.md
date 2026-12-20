# Changelog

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

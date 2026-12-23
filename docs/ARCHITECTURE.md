# Architecture

## Overview

```
Browser (index.html + app.js)  ── local-first ──>  localStorage ("habits-v2")
        │
        └── optional ──>  Firebase Auth (Google)  +  Cloud Firestore
```

The app always reads and writes local storage first, so it is fast and works offline. When cloud sync is configured and you are signed in, it mirrors changes to Firestore and listens for changes from your other devices.

## Data in Firestore

| Path | Contents |
| --- | --- |
| `users/{uid}/data/meta` | `name`, `anchor` (daily cue), `onboarded`, `habits`, `dates`, `reviews`, preferences (`tlen`, `focusGoal`, `sound`, `keys`), `lastBackup`, `epoch`, `v`, `_u` |
| `users/{uid}/days/{YYYY-MM}` | `{ days: { "YYYY-MM-DD": { done, rest, energy, note, todos, focus, sn, fb, _u, _c } } }` (at most 31 days) |

Splitting logs by month keeps each document small and each write cheap. `firestore.rules` allows only the owner to read and write, validates the allowed fields on `meta`, requires the `days` documents to be named `YYYY-MM` with at most 31 days, and denies everything else.

## Sync algorithm

- **Change tracking.** On every save the app computes a content hash for each day (`_c`) and for the settings. When the hash changes it stamps a timestamp (`_u`). A day is "dirty" when its `_u` is newer than the last value known to be synced.
- **Push.** About 300 ms after a change, dirty days are written to their month documents (merged), and changed settings are written to `meta`.
- **Pull.** Two Firestore listeners (settings, and all day documents) apply remote changes. For each day, the newer `_u` wins. Identical content just adopts the remote timestamp, which prevents endless write loops.
- **First sign-in on a device.** Days that exist both locally and in the cloud are merged (ticks combined, focus time and energy kept, notes joined) so nothing is lost. Cloud settings win.
- **Reset.** Resetting bumps an `epoch` stored in `meta`. Other devices that see a newer epoch clear their local days and re-sync.
- **Offline.** Failed pushes are retried when the browser comes back online.
- **Account switch.** If a device last held another account's data, the app asks before merging it into the new account.

## Appearance

The look (theme and accent) is stored per device in `localStorage` under `habits-look`, not in Firestore, because people often want a different theme on each device. `boot.js` reads it before first paint and sets `data-theme`, `data-mode`, `data-palette` and `data-hue` on the `<html>` element. `styles.css` turns those attributes into the colour tokens: dark is pure black with hairline edges, light is warm paper with soft shadows, and three accent colours (`--a1`, `--a2`, `--a3`) drive the rings and charts.

## Security model

- Per-user isolation is enforced by Firestore rules, not by the client.
- The Firebase web config is public by design.
- The page's Content-Security-Policy forbids inline scripts and `eval`. All user text is rendered with `textContent`.
- Account deletion re-authenticates the user, deletes their Firestore documents, then deletes the Firebase account.

## Files

- `index.html`, `styles.css`, `app.js`: the app.
- `boot.js`: applies the saved theme before first paint.
- `config.js`: Firebase config (or `null` to disable sync).
- `sw.js`, `manifest.webmanifest`, `icons/`: offline use and installing.
- `scripts/`: dev server, site build, single-file bundle and deployment checks.
- `tests/`: static checks, logic tests, sync simulation.

## Known limits

- A very large history will eventually need pagination of the days listener.
- Conflicts within a single day resolve by last write, with no field-level merge after the first sign-in.
- Clocks that are far apart can make "last write wins" pick the wrong edit.

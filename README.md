# ☕ Daily: a private habit and focus tracker

Daily is an open source habit tracker with streaks, a focus timer, weekly reviews and detailed analytics. It works fully on one device with no account, and with a free Firebase backend it keeps your habits and history in real-time sync across your phone, tablet and computer. Tick a habit on your phone and it appears on your computer within a second or two.

No framework, no build step, no ads and no trackers. It is plain HTML, CSS and JavaScript.

## Pick your look

![Five looks: dark and light themes with colourful or single-colour accents](docs/screenshots/looks.png)


## Features

**Daily use**
- Habit checklist with a minimum "bad day" version, per-habit streaks and core habits that decide your streak.
- Apple Watch style rings for habits, focus time and streak, and a one-tap "Start with…" button.
- Choose Dark (pitch black) or Light (warm paper), then a colourful accent set or shades of one colour.
- One-off tasks, a daily log with a 1 to 5 energy rating and notes, and countdowns to key dates.
- Rest days that pause a streak without breaking it, and habits you can archive without losing history.
- Focus timer with 15, 30, 45 and 60 minute presets plus a custom length. Minutes are logged against the habit, and a running timer survives a reload.

**Progress**
- 7, 30 and 90 day views with consistency, completion, streaks, perfect days, focus time and energy.
- A 16-week activity heatmap, an editable calendar, weekly and weekday charts and a per-habit breakdown.
- Generated insights, weekly reviews and CSV export.

**Accounts and sync (optional)**
- Sign in with Google. First-time users are asked for their name (pre-filled from Google) and can start from a habit pack.
- Real-time sync across devices, per-day conflict handling, and full offline use that catches up when you reconnect.
- Sign out, sign out and clear a shared device, or delete your account and all cloud data.

**Product basics**
- Installable as an app on Android, iPhone and desktop, and works offline.
- Keyboard shortcuts and accessibility basics.
- Backup download, file import and undo for destructive actions.

## Try it

https://harsh-k-117.github.io/The-daily/

## How it works

The app saves to your device first and syncs to Firestore in the background. Each day's log is synced separately and the most recent edit wins. Details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Privacy and security

Your data belongs to you. See the [privacy notes](https://harsh-k-117.github.io/The-daily/privacy.html) and [SECURITY.md](SECURITY.md). Please report vulnerabilities privately.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).

## License

MIT. See [LICENSE](LICENSE).
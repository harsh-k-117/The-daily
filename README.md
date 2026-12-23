<p align="center">
  <img src="icons/social-preview.png" alt="Daily: close your rings. A private habit and focus tracker that syncs everywhere." width="100%">
</p>

<h1 align="center">☕ Daily</h1>

<p align="center">
  A private habit and focus tracker with streaks, weekly reviews and detailed analytics.<br>
  <a href="https://harsh-k-117.github.io/The-daily/"><strong>Open the app »</strong></a>
</p>

Daily works fully on one device with no account. Sign in with Google and your habits and history sync in real time across your phone, tablet and computer. It is plain HTML, CSS and JavaScript, with no framework, no ads and no trackers.

![Today screen in the dark theme, with rings, streak and focus timer](docs/screenshots/today-desktop-dark.png)

## Features

**Every day**
- Habit checklist with a minimum "bad day" version, per-habit streaks and core habits that decide your overall streak.
- Rings for habits, focus time and streak, and a one-tap "Start with…" button.
- Focus timer with preset and custom lengths, logged against the habit. A running timer survives a reload.
- One-off tasks, a daily log with energy rating and notes, and countdowns to key dates.
- Rest days that pause a streak, and habit archiving that keeps your history.

**Progress**
- 7, 30 and 90 day views, a 16-week heatmap and an editable calendar.
- Weekly, weekday and per-habit charts, generated insights, weekly reviews and CSV export.

**Sync and privacy**
- Optional Google sign-in, real-time sync and full offline use.
- Backup, import and undo. You can delete your account and cloud data at any time.
- Installable on Android, iPhone and desktop.

## On your phone

<p align="center">
  <img src="docs/screenshots/signin-mobile.png" alt="Sign-in screen on a phone" width="30%">
  <img src="docs/screenshots/today-mobile.png" alt="Today screen on a phone" width="30%">
  <img src="docs/screenshots/progress-mobile.png" alt="Progress screen on a phone" width="30%">
</p>

## Make it yours

Choose a dark or light theme, then a colourful accent set or shades of one colour.

![Five looks: dark and light themes with colourful or single-colour accents](docs/screenshots/looks.png)

![Today screen in the light theme](docs/screenshots/today-desktop-light.png)

## Getting started

1. [Open the app](https://harsh-k-117.github.io/The-daily/) and sign in, or start without an account.
2. Add your habits or pick a starter pack, and mark the ones that matter most as core.
3. Tick habits as you go and use the focus timer for timed work.
4. Check the Progress tab for your weekly review.

![Welcome setup screen](docs/screenshots/welcome-desktop.png)

<details>
<summary><strong>More screenshots: Progress and Settings</strong></summary>
<br>
<p align="center">
  <img src="docs/screenshots/progress-desktop-dark.png" alt="Progress analytics on desktop" width="49%">
  <img src="docs/screenshots/settings-desktop-dark.png" alt="Settings on desktop" width="49%">
</p>
</details>

## Run or host it yourself

With Node 18 or newer:

```bash
git clone https://github.com/harsh-k-117/The-daily.git
cd The-daily
npm run serve   # http://localhost:8080
npm test
```

To deploy your own copy with cloud sync, follow the [deployment guide](docs/DEPLOY.md).

## How it works

The app saves to your device first and syncs to Firestore in the background. Each day's log syncs separately and the most recent edit wins. See the [architecture notes](docs/ARCHITECTURE.md).

## Contributing and security

Contributions are welcome: read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). See also the [privacy notes](https://harsh-k-117.github.io/The-daily/privacy.html).

## License

[MIT](LICENSE) © 2026 Harsh Kulkarni

# Contributing

Thanks for helping! This is a small, dependency-free project: plain HTML, CSS and JavaScript, plus Firebase for the optional backend.

## Set up

```bash
git clone https://github.com/YOUR-USERNAME/daily-habits.git
cd daily-habits
npm test          # no install needed, only Node 18+
npm run serve     # http://localhost:8080
```

Cloud sync is off by default. To work on it, follow [docs/DEPLOY.md](docs/DEPLOY.md) with your own Firebase project and put its values in `config.js` (do not commit real keys to a shared branch).

## Project layout

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The app |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and installing |
| `firestore.rules` | Backend security rules |
| `tests/` | Static checks, logic tests, two-device sync simulation |
| `scripts/` | Dev server, site build, single-file bundle, deployment checks |
| `docs/` | Deployment guide and architecture notes |

## Guidelines

- Keep the Content-Security-Policy strict: no inline scripts, no `eval`, and insert user text with `textContent`.
- If you change what is written to Firestore, update `firestore.rules`, `docs/ARCHITECTURE.md` and the tests. `tests/static.test.js` checks that the rules and the app agree.
- Add a test for behaviour you change. `tests/harness.js` runs the app with a fake DOM and a fake Firestore.
- Keep the monochrome look and the accessibility basics (labels, focus states, keyboard support, reduced motion).
- Write user-facing text in sentence case.

## Submitting changes

1. Fork, create a branch, make your change.
2. Run `npm test`, and try the app in a browser at desktop and phone widths.
3. Open a pull request using the template. Small, focused pull requests are easiest to review.

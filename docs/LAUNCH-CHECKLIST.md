# Launch checklist

A short list for making the repository look finished and easy to find.

## 1. Fill in the placeholders (2 minutes)

```bash
node scripts/personalize.js --user YOUR-GITHUB-USERNAME --repo YOUR-REPO-NAME --name "Your Name" --contact you@example.com
git add -A && git commit -m "Personalize project details" && git push
```

This updates the licence, README links and badges, the privacy page contact, the social-sharing tags in `index.html`, `package.json` and the changelog date.

## 2. Repository settings on GitHub

- **About (gear icon on the repository page):** add a description, set the website to your live URL, and add topics such as `habit-tracker`, `productivity`, `pwa`, `firebase`, `offline-first`, `vanilla-js`, `github-pages`, `open-source`.
- **Settings → General → Social preview:** upload `icons/social-preview.png` (1280 × 640). This is the image shown when the link is shared.
- **Settings → General → Features:** make sure **Issues** is on. Turn on **Discussions** if you want questions in one place.
- **Settings → Code security:** turn on **Private vulnerability reporting** (needed for `SECURITY.md`).
- **Settings → Branches:** optionally protect `main` and require the CI check to pass.
- **Settings → Pages:** confirm the site is published from the branch or the Actions workflow you chose.

## 3. Make a release

1. **Releases → Draft a new release.**
2. Create a tag `v4.0.0`, title it `Daily 4.0.0`, and paste the 4.0.0 entry from `CHANGELOG.md`.
3. Publish. Later releases should bump the version in `package.json` and `CHANGELOG.md` first.

## 4. Refresh the screenshots when the interface changes

1. In a private browser window on your live site, open **Settings → Your data → Import file** and choose `docs/demo-backup.json`. Dates in that file end on the day it was generated, so regenerate or edit it if you want current-looking charts.
2. Capture the Today and Progress pages at desktop width, and at phone width, in dark and light themes.
3. Save them over the files in `docs/screenshots/` and commit.

## 5. Final checks

```bash
npm test
node scripts/check-site.js https://YOUR-USERNAME.github.io/YOUR-REPO/ --backend
```

Both should pass, and the site check should show no placeholder warnings.

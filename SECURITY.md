# Security policy

## Reporting a vulnerability

Please do not open a public issue for security problems. Use GitHub's **Report a vulnerability** button
(Security tab > Advisories) on this repository, or contact the maintainer privately. You should get a reply
within a few days.

## How the app is protected

- **Per-user data isolation.** Firestore rules allow a signed-in user to read and write only
  `users/{their own uid}/...`. Everything else is denied. Rules also validate fields and limit sizes.
- **No inline scripts.** The Content-Security-Policy allows scripts only from the site itself and the Firebase
  and Google sign-in hosts. There is no `eval`, no inline event handlers, and user text is always inserted with
  `textContent`, never as HTML.
- **No secrets in the repository.** The Firebase web config is public by design. Access is controlled by sign-in
  and the rules, not by hiding the config.
- **Local data hygiene.** "Sign out and clear this device" removes the local copy after the latest changes have synced.

## Known limitations

- GitHub Pages cannot set HTTP security headers, so the policy is delivered with a `<meta>` tag. That means
  `frame-ancestors` (clickjacking protection) cannot be enforced.
- Firebase App Check is not enabled by default. For a busy public deployment, consider adding it to reduce abuse
  of your Firebase quota.
- Anyone with access to your unlocked device can read the local copy of your data.
- Rules cannot validate the contents of every nested field. The app treats all stored data as untrusted when it loads.

## Supported versions

Only the latest release receives security fixes.

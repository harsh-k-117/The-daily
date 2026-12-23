# Deployment guide

This guide takes you from the downloaded project to a live, secure app with real-time sync. It has three parts:

- **Backend:** a free Firebase project that handles Google sign-in and stores each user's data.
- **Frontend:** the website files, hosted free on GitHub Pages.
- **Checks:** automated and manual tests that prove it works and is locked down.

Plan on about 30 minutes. Menu names in the Firebase and GitHub consoles change from time to time, so if a label differs slightly, look for the closest match.

You will need a Google account, a GitHub account, and optionally Node.js 18 or newer on your computer (for the automated checks).

---

## Part 0. Decide how you will run it

| Option | What you get | What to do |
| --- | --- | --- |
| **Device only** | Works in one browser, no accounts, no sync | Do Part 3 only (and skip the Firebase config) |
| **Your own synced copy** | Sync across your own devices | Do Parts 1 to 5 |
| **Public app for other people** | Anyone can sign in and gets private data | Do Parts 1 to 5, then read Part 8 |

---

## Part 1. Get the code onto GitHub

1. Sign in to GitHub and click **New repository**. Name it, for example, `daily-habits`. Choose **Public** (free GitHub Pages sites need a public repository).
2. Add the project files at the **top level** of the repository, so `index.html` is in the root. Either:
   - On the repository page, choose **Add file → Upload files**, drag in everything from the project folder (including the `icons`, `docs`, `scripts`, `tests` and `.github` folders), and commit; or
   - Use git:
     ```bash
     cd daily-habits
     git init
     git add .
     git commit -m "Initial commit"
     git branch -M main
     git remote add origin https://github.com/YOUR-USERNAME/daily-habits.git
     git push -u origin main
     ```
3. Open `LICENSE` and replace `YOUR NAME` with your name.

**Expected result:** the repository shows `index.html`, `app.js`, `styles.css`, `config.js` and the other files in its root.

---

## Part 2. Backend: create the Firebase project

### 2.1 Create the project
1. Go to <https://console.firebase.google.com/> and sign in with Google.
2. Click **Create a project** (or **Add project**), enter a name such as `daily-habits`, and continue.
3. When asked about Google Analytics, you can turn it off. The app does not use it.
4. Click **Create project**. New projects start on the free **Spark** plan, which needs no payment details.

### 2.2 Register a web app and copy its config
1. On the project home page, click the **Web** icon (`</>`).
2. Enter a nickname (for example `daily-web`). Leave **Firebase Hosting** unchecked. Click **Register app**.
3. You will see a code block with `firebaseConfig`. Copy these four values somewhere safe:
   - `apiKey`
   - `authDomain` (looks like `your-project.firebaseapp.com`)
   - `projectId`
   - `appId`
4. Click **Continue to console**.

These values are public identifiers, not secrets. Your data is protected by sign-in and the security rules in step 2.5.

### 2.3 Turn on Google sign-in
1. In the left menu, open **Build → Authentication** and click **Get started**.
2. On the **Sign-in method** tab, choose **Google**.
3. Switch **Enable** on, pick a **Project support email**, and click **Save**.

### 2.4 Authorise your website's address
1. Still in Authentication, open **Settings → Authorized domains**.
2. Click **Add domain** and enter `YOUR-USERNAME.github.io` (the domain only, with no `https://` and no path).
3. If you will use a custom domain later, add that too. `localhost` is already allowed for local testing.

Skipping this step causes the "unauthorized domain" error when signing in.

### 2.5 Create the database and publish the security rules
1. Open **Build → Firestore Database** and click **Create database**.
2. If asked for an edition, choose **Standard**. Pick a location close to your users. **You cannot change it later.**
3. Choose **Start in production mode** (this denies all access until rules are published) and click **Create**.
4. Publish the rules. Pick one way:

   **Option A: paste in the console**
   1. Open the **Rules** tab.
   2. Delete what is there, paste the full contents of `firestore.rules`, and click **Publish**.

   **Option B: Firebase CLI**
   ```bash
   cp .firebaserc.example .firebaserc        # then edit it and put in your project ID
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules
   ```

**Expected result:** the Rules tab shows your rules, with a recent "Published" time.

### 2.6 Optional hardening
- **Restrict the API key by website.** In <https://console.cloud.google.com/>, select your project, go to **APIs & Services → Credentials**, open the **Browser key** that Firebase created, and under **Application restrictions** choose **Websites**. Add `https://YOUR-USERNAME.github.io/*` and `http://localhost/*`. Leave API restrictions alone, because Firebase needs several services.
- **Watch usage.** The Spark plan includes a generous daily free quota for Firestore. Check **Firestore → Usage** now and then. If you ever move to a paid plan, set a budget alert first.

---

## Part 3. Frontend: configure and publish the site

### 3.1 Add your Firebase config
Open `config.js` in the repository and replace its contents with your values:

```js
window.DAILY_FIREBASE_CONFIG = {
  apiKey: "AIza...your key...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  appId: "1:1234567890:web:abcdef123456"
};
```

Commit the change. (To run without cloud sync, leave `config.js` set to `null`.)

### 3.2 Publish with GitHub Pages (simplest option)
1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose the **`main`** branch and the **`/ (root)`** folder, then click **Save**.
4. Wait a few minutes. The page shows your address, `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

### 3.3 Alternative: deploy with GitHub Actions
Use this if you prefer not to commit your config. The workflow runs the tests, builds the site, and deploys it.

1. **Settings → Pages → Source:** choose **GitHub Actions**.
2. **Settings → Secrets and variables → Actions → Variables → New repository variable.** Add:
   - `USE_ACTIONS_DEPLOY` = `true`
   - `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID` with your values
3. Push to `main`, or run **Actions → Deploy to GitHub Pages → Run workflow**.

Use variables, not secrets: these values end up in the public site anyway.

### 3.4 Run it locally (optional)
```bash
npm run serve        # http://localhost:8080
npm test             # all automated tests
```

---

## Part 4. Automated checks

Run these from the project folder. They need Node 18 or newer and nothing else.

### 4.1 Tests
```bash
npm test
```
**Expected:** `ALL TESTS PASSED`. They verify the Content-Security-Policy, that the Firestore rules match what the app writes, the account flows, and a two-device sync simulation.

### 4.2 Site and backend check
```bash
node scripts/check-site.js https://YOUR-USERNAME.github.io/YOUR-REPO/ --backend
```
**Expected:** all lines `PASS`, including:
- `Served over HTTPS`
- `CSP blocks inline and eval scripts`
- `config.js has all four Firebase values`
- `Firestore refuses unauthenticated reads (403)`

If you see `Firestore ALLOWED an unauthenticated read`, your rules are not published. Redo step 2.5 straight away.

---

## Part 5. Manual checks

### 5.1 Sign-in and onboarding
1. Open your site in a private window. You should see **Welcome to Daily** with **Continue with Google** and **Use without an account**.
2. Click **Continue with Google** and choose an account.
3. You should be asked **What should we call you?** with your Google first name filled in, plus a choice of starter habits.
4. Pick a pack and click **Get started**. Your name should appear in the greeting.

### 5.2 Real-time sync across devices
1. Open the site on your computer and on your phone, signed in to the same account.
2. On the phone, tick a habit. On the computer it should update within about one or two seconds, without a reload.
3. Type a note on the computer. It should appear on the phone shortly after.
4. In **Settings**, check the sync status says "Up to date".

### 5.3 Offline behaviour
1. Turn on airplane mode on one device and tick a habit. The cloud icon shows it is offline.
2. Turn the network back on. Within a few seconds the change should appear on your other device.

### 5.4 Security checks (Firebase Rules Playground)
In Firebase, open **Firestore Database → Rules → Rules Playground**.

| Test | Setup | Expected |
| --- | --- | --- |
| Not signed in | Simulation **get**, path `/users/alice/data/meta`, **Authenticated** off | **Denied** |
| Someone else's data | **get**, path `/users/bob/data/meta`, Authenticated on with user ID `alice` | **Denied** |
| Your own data | **get**, path `/users/alice/data/meta`, user ID `alice` | **Allowed** |
| Unknown path | **get**, path `/other/doc`, user ID `alice` | **Denied** |
| Bad month name | **set**, path `/users/alice/days/not-a-month`, user ID `alice`, data `{ "days": {} }` | **Denied** |

### 5.5 Account controls
Use a throwaway Google account for these.
1. **Sign out and clear this device.** The app should return to the welcome screen and local data should be gone. Signing back in should restore everything from the cloud.
2. **Delete account.** Tap it twice, then re-authenticate in the Google popup. Your cloud data and sign-in account are removed. Signing in again should start a brand-new, empty account.

### 5.6 Browser checks
1. Open DevTools (F12) → **Console**. Reload. There should be no red "Refused to…" security-policy errors.
2. **Application → Manifest** should show no errors, and **Service Workers** should show it as activated.
3. Run **Lighthouse** (DevTools → Lighthouse) for Performance, Accessibility, Best Practices and SEO, and fix anything you care about.

### 5.7 Install as an app
- **Android or desktop Chrome:** Settings → **Install app**, or the install icon in the address bar.
- **iPhone:** open the site in Safari, tap Share, then **Add to Home Screen**.

---

## Part 6. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| "Add *.github.io to Authorized domains" | Domain not authorised | Step 2.4 |
| "Firestore refused the request" or `permission-denied` | Rules not published, or a field mismatch | Publish `firestore.rules` (step 2.5) and run `npm test` |
| Sign-in popup does nothing | Popup blocked | Allow popups for the site |
| Google says the browser is not supported | Opened inside an in-app browser (for example inside a social app) | Open the link in Safari or Chrome |
| "Turn on Google sign-in in Firebase Authentication" | Provider not enabled | Step 2.3 |
| No cloud icon and Settings says "runs without a cloud backend" | `config.js` is still `null` or not deployed | Step 3.1, then redeploy |
| Site shows old content after an update | Cached copy | Hard refresh (Ctrl or Cmd + Shift + R). The app checks for updates on every load |
| Console shows "Refused to…" | Content-Security-Policy blocking something | Check the blocked address, and add it to the policy in `index.html` only if you trust it |
| Writes fail late in the day | Free daily quota used up | Check **Firestore → Usage**. It resets daily |
| GitHub Actions run fails at deploy | Pages source not set to GitHub Actions | Step 3.3 |

---

## Part 7. Updating the app

1. Change files in the repository (or pull from the upstream project) and commit to `main`.
2. With branch deployment, Pages republishes automatically. With Actions, the workflow runs the tests first, then deploys.
3. If you changed what is stored in Firestore, publish the updated `firestore.rules` **before** users load the new version.

---

## Part 8. Running it for other people

- **Data separation.** Every Google account gets its own space under `users/{their uid}`. Rules stop anyone reading or writing another user's data. Check this with the Rules Playground (step 5.4).
- **Privacy page.** Review `privacy.html` and add a way to contact you.
- **Quota.** All users share your project's free quota. As a rough guide, a typical user writes tens of times per day, so the free tier supports a few hundred daily users. Watch **Firestore → Usage**. If you grow beyond it, upgrade the plan and set a budget alert.
- **Abuse protection.** Consider adding Firebase App Check for a busy public deployment. It is not included here.
- **Backups.** Each user can download their own backup. Scheduled Firestore exports need a paid plan.
- **Support.** Enable GitHub Issues and Discussions, and turn on **private vulnerability reporting** under **Settings → Code security**.

## Part 9. Custom domain (optional)

1. In **Settings → Pages → Custom domain**, enter your domain and follow GitHub's DNS instructions. Enable **Enforce HTTPS**.
2. Add the domain to Firebase **Authentication → Settings → Authorized domains**.
3. If you restricted the API key (step 2.6), add the new domain there too.

/*
  Copies the website files into _site/ for deployment.
  If FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID and FIREBASE_APP_ID are set,
  it writes config.js from them (used by the GitHub Actions workflow). Otherwise config.js is copied as is.
*/
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const out = path.join(root, "_site");
const files = ["index.html", "privacy.html", "styles.css", "app.js", "boot.js", "config.js", "sw.js", "manifest.webmanifest"];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "icons"), { recursive: true });
for (const f of files) fs.copyFileSync(path.join(root, f), path.join(out, f));
for (const f of fs.readdirSync(path.join(root, "icons"))) fs.copyFileSync(path.join(root, "icons", f), path.join(out, "icons", f));
fs.writeFileSync(path.join(out, ".nojekyll"), "");
const e = process.env;
if (e.FIREBASE_API_KEY && e.FIREBASE_AUTH_DOMAIN && e.FIREBASE_PROJECT_ID && e.FIREBASE_APP_ID) {
  const cfg = { apiKey: e.FIREBASE_API_KEY, authDomain: e.FIREBASE_AUTH_DOMAIN, projectId: e.FIREBASE_PROJECT_ID, appId: e.FIREBASE_APP_ID };
  fs.writeFileSync(path.join(out, "config.js"), "window.DAILY_FIREBASE_CONFIG = " + JSON.stringify(cfg, null, 2) + ";\n");
  console.log("config.js written from environment variables.");
} else {
  console.log("No FIREBASE_* variables set, so config.js was copied unchanged.");
}
console.log("Site written to _site/ (" + fs.readdirSync(out).length + " entries).");

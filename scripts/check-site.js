/*
  Post-deployment checks.  Usage:
    node scripts/check-site.js https://YOUR-USERNAME.github.io/YOUR-REPO/        (site checks)
    node scripts/check-site.js https://YOUR-USERNAME.github.io/YOUR-REPO/ --backend   (also probes Firestore security)
*/
const vm = require("vm");
const base = (process.argv[2] || "").replace(/\/?$/, "/");
const backend = process.argv.includes("--backend");
if (!/^https?:\/\//.test(base)) { console.log("Usage: node scripts/check-site.js <site-url> [--backend]"); process.exit(2); }
let fails = 0, warns = 0;
const pass = (m) => console.log("PASS  " + m);
const fail = (m) => { fails++; console.log("FAIL  " + m); };
const warn = (m) => { warns++; console.log("WARN  " + m); };
const get = async (p) => { try { return await fetch(base + p, { redirect: "follow" }); } catch (e) { return { ok: false, status: 0, error: e.message }; } };

(async () => {
  console.log("Checking " + base + "\n");
  if (!/^https:\/\//.test(base) && !/localhost|127\.0\.0\.1/.test(base)) fail("Site is not served over HTTPS (Google sign-in and installing the app need it)");
  else pass("Served over " + (base.startsWith("https") ? "HTTPS" : "localhost"));

  const idx = await get("");
  if (!idx.ok) { fail("index.html returned " + idx.status + (idx.error ? " (" + idx.error + ")" : "")); process.exit(1); }
  const html = await idx.text();
  pass("index.html loads");
  /YOUR-USERNAME|YOUR-REPO|YOUR NAME|YOUR-CONTACT/.test(html) ? warn("index.html still has placeholders. Run: node scripts/personalize.js --user ... --repo ... --name ...") : pass("No leftover placeholders in index.html");
  /Content-Security-Policy/.test(html) ? pass("Content-Security-Policy is present") : fail("Content-Security-Policy meta tag is missing");
  const scriptSrc = (html.match(/script-src ([^;]+)/) || [])[1] || "";
  /unsafe-inline|unsafe-eval/.test(scriptSrc) ? fail("CSP allows inline or eval scripts") : pass("CSP blocks inline and eval scripts");

  for (const f of ["styles.css", "app.js", "boot.js", "sw.js", "privacy.html", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"]) {
    const r = await get(f); r.ok ? pass(f + " is reachable") : fail(f + " returned " + r.status);
  }
  const pv = await get("privacy.html");
  if (pv.ok && /YOUR-CONTACT|YOUR-USERNAME|YOUR-REPO/.test(await pv.text())) warn("privacy.html still has placeholders (add your contact details)");
  const m = await get("manifest.webmanifest");
  try { const j = await m.json(); j.name && j.icons && j.icons.length >= 2 && j.start_url ? pass("manifest is valid") : fail("manifest is missing name, icons or start_url"); }
  catch (e) { fail("manifest.webmanifest is not valid JSON"); }

  const c = await get("config.js");
  let cfg = null;
  if (!c.ok) fail("config.js returned " + c.status);
  else {
    const ctx = { window: {} }; ctx.window = ctx;
    try { vm.runInNewContext(await c.text(), ctx); cfg = ctx.DAILY_FIREBASE_CONFIG; } catch (e) { fail("config.js has a syntax error: " + e.message); }
    if (cfg === null) warn("config.js sets no Firebase config, so cloud sync is OFF (the app works on this device only)");
    else if (cfg) {
      const need = ["apiKey", "authDomain", "projectId", "appId"];
      const bad = need.filter((k) => !cfg[k] || /^YOUR_/.test(cfg[k]));
      bad.length ? fail("config.js still has placeholder or missing values: " + bad.join(", ")) : pass("config.js has all four Firebase values");
      if (!bad.length && cfg.authDomain !== cfg.projectId + ".firebaseapp.com" && !/\.(firebaseapp\.com|web\.app)$/.test(cfg.authDomain)) warn("authDomain looks unusual: " + cfg.authDomain);
    }
  }

  if (backend) {
    console.log("");
    if (!cfg || !cfg.projectId || /^YOUR_/.test(cfg.projectId)) fail("Cannot probe Firestore without a real projectId in config.js");
    else {
      const url = "https://firestore.googleapis.com/v1/projects/" + cfg.projectId + "/databases/(default)/documents/users/security-probe/data/meta";
      try {
        const r = await fetch(url);
        if (r.status === 403) pass("Firestore refuses unauthenticated reads (403). Your rules are locked down.");
        else if (r.status === 200) fail("Firestore ALLOWED an unauthenticated read. Publish firestore.rules immediately.");
        else if (r.status === 404) {
          const t = await r.text();
          /database .* does not exist|NOT_FOUND/i.test(t) && /does not exist/i.test(t) ? fail("The Firestore database has not been created yet") : pass("Unauthenticated read returned 404 (no data exposed)");
        } else warn("Unexpected Firestore response: " + r.status);
      } catch (e) { warn("Could not reach Firestore from here: " + e.message); }
    }
  }
  console.log("\n" + (fails ? fails + " check(s) FAILED" : "All checks passed") + (warns ? ", " + warns + " warning(s)" : ""));
  process.exit(fails ? 1 : 0);
})();

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { ok, done, dev, HAB } = require("./harness");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const html = read("index.html");

for (const f of ["app.js", "sw.js", "boot.js", "config.js", "config.example.js"]) {
  let good = true;
  try { new vm.Script(read(f), { filename: f }); } catch (e) { good = false; console.log(e.message); }
  ok(good, f + " parses");
}

const refs = [...html.matchAll(/(?:src|href)="([^"#?]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|data:)/.test(u));
const missing = refs.filter((u) => !fs.existsSync(path.join(root, u)));
ok(!missing.length, "every local file referenced by index.html exists" + (missing.length ? ": " + missing : ""));

const csp = (html.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1] || "";
const scriptSrc = (csp.match(/script-src ([^;]+)/) || [])[1] || "";
ok(/'self'/.test(scriptSrc) && !/unsafe-inline|unsafe-eval/.test(scriptSrc), "CSP script-src allows 'self' only, no unsafe-inline or unsafe-eval");
ok(/default-src 'none'/.test(csp) && /base-uri 'none'/.test(csp), "CSP is default-deny");

const app = read("app.js");
ok(!/\beval\(|new Function\(|document\.write\(/.test(app), "app.js has no eval, new Function or document.write");
ok(!/\son(click|change|load|error|input)=/i.test(html), "index.html has no inline event handlers");

const ids = [...app.matchAll(/\$\("([A-Za-z0-9_]+)"\)/g)].map((m) => m[1]);
const htmlIds = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const gone = [...new Set(ids)].filter((i) => !htmlIds.has(i));
ok(!gone.length, "every $(\"id\") used in app.js exists in index.html" + (gone.length ? ": " + gone : ""));

const readme = read("README.md");
const imgs = [...readme.matchAll(/!\[[^\]]*\]\(([^)#\s]+)\)/g), ...readme.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^https?:/.test(u));
const noImg = imgs.filter((u) => !fs.existsSync(path.join(root, u)));
ok(imgs.length >= 6 && !noImg.length, "README screenshots exist (" + imgs.length + " images)" + (noImg.length ? ", missing: " + noImg : ""));
const man = JSON.parse(read("manifest.webmanifest"));
ok(man.name && man.start_url && man.icons.length >= 2 && man.icons.every((i) => fs.existsSync(path.join(root, i.src))), "manifest is valid and its icons exist");

/* Firestore rules must allow exactly the fields the app writes. */
const rules = read("firestore.rules");
const allowed = (rules.match(/hasOnly\(\[([^\]]+)\]\)/g) || []).map((s) => [...s.matchAll(/'([^']+)'/g)].map((m) => m[1]));
const d = dev({ seed: { habits: HAB, log: {}, name: "Ada" } });
const metaKeys = new Set(d.r("Object.keys(Object.assign({},metaObj(),{_u:1}))"));
const ruleMeta = new Set(allowed[0] || []);
ok([...metaKeys].every((k) => ruleMeta.has(k)) && [...ruleMeta].every((k) => metaKeys.has(k)), "meta rule's allowed fields match what the app writes (" + [...metaKeys].join(",") + ")");
ok((allowed[1] || []).join() === "days", "days rule allows only the 'days' field");
ok(/request\.auth\.uid == uid/.test(rules) && !/allow read, write: if true/.test(rules), "rules restrict access to the signed-in owner");
done("static");

/*
  Fills in the placeholders (YOUR-USERNAME, YOUR-REPO, YOUR NAME, YOUR-CONTACT) across the docs and site files.
  Usage:
    node scripts/personalize.js --user octocat --repo daily-habits --name "Ada Lovelace" [--contact you@example.com] [--dry-run]
*/
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const arg = (n) => { const i = process.argv.indexOf("--" + n); return i > -1 ? process.argv[i + 1] : undefined; };
const dry = process.argv.includes("--dry-run");
const user = arg("user"), repo = arg("repo"), name = arg("name"), contact = arg("contact");

if (!user || !repo || !name) {
  console.log('Usage: node scripts/personalize.js --user <github-username> --repo <repo-name> --name "<your name>" [--contact <email or url>] [--dry-run]');
  process.exit(2);
}
if (!/^[A-Za-z0-9-]{1,39}$/.test(user)) { console.log("That does not look like a GitHub username."); process.exit(2); }
if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo)) { console.log("That does not look like a repository name."); process.exit(2); }
if (name.length > 100 || /[<>\n]/.test(name)) { console.log("Please use a plain name of up to 100 characters."); process.exit(2); }
if (contact && /[<>\n]/.test(contact)) { console.log("Contact must be plain text."); process.exit(2); }

const files = ["README.md", "LICENSE", "CONTRIBUTING.md", "SECURITY.md", "CHANGELOG.md", "package.json", "index.html", "privacy.html"]
  .concat(fs.readdirSync(path.join(root, "docs")).filter((f) => f.endsWith(".md")).map((f) => "docs/" + f));
const issues = "https://github.com/" + user + "/" + repo + "/issues";
const today = new Date().toISOString().slice(0, 10);
let changed = 0;
for (const f of files) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  const before = fs.readFileSync(p, "utf8");
  let s = before
    .replace(/YOUR-USERNAME/g, user)
    .replace(/YOUR-REPO/g, repo)
    .replace(/YOUR NAME/g, name)
    .replace(/YOUR-CONTACT/g, contact ? contact : "open an issue at " + issues);
  if (f === "CHANGELOG.md") s = s.replace(/^## 4\.0\.0\s*$/m, "## 4.0.0 (" + today + ")");
  if (s !== before) { changed++; if (!dry) fs.writeFileSync(p, s); console.log((dry ? "would update " : "updated ") + f); }
}
const left = files.filter((f) => fs.existsSync(path.join(root, f)) && /YOUR-USERNAME|YOUR-REPO|YOUR NAME|YOUR-CONTACT/.test(fs.readFileSync(path.join(root, f), "utf8")));
console.log("\n" + changed + " file(s) " + (dry ? "would change" : "changed") + (left.length && !dry ? ". Placeholders still present in: " + left.join(", ") : "."));
console.log("Next: review the changes, commit, and push. Site: https://" + user + ".github.io/" + repo + "/");

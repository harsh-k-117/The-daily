/* Builds dist/daily-single.html: the whole app in one file, with cloud sync and install disabled. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
let html = read("index.html");
const csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; base-uri 'none'; form-action 'none'";
html = html.replace(/(Content-Security-Policy" content=")[^"]+/, "$1" + csp);
html = html.replace(/<link rel="(icon|apple-touch-icon|manifest)"[^>]*>\n/g, "");
html = html.replace('<script src="boot.js"></script>', () => "<script>" + read("boot.js") + "</script>");
html = html.replace('<link rel="stylesheet" href="styles.css">', () => "<style>\n" + read("styles.css") + "\n</style>");
html = html.replace('<script src="config.js"></script>\n', "");
const appJs = read("app.js").replace(/^if\("serviceWorker" in navigator.*$/m, "/* service worker disabled in the single-file build */");
html = html.replace('<script src="app.js"></script>', () => "<script>\n" + appJs.replace(/<\/script/gi, "<\\/script") + "\n</script>");
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist", "daily-single.html"), html);
console.log("dist/daily-single.html written (" + Math.round(html.length / 1024) + " KB).");

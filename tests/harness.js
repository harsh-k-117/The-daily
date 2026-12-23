/* Test harness: runs app.js in a vm with a tiny DOM stub and an in-memory fake Firestore. */
const vm = require("vm");
const fs = require("fs");
const path = require("path");
const APP = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (x) => JSON.parse(JSON.stringify(x));

function stub(id, ctx) {
  const handler = {
    get(o, k) {
      if (k === Symbol.toPrimitive) return () => "";
      if (k === "children" || k === "files") return { length: 0 };
      if (k === "dataset") return o.__d || (o.__d = {});
      if (k === "style") return o.__s || (o.__s = { setProperty() {} });
      if (k === "classList") return { add() {}, remove() {} };
      if (k === "open") return !!o.__open;
      if (k === "showModal") return () => { o.__open = true; ctx.__shown.push(id); };
      if (k === "close") return () => { o.__open = false; };
      if (k === "length") return 0;
      if (k in o) return o[k];
      return function () { return stub(id, ctx); };
    },
    set(o, k, v) { o[k] = v; return true; },
  };
  return new Proxy(function () {}, { ...handler, apply() { return stub(id, ctx); } });
}

/* One fake Firestore project, shared by every device in a test. */
function newCloud() {
  return { users: {}, ops: [], listeners: [], failOnce: false };
}
function adapter(cloud, who) {
  let uid = null;
  const ls = new Set();
  const U = () => (cloud.users[uid] = cloud.users[uid] || { meta: null, days: {} });
  const all = () => { const o = {}; for (const m in U().days) Object.assign(o, J(U().days[m])); return o; };
  const notify = () => { for (const e of cloud.listeners) if (e.uid === uid) setTimeout(() => { if (cloud.listeners.includes(e)) e.fn(); }, 5); };
  return {
    signIn: async () => {},
    signOut: async () => { who.signedOut = true; },
    user: async () => (who.out ? null : { uid: who.uid, email: who.email, displayName: who.displayName }),
    setUid(u) { uid = u; },
    getMeta: async () => (U().meta ? J(U().meta) : null),
    getDays: async () => all(),
    setMeta: async (m) => { U().meta = J(m); cloud.ops.push("meta"); notify(); },
    setDays: async (mo, d) => {
      if (cloud.failOnce) { cloud.failOnce = false; const e = new Error("x"); e.code = "unavailable"; throw e; }
      const cur = (U().days[mo] = U().days[mo] || {});
      for (const k in d) cur[k] = Object.assign(cur[k] || {}, J(d[k]));
      cloud.ops.push("days:" + mo); notify();
    },
    wipeDays: async () => { U().days = {}; cloud.ops.push("wipe"); notify(); },
    deleteAccount: async () => { delete cloud.users[uid]; who.deleted = true; cloud.ops.push("delete"); },
    listen(onM, onD) {
      const fn = () => { onM(U().meta ? J(U().meta) : null); onD(all()); };
      const e = { uid, fn }; cloud.listeners.push(e); setTimeout(fn, 5);
      return () => { cloud.listeners.splice(cloud.listeners.indexOf(e), 1); };
    },
  };
}

function dev(opts) {
  opts = opts || {};
  const store = opts.store || new Map();
  if (opts.seed) store.set("habits-v2", JSON.stringify(opts.seed));
  for (const k in opts.extra || {}) store.set(k, opts.extra[k]);
  const els = {};
  const who = Object.assign({ uid: "u1", email: "ada@example.com", displayName: "Ada Lovelace" }, opts.who || {});
  const ctx = {
    console, Date, Math, JSON, Object, Array, Number, String, Set, Promise,
    __shown: [], __iv: [], __ev: {}, __confirm: true,
    Blob: function () { this.size = 1; },
    URL: { createObjectURL() { return "blob:x"; }, revokeObjectURL() {} },
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    document: {
      activeElement: null, documentElement: { dataset: {} },
      getElementById: (id) => els[id] || (els[id] = stub(id, ctx)),
      createElement: () => stub("el", ctx), createElementNS: () => stub("el", ctx),
      querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, get body() { return stub("body", ctx); }, hidden: false,
    },
    addEventListener(n, f) { (ctx.__ev[n] = ctx.__ev[n] || []).push(f); },
    setInterval(f) { ctx.__iv.push(f); return 1; },
    setTimeout: (f, ms) => setTimeout(f, ms === 30000 ? ms : Math.min(ms, 40)),
    clearTimeout, scrollTo() {}, confirm: () => ctx.__confirm,
    location: { hostname: "example.github.io", protocol: "file:", reload() {} },
    navigator: { onLine: true }, FileReader: function () {}, matchMedia: () => ({ matches: !!ctx.__dark, addEventListener() {} }),
  };
  ctx.window = ctx;
  if (opts.config !== null) ctx.DAILY_FIREBASE_CONFIG = opts.config || { apiKey: "x" };
  vm.createContext(ctx);
  vm.runInContext(APP, ctx);
  if (opts.cloud) {
    ctx.__adapter = adapter(opts.cloud, who);
    vm.runInContext("makeFB=function(){return Promise.resolve(__adapter)};var __u;toast=function(m,u){__u=u}", ctx);
  }
  return { ctx, store, who, r: (s) => vm.runInContext(s, ctx), ready: () => sleep(20) };
}

let fails = 0;
function ok(cond, msg) { console.log((cond ? "PASS " : "FAIL ") + msg); if (!cond) fails++; }
function done(name) { console.log(fails ? name + " FAILED (" + fails + ")" : name + " PASSED"); process.exit(fails ? 1 : 0); }
const iso = (d) => { const m = d.getMonth() + 1, x = d.getDate(); return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (x < 10 ? "0" : "") + x; };
const day = (n) => { const t = new Date(); t.setHours(0, 0, 0, 0); return iso(new Date(t - n * 864e5)); };
const HAB = [
  { id: "dsa", name: "Practice", min: "Do five minutes", days: [0, 1, 2, 3, 4, 5, 6], core: true },
  { id: "edu", name: "Course", min: "Watch one video", days: [1, 3, 5], core: false },
  { id: "ibm", name: "Reading", min: "Read a page", days: [2, 4], core: false },
  { id: "resolve", name: "Review", min: "Review one item", days: [6], core: false },
];
module.exports = { dev, newCloud, sleep, J, ok, done, day, iso, HAB, APP };

const { dev, newCloud, sleep, ok, done, day, iso, HAB } = require("./harness");
(async () => {
  const T0 = day(0);
  // --- defaults, migration, sanitising
  const fresh = dev({ config: null });
  ok(fresh.r("S.onboarded")===false && fresh.r("S.name")==="" && fresh.r("S.habits.length")===3, "fresh install: not onboarded, no name, three generic habits");
  const legacy = dev({ config: null, seed: { v: 3, habits: HAB, log: {}, name: "Harsh", anchor: "the moment you sit on the desk" } });
  ok(legacy.r("S.onboarded")===true && legacy.r("S.name")==="Harsh" && legacy.r("S.anchor")==="The moment you sit on the desk", "existing saved data counts as onboarded and keeps name and cue");
  ok(dev({ config: null, seed: { name: "x".repeat(100), anchor: "y".repeat(200), habits: [], log: {} } }).r("S.name.length")===40, "name is limited to 40 characters");
  // --- onboarding
  const o = dev({ config: null });
  o.ctx.__shown.length = 0;
  o.r("packSel='health';document.getElementById('wName').value='  ada lovelace '");
  o.r("document.getElementById('wGo').onclick()");
  ok(o.r("S.name")==="Ada lovelace" && o.r("S.onboarded") && o.r("S.habits.length")===3 && o.r("S.habits[0].name")==="Move for 30 minutes", "welcome: name is cleaned up and the chosen pack replaces the habits");
  ok(o.r("S.habits.every(h=>h.from===dk(today))") && new Set(o.r("S.habits.map(h=>h.id)")).size===3, "pack habits start today and have unique ids");
  const keep = dev({ config: null });
  keep.r("packSel='starter';document.getElementById('wName').value='Sam';document.getElementById('wGo').onclick()");
  ok(keep.r("S.habits[0].id")==="read" && keep.r("S.name")==="Sam", "balanced starter keeps the default habits");
  const blank = dev({ config: null });
  blank.r("packSel='blank';document.getElementById('wGo').onclick()");
  ok(blank.r("S.habits.length")===0 && blank.r("S.onboarded"), "start empty gives no habits");
  ok(fresh.ctx.__shown.includes("welcome"), "no backend configured: the welcome dialog opens straight away");
  const gated = dev({ cloud: newCloud() });
  ok(gated.ctx.__shown.includes("gate") && !gated.ctx.__shown.includes("welcome"), "backend configured: the sign-in gate opens first");
  // --- profile editing
  o.r("document.getElementById('uname').value='grace';document.getElementById('uname').onchange()");
  ok(o.r("S.name")==="Grace", "profile: editing the name saves it capitalised");
  // --- streak safety for new habits, archive
  const log = {}; for (let i = 0; i < 6; i++) log[day(i)] = { done: ["dsa"] };
  const X = dev({ config: null, seed: { habits: HAB, log } });
  const before = X.r("streak()");
  X.r("S.habits.push({id:'n',name:'New',min:'',days:[0,1,2,3,4,5,6],core:true,from:dk(today)})");
  ok(before===6 && X.r("streak()")>=5, "a new core habit keeps your streak (" + before + " to " + X.r("streak()") + ")");
  X.r("S.habits.find(h=>h.id==='n').end=dk(today)");
  ok(X.r("info(dk(today)).sc.every(h=>h.id!=='n')"), "an archived habit leaves today's list");
  // --- timer banking and persistence
  X.r("T.len=30;T.left=1500;T.hid=null;setLen(45)");
  ok(X.r("rec(dk(today)).focus")===5, "changing the timer length banks paused minutes");
  X.r("T.len=45;T.left=2100;T.hid='dsa';T.run=false;focusOn({id:'edu',name:'Edu'})");
  ok(X.r("rec(dk(today)).fb.dsa")===10 && X.r("T.hid")==="edu", "switching habit banks minutes to the first habit");
  X.r("startT()");
  const saved = JSON.parse(X.store.get("habits-timer"));
  ok(saved.run && dev({ config: null, extra: { "habits-timer": JSON.stringify(saved) } }).r("T.run")===true, "a running timer survives a reload");
  ok(dev({ config: null, extra: { "habits-timer": JSON.stringify({ ...saved, end: Date.now() - 3 * 36e5 }) } }).r("T.run")===false, "an old timer is discarded");
  // --- day rollover
  const Z = dev({ config: null });
  Z.r("today=new Date(today-864e5);today.setHours(0,0,0,0);sel=dk(today)");
  Z.ctx.__iv.forEach((f) => f());
  ok(Z.r("dk(today)")===T0 && Z.r("sel")===T0, "an open tab rolls over to the new day");
  // --- accounts
  const cloud = newCloud();
  const A = dev({ cloud, seed: { habits: HAB, log: { [day(1)]: { done: ["dsa"] } }, onboarded: true } }); await A.ready();
  await A.r("startSync(true)"); await sleep(250);
  ok(A.r("Y.uid")==="u1" && cloud.users.u1.meta.habits.length===4, "sign-in uploads this device's data to the account");
  A.who.uid = "u2"; A.ctx.__confirm = false;
  await A.r("signOutSync()"); const n = cloud.ops.length;
  await A.r("startSync(true)"); await sleep(200);
  ok(A.r("Y.uid")===null && cloud.ops.length===n && !cloud.users.u2, "a second account declining the merge prompt is signed out and nothing is uploaded");
  A.ctx.__confirm = true; await A.r("startSync(true)"); await sleep(300);
  ok(A.r("Y.uid")==="u2" && cloud.users.u2 && cloud.users.u2.days, "accepting the prompt merges into the second account");
  ok(Object.keys(cloud.users.u1.days).length>0 && !JSON.stringify(cloud.users.u2).includes("u1"), "accounts stay separate in the cloud");
  // --- new account asks for a name, pre-filled from Google
  const c2 = newCloud();
  const N = dev({ cloud: c2, who: { uid: "n1", displayName: "Grace Hopper" } }); await N.ready();
  N.ctx.__shown.length = 0; await N.r("startSync(true)"); await sleep(250);
  ok(N.ctx.__shown.includes("welcome") && N.r("document.getElementById('wName').value")==="Grace", "new Google account: asks for a name, pre-filled with the first name");
  N.r("document.getElementById('wGo').onclick()"); await sleep(250);
  ok(c2.users.n1.meta.name==="Grace" && c2.users.n1.meta.onboarded===true, "the chosen name is saved to the cloud");
  const R = dev({ cloud: c2, who: { uid: "n1", displayName: "Grace Hopper" } }); await R.ready();
  R.ctx.__shown.length = 0; await R.r("startSync(true)"); await sleep(250);
  ok(!R.ctx.__shown.includes("welcome") && R.r("S.name")==="Grace" && R.r("S.onboarded"), "returning account on a new device: no onboarding, name arrives from the cloud");
  // --- sign out and clear this device, delete account
  N.r("sel=dk(today);toggle('read',true)");
  await N.r("signOutSync(true)"); await sleep(100);
  ok(c2.users.n1.days && N.store.get("habits-v2")===undefined && N.r("Object.keys(S.log).length")===0, "sign out and clear: pending changes are synced first, then the device is wiped");
  const D = dev({ cloud: c2, who: { uid: "n1" } }); await D.ready(); await D.r("startSync(true)"); await sleep(250);
  await D.r("deleteAccount()"); await sleep(100);
  ok(D.who.deleted && !c2.users.n1 && D.r("Y.uid")===null && D.r("S.habits.length")>0, "delete account removes cloud data but keeps the local copy");
  // --- look (theme and accent), stored per device
  const L = dev({ config: null, seed: { habits: HAB, log: {}, onboarded: true } });
  const ds = (k) => L.r("document.documentElement.dataset." + k);
  L.r("setLook({scheme:'light',mode:'shades',hue:'red'})");
  ok(ds("theme") === "light" && ds("mode") === "shades" && ds("hue") === "red", "look: theme, accent style and colour are applied to the page");
  ok(JSON.parse(L.store.get("habits-look")).scheme === "light", "look: the choice is remembered on this device");
  L.ctx.__dark = true; L.r("setLook({scheme:'auto'})");
  ok(ds("theme") === "dark", "look: Auto follows the device setting");
  L.r("setLook({scheme:'light',mode:'colour',palette:'ocean'})");
  ok(ds("theme") === "light" && ds("palette") === "ocean", "look: colourful palettes can be chosen");
  ok(dev({ config: null, extra: { "habits-theme": "dark" } }).r("look.scheme") === "dark", "look: an older saved theme choice is carried over");
  ok(dev({ config: null, extra: { "habits-look": JSON.stringify({ scheme: "x<y", hue: "red" }) } }).r("look.scheme") === "auto", "look: invalid saved values are ignored");
  // --- rings and focus goal
  const rg = dev({ config: null, seed: { habits: HAB.slice(0, 2), onboarded: true, focusGoal: 60, log: { [day(0)]: { done: ["dsa"], focus: 30 } } } });
  const off = (id) => parseFloat(rg.r("document.getElementById('" + id + "').style.strokeDashoffset"));
  const nSched = rg.r("info(dk(today)).sc.length");
  ok(Math.abs(off("r1") - 540.35 * (1 - 1 / nSched)) < 0.05, "rings: the habits ring shows 1 of " + nSched + " done");
  ok(Math.abs(off("r2") - 402.12 * 0.5) < 0.05, "rings: 30 of 60 focus minutes fills half of the focus ring");
  ok(Math.abs(off("r3") - 263.89 * (1 - 1 / 3)) < 0.05 && rg.r("nextMs(1)") === 3 && rg.r("nextMs(29)") === 30 && rg.r("nextMs(400)") === 500, "rings: the streak ring counts toward the next milestone");
  for (const [v, want] of [["1", 5], ["9999", 480], ["abc", 60], ["90", 90]]) { rg.r("document.getElementById('pGoal').value='" + v + "';document.getElementById('pGoal').onchange()"); ok(rg.r("S.focusGoal") === want, "focus goal '" + v + "' becomes " + want); }
  done("logic");
})().catch((e) => { console.log("ERR", e.stack); process.exit(1); });

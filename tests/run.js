/* Runs every test file and fails if any of them fails. No dependencies needed. */
const { spawnSync } = require("child_process");
const path = require("path");
let bad = 0;
for (const f of ["static", "logic", "sync", "personalize"]) {
  console.log("\n== " + f + " ==");
  const r = spawnSync(process.execPath, [path.join(__dirname, f + ".test.js")], { stdio: "inherit" });
  if (r.status !== 0) bad++;
}
console.log(bad ? "\nTESTS FAILED" : "\nALL TESTS PASSED");
process.exit(bad ? 1 : 0);

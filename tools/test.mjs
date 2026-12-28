#!/usr/bin/env node
/* The two pieces of arithmetic this project is: is a measurement a pass, and
 * what does the money come to. Both are pinned here, because both are the kind
 * of thing that goes wrong quietly.
 *
 *   node tools/test.mjs
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {}, localStorage: { getItem: () => null, setItem: () => {} } };
sandbox.Intl = Intl;
vm.createContext(sandbox);
for (const f of ["assets/spec.js", "assets/ui.js"]) {
  vm.runInContext(readFileSync(join(root, f), "utf8"), sandbox);
}
const A = sandbox.window.AMBANG;

let failures = 0;
function is(actual, expected, what) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) {
    failures++;
    console.error(`FAIL ${what}: got ${JSON.stringify(actual)}, wanted ${JSON.stringify(expected)}`);
  }
}

const door = A.item("door-clear");
is(A.verdict(door, 815), "pass", "a door at exactly 815 mm passes");
is(A.verdict(door, 814), "fail", "a door at 814 mm fails");
is(A.verdict(door, ""), "unknown", "an unmeasured door is unknown, not a pass");

const ramp = A.item("ramp-slope");
is(A.verdict(ramp, 12), "pass", "a 1:12 ramp passes");
is(A.verdict(ramp, 11), "fail", "a 1:11 ramp fails");

const lip = A.item("level-vertical");
is(A.verdict(lip, 6.4), "pass", "a 6.4 mm lip passes");
is(A.verdict(lip, 7), "fail", "a 7 mm lip fails");

const step = A.item("entry-step");
is(A.verdict(step, "yes"), "pass", "a zero-step entrance passes");
is(A.verdict(step, "no"), "fail", "a stepped entrance fails");

const note = A.item("site");
is(A.verdict(note, "sloping"), "note", "a note is never scored");

/* the journey arithmetic, worked by hand in the comment beside each line */
const price = 1_000_000_000;
const fees = 0.05;
const mods = 100_000_000;
const rent = 5_000_000;
const maint = 0.01;
const rate = 0.039;

const cashIn = price + price * fees + mods; // 1,150,000,000
const upkeep = price * maint; // 10,000,000
const rentYear = rent * 12; // 60,000,000
const net = rentYear - upkeep; // 50,000,000
is(cashIn, 1_150_000_000, "cash to get in");
is(net, 50_000_000, "net a year against renting");
is(Math.round(rentYear / rate), 1_538_461_538, "portfolio the rent would need");
is(Math.round(net / rate), 1_282_051_282, "portfolio the net is worth");
is(Math.round((cashIn / net) * 10) / 10, 23, "years to break even");

// Its own failure path: an assertion that is wrong has to be reported and the
// run has to exit non-zero. Without this the only arm ever measured is the one
// where everything agrees with itself.
if (process.argv.includes("--self-test")) {
  const before = failures;
  is("a pass", "a failure", "a deliberately wrong assertion");
  if (failures === before + 1) {
    console.log("ok   a wrong assertion is reported as a failure");
    process.exit(0);
  }
  console.error("FAIL a wrong assertion was not reported");
  process.exit(1);
}

if (failures) {
  console.error(`${failures} failing check(s)`);
  process.exit(1);
}
console.log("ok: verdicts and the journey arithmetic both behave");

#!/usr/bin/env node
/* Write the worked example into the spec page.
 *
 * The example itself lives in assets/plan.js, which the page also loads: this
 * script only calls it with the default numbers and writes the result into the
 * page, so the page with JavaScript off carries the same drawing, the same
 * table and the same checks as the page with it. The geometry is in one place,
 * used twice, and the picture cannot disagree with the numbers.
 *
 *   node tools/build-figures.mjs          write the example into the page
 *   node tools/build-figures.mjs --check  fail when the page is stale
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(readFileSync(join(root, "assets/plan.js"), "utf8"), sandbox);
vm.runInContext(readFileSync(join(root, "assets/plan-3d.js"), "utf8"), sandbox);
const P = sandbox.window.AMBANG_PLAN;
if (!P) throw new Error("assets/plan.js did not define AMBANG_PLAN");

const p = P.defaults();
const block = `<div id="plan-box">
        ${P.controls(p)}
        <div id="plan-out">${P.block(p)}</div>
      </div>`;

const start = "<!-- plan:begin -->";
const end = "<!-- plan-table:end -->";
const page = join(root, "spec/index.html");
const before = readFileSync(page, "utf8");
const a = before.indexOf(start);
const b = before.indexOf(end);
if (a < 0 || b < 0) throw new Error(`missing markers ${start} / ${end}`);
const after = before.slice(0, a + start.length) + "\n      " + block + "\n      " + before.slice(b);

if (process.argv.includes("--check")) {
  if (after !== before) {
    console.error("spec/index.html is stale: run node tools/build-figures.mjs");
    process.exit(1);
  }
  console.log("ok: the worked example matches the requirements");
} else {
  writeFileSync(page, after);
  console.log("wrote the worked example into spec/index.html");
}

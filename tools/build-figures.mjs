#!/usr/bin/env node
/* Write the worked example into its own page.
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
import { build, load } from "./lib.mjs";

const { AMBANG_PLAN: P } = load("assets/plan.js", "assets/plan-3d.js");
if (!P) throw new Error("assets/plan.js did not define AMBANG_PLAN");

const p = P.defaults();
const block = `      <div id="plan-box">
        <div id="plan-out">${P.block(p)}</div>
      </div>`;

build("spec/example/index.html", [["plan", block]], {
  ok: "ok: the worked example matches the requirements",
  stale: "spec/example/index.html is stale",
});

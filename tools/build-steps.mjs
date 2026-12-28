#!/usr/bin/env node
/* Write the seven step drawings into the screening page that holds them.
 *
 * They are the same drawings the spec pages carry beside the requirements they
 * measure, from assets/steps.js, so the picture on the screening page and the
 * picture on the spec page are one drawing in two places.
 *
 *   node tools/build-steps.mjs          write them
 *   node tools/build-steps.mjs --check   fail if the page is stale
 */
import { build, load } from "./lib.mjs";

const { AMBANG_STEPS, AMBANG_STEPS_DEFS } = load("assets/steps.js");

const figures = AMBANG_STEPS.map(
  (s) =>
    `        <figure class="step">\n          ${s.svg}\n          <figcaption>${s.caption}</figcaption>\n        </figure>`,
).join("\n");

build("screen/steps/index.html", [["defs", `      ${AMBANG_STEPS_DEFS}`], ["steps", figures]], {
  ok: `ok: the ${AMBANG_STEPS.length} step drawings match the data`,
  stale: "screen/steps/index.html is stale",
});

#!/usr/bin/env node
/* Write the twin house's figure and table into its own page as static HTML.
 *
 * The section has to be readable with the scripts off, so the drawing and every
 * row of the table are written here, from assets/twin.js and the house's facts in
 * data/twin-house.json, and the rules from assets/spec.js by requirement id.
 * The live layer (assets/twin-live.js) draws the same thing again from the same
 * two files when a number is dragged.
 *
 *   node tools/build-twin.mjs          write it
 *   node tools/build-twin.mjs --check   fail if the committed page is stale
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build, load, root } from "./lib.mjs";

const { AMBANG, AMBANG_TWIN: T } = load("assets/spec.js", "assets/twin.js");
if (!T) throw new Error("assets/twin.js did not define AMBANG_TWIN");

const data = JSON.parse(readFileSync(join(root, "data/twin-house.json"), "utf8"));
T.set(data, AMBANG.spec);
const p = T.defaults();
const block = T.block(p);

/* the live layer reads the same facts from the page; JSON in a script tag is
 * content, not script, so the section still says what it says with scripts off */
const json = JSON.stringify(data).replace(/</g, "\\u003c");
const inner = `      <script type="application/json" id="twin-data">${json}</script>
      <div id="twin-box">
        <div id="twin-out">${block}</div>
      </div>`;

build("spec/twin/index.html", [["twin", inner]], {
  ok: "ok: the twin house page matches the data",
  stale: "spec/twin/index.html is stale",
});

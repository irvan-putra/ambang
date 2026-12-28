#!/usr/bin/env node
/* Write the twin house's figure and table into spec/index.html as static HTML.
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
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(readFileSync(join(root, "assets/spec.js"), "utf8"), sandbox);
vm.runInContext(readFileSync(join(root, "assets/twin.js"), "utf8"), sandbox);
const spec = sandbox.window.AMBANG.spec;
const T = sandbox.window.AMBANG_TWIN;
if (!T) throw new Error("assets/twin.js did not define AMBANG_TWIN");

const data = JSON.parse(readFileSync(join(root, "data/twin-house.json"), "utf8"));
T.set(data, spec);
const p = T.defaults();
const block = T.block(p);

/* the live layer reads the same facts from the page; JSON in a script tag is
 * content, not script, so the section still says what it says with scripts off */
const json = JSON.stringify(data).replace(/</g, "\\u003c");
const inner = `      <script type="application/json" id="twin-data">${json}</script>
      <div id="twin-box">
        <div id="twin-out">${block}</div>
      </div>`;

const start = "<!-- twin:begin -->";
const end = "<!-- twin:end -->";
const page = join(root, "spec/index.html");
const before = readFileSync(page, "utf8");
const a = before.indexOf(start);
const b = before.indexOf(end);
if (a < 0 || b < 0) throw new Error(`missing markers ${start} / ${end}`);
const after = before.slice(0, a + start.length) + "\n" + inner + "\n      " + before.slice(b);

if (process.argv.includes("--check")) {
  if (after !== before) {
    console.error("stale: spec/index.html does not match the twin house's data");
    process.exit(1);
  }
  console.log("ok: the twin house section matches the data");
  process.exit(0);
}

writeFileSync(page, after);
console.log("wrote the twin house section into spec/index.html");

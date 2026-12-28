#!/usr/bin/env node
/* Write the home page's standards table into index.html as static HTML.
 *
 * The table says which country's rules the spec comes from, so it cannot depend
 * on a script running: a reader with JavaScript off, a crawler or a link preview
 * should still see the standards and where they apply. The rows come from
 * assets/spec.js, the same file the spec page reads, and each name keeps its
 * link.
 *
 *   node tools/build-basis.mjs          write it
 *   node tools/build-basis.mjs --check   fail if the committed page is stale
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, "assets/spec.js"), "utf8"), sandbox);
const spec = sandbox.window.AMBANG.spec;

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rows = (spec.basis || [])
  .map(
    (b) =>
      `          <tr data-basis="${esc(b.id)}">` +
      `<td><a href="${esc(b.url)}">${esc(b.name)}</a></td>` +
      `<td data-label="Where it applies">${esc(b.country)}</td>` +
      `<td data-label="What it asks of a private house">${esc(b.applies)}</td></tr>`,
  )
  .join("\n");

const start = "<!-- basis:begin -->";
const end = "<!-- basis:end -->";
const page = join(root, "index.html");
const before = readFileSync(page, "utf8");
const a = before.indexOf(start);
const b = before.indexOf(end);
if (a < 0 || b < 0) throw new Error(`missing markers ${start} / ${end}`);
const after = before.slice(0, a + start.length) + "\n" + rows + "\n          " + before.slice(b);

if (process.argv.includes("--check")) {
  if (after !== before) {
    console.error("stale: index.html does not match the standards data");
    process.exit(1);
  }
  console.log("ok: the standards table matches the data");
  process.exit(0);
}

writeFileSync(page, after);
console.log("wrote the standards table into index.html");

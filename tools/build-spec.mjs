#!/usr/bin/env node
/* Write the spec page's list into spec/index.html as static HTML.
 *
 * The list is the point of the page, so it cannot depend on JavaScript running:
 * a reader with scripts off, a crawler or a link preview should still see every
 * dimension and its clause. This renders it from assets/spec.js between the two
 * markers and leaves the rest of the file alone.
 *
 *   node tools/build-spec.mjs          write it
 *   node tools/build-spec.mjs --check   fail if the committed page is stale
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

function requirement(item) {
  if (item.kind === "bool") return "a yes";
  if (item.kind === "note") return "record it";
  if (item.kind === "ratio") return "1 : " + item.value + " or flatter";
  if (item.kind === "min") return item.value + " " + item.unit + " or more";
  if (item.kind === "max") return item.value + " " + item.unit + " or less";
  return String(item.value);
}

const out = [];
spec.groups.forEach((g) => {
  out.push(`        <h2 id="${esc(g.id)}">${esc(g.title)}</h2>`);
  if (g.intro) out.push(`        <p class="muted">${esc(g.intro)}</p>`);
  g.items.forEach((item) => {
    out.push('        <div class="item">');
    const badge = item.origin === "id" ? ' <span class="badge">Indonesia</span>' : "";
    out.push(`          <h4>${esc(item.label)}${badge}</h4>`);
    out.push(`          <p><span class="req">${esc(requirement(item))}</span></p>`);
    out.push(`          <p class="muted">${esc(item.ask)}</p>`);
    if (item.note) {
      out.push(`          <p class="relation rel-${esc(item.relation)}">${esc(item.note)}</p>`);
    }
    if (item.source) {
      out.push(
        `          <p class="src"><a href="${esc(item.source.url)}">${esc(item.source.std)}, ${esc(item.source.clause)}</a></p>`,
      );
    }
    out.push("        </div>");
  });
});
const block = out.join("\n");

const page = join(root, "spec/index.html");
const before = readFileSync(page, "utf8");
const start = "<!-- spec:begin -->";
const end = "<!-- spec:end -->";
const a = before.indexOf(start);
const b = before.indexOf(end);
if (a < 0 || b < 0) {
  console.error(`spec/index.html has no ${start} / ${end} markers`);
  process.exit(1);
}
const after = before.slice(0, a + start.length) + "\n" + block + "\n        " + before.slice(b);

if (process.argv.includes("--check")) {
  if (after !== before) {
    console.error("spec/index.html is stale: run node tools/build-spec.mjs");
    process.exit(1);
  }
  console.log("ok: the spec page matches the data");
} else {
  writeFileSync(page, after);
  console.log("wrote spec/index.html from the data");
}

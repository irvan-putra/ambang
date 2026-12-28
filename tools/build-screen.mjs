#!/usr/bin/env node
/* Write the screening page's tool list and measurement form into the HTML.
 *
 * Both were built by the page script, which meant a reader with JavaScript off,
 * a crawler or a link preview saw an empty page: the prices and the requirements
 * only existed after the script ran. They are content, so they are written here
 * at build time, between markers, and the script only wires up the inputs.
 *
 *   node tools/build-screen.mjs          write it
 *   node tools/build-screen.mjs --check  fail if the committed page is stale
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, "assets/spec.js"), "utf8"), sandbox);
vm.runInNewContext(readFileSync(join(root, "assets/tools.js"), "utf8"), sandbox);
const spec = sandbox.window.AMBANG.spec;
const tools = sandbox.window.AMBANG.tools || [];

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const idr = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })
    .format(Math.round(n))
    /* a plain space, so the price is searchable and copyable rather than NBSP */
    .replace(/\u00a0/g, " ");

function requirement(item) {
  if (item.kind === "bool") return "a yes";
  if (item.kind === "note") return "record it";
  if (item.kind === "ratio") return "1 : " + item.value + " or flatter";
  if (item.kind === "min") return item.value + " " + item.unit + " or more";
  if (item.kind === "max") return item.value + " " + item.unit + " or less";
  return String(item.value);
}

/* ---- the tools ---- */
const t = [];
tools.forEach((tool) => {
  const price = tool.price || {};
  t.push(`        <div class="row" data-tool="${esc(tool.id)}">`);
  t.push("          <div>");
  t.push(`            <h4>${esc(tool.name)}</h4>`);
  t.push(`            <p class="muted">${esc(tool.for)}</p>`);
  t.push("          </div>");
  t.push("          <div>");
  t.push(`            <label for="tool-${esc(tool.id)}">I have this</label>`);
  t.push(`            <input type="checkbox" id="tool-${esc(tool.id)}" />`);
  if (typeof price.amount === "number" && price.amount > 0) {
    t.push(
      `            <p class="muted">${esc(idr(price.amount))} · <a href="${esc(price.source)}">${esc(tool.seller.name)}</a> (${esc(tool.seller.kind)}) · ${esc(tool.model)} · read ${esc(price.read_on)}</p>`,
    );
  } else {
    t.push('            <p class="muted">price not sourced yet</p>');
  }
  if (tool.market && tool.market.amount) {
    const m = tool.market;
    t.push(
      `            <p class="muted">${esc(idr(m.amount))} · <a href="${esc(m.source)}">${esc(m.marketplace)}</a>, seller ${esc(m.seller)} · ${esc(m.model)} · read ${esc(m.read_on)}</p>`,
    );
  }
  if (tool.repair && tool.repair.amount) {
    t.push(
      `            <p class="muted">Repair or replacement: ${esc(idr(tool.repair.amount))} · <a href="${esc(tool.repair.source)}">${esc(tool.repair.seller || "listing")}</a> · read ${esc(tool.repair.read_on)}</p>`,
    );
  }
  t.push("          </div>");
  t.push("        </div>");
});
const toolsBlock = t.join("\n");

/* ---- the form ---- */
const f = [];
spec.groups.forEach((g) => {
  f.push(`        <h2 id="group-${esc(g.id)}">${esc(g.title)}</h2>`);
  if (g.intro) f.push(`        <p class="muted">${esc(g.intro)}</p>`);
  g.items.forEach((item) => {
    const id = esc(item.id);
    f.push(`        <div class="item" data-item="${id}">`);
    f.push('          <div class="row">');
    f.push("            <div>");
    f.push(`              <h4>${esc(item.label)}</h4>`);
    f.push(`              <p class="muted">Requires ${esc(requirement(item))}. ${esc(item.ask)}</p>`);
    f.push("            </div>");
    f.push("            <div>");
    if (item.kind === "note") {
      f.push(`              <label for="in-${id}">Note</label>`);
      f.push(`              <textarea id="in-${id}"></textarea>`);
    } else if (item.kind === "bool") {
      f.push(`              <label for="in-${id}">Measured</label>`);
      f.push(`              <select id="in-${id}">`);
      [
        ["", "not seen"],
        ["yes", "yes"],
        ["no", "no"],
      ].forEach(([v, text]) => f.push(`                <option value="${v}">${text}</option>`));
      f.push("              </select>");
    } else {
      const label = item.kind === "ratio" ? "Measured N" : "Measured (" + item.unit + ")";
      f.push(`              <label for="in-${id}">${esc(label)}</label>`);
      f.push(`              <input type="number" id="in-${id}" inputmode="numeric" min="0" step="1" />`);
    }
    f.push("            </div>");
    f.push("          </div>");
    f.push('          <p class="muted" data-verdict>not measured</p>');
    if (item.kind !== "note") {
      f.push(`          <label for="fix-${id}">If it fails, what would fixing it be?</label>`);
      f.push(`          <select id="fix-${id}">`);
      [
        ["", "not decided"],
        ["cheap", "cheap: a threshold, a handle, a grab bar, a light"],
        ["expensive", "expensive: a widened opening, a rebuilt bathroom, a ramp with its run"],
        ["cannot", "cannot be fixed: the site, the storey count, the plot"],
      ].forEach(([v, text]) => f.push(`            <option value="${v}">${text}</option>`));
      f.push("          </select>");
    }
    if (item.source) {
      f.push(
        `          <p class="src"><a href="${esc(item.source.url)}">${esc(item.source.std)}, ${esc(item.source.clause)}</a></p>`,
      );
    }
    f.push("        </div>");
  });
});
const formBlock = f.join("\n");

const page = join(root, "screen/index.html");
const before = readFileSync(page, "utf8");

function replaceBlock(text, name, block) {
  const start = `<!-- ${name}:begin -->`;
  const end = `<!-- ${name}:end -->`;
  const a = text.indexOf(start);
  const b = text.indexOf(end);
  if (a < 0 || b < 0) {
    console.error(`screen/index.html has no ${start} / ${end} markers`);
    process.exit(1);
  }
  return text.slice(0, a + start.length) + "\n" + block + "\n      " + text.slice(b);
}

const after = replaceBlock(replaceBlock(before, "tools", toolsBlock), "form", formBlock);

if (process.argv.includes("--check")) {
  if (after !== before) {
    console.error("screen/index.html is stale: run node tools/build-screen.mjs");
    process.exit(1);
  }
  console.log(`ok: the screening page matches the data (${tools.length} tools, ${spec.groups.reduce((n, g) => n + g.items.length, 0)} requirements)`);
} else {
  writeFileSync(page, after);
  console.log(`wrote screen/index.html from the data (${tools.length} tools)`);
}

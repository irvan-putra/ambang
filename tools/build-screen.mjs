#!/usr/bin/env node
/* Write the tool list into its own page and the measurement form into its own.
 *
 * Both were built by the page script, which meant a reader with JavaScript off,
 * a crawler or a link preview saw an empty page: the prices and the requirements
 * only existed after the script ran. They are content, so they are written here
 * at build time, between markers, and the script only wires up the inputs.
 *
 *   node tools/build-screen.mjs          write both pages
 *   node tools/build-screen.mjs --check  fail if either page is stale
 */
import { build, esc, idr, load, requirement } from "./lib.mjs";

const { AMBANG } = load("assets/spec.js");
const { AMBANG: T } = load("assets/tools.js");
const spec = AMBANG.spec;
const tools = T.tools || [];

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

const ok = `ok: the tool list and the form match the data (${tools.length} tools, ${spec.groups.reduce((n, g) => n + g.items.length, 0)} requirements)`;
const stale = "a screening page is stale";

build("screen/tools/index.html", [["tools", toolsBlock]], { ok, stale });
build("screen/form/index.html", [["form", formBlock]], { ok, stale });

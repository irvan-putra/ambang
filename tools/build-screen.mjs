#!/usr/bin/env node
/* Write the tool list into its own page, and the form into a page per area.
 *
 * Both were built by the page script, which meant a reader with JavaScript off,
 * a crawler or a link preview saw an empty page: the prices and the requirements
 * only existed after the script ran. They are content, so they are written here
 * at build time, between markers, and the script only wires up the inputs.
 *
 * The form's pages follow assets/pages.js: each area names the spec page it is
 * the form of, so the rows are that page's requirements in that page's order,
 * from the one list, and nothing is written twice.
 *
 *   node tools/build-screen.mjs          write them
 *   node tools/build-screen.mjs --check  fail if a page is stale
 */
import { build, esc, idr, load, requirement, sectionsFor } from "./lib.mjs";

const { AMBANG } = load("assets/spec.js");
const { AMBANG: T } = load("assets/tools.js");
const { AMBANG_PAGES } = load("assets/pages.js");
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

/* ---- one form row ---- */
function row(item) {
  const id = esc(item.id);
  const out = [`        <div class="item" data-item="${id}">`];
  out.push('          <div class="row">');
  out.push("            <div>");
  out.push(`              <h4>${esc(item.label)}</h4>`);
  out.push(`              <p class="muted">Requires ${esc(requirement(item))}. ${esc(item.ask)}</p>`);
  out.push("            </div>");
  out.push("            <div>");
  if (item.kind === "note") {
    out.push(`              <label for="in-${id}">Note</label>`);
    out.push(`              <textarea id="in-${id}"></textarea>`);
  } else if (item.kind === "bool") {
    out.push(`              <label for="in-${id}">Measured</label>`);
    out.push(`              <select id="in-${id}">`);
    [
      ["", "not seen"],
      ["yes", "yes"],
      ["no", "no"],
    ].forEach(([v, text]) => out.push(`                <option value="${v}">${text}</option>`));
    out.push("              </select>");
  } else {
    const label = item.kind === "ratio" ? "Measured N" : "Measured (" + item.unit + ")";
    out.push(`              <label for="in-${id}">${esc(label)}</label>`);
    out.push(`              <input type="number" id="in-${id}" inputmode="numeric" min="0" step="1" />`);
  }
  out.push("            </div>");
  out.push("          </div>");
  out.push('          <p class="muted" data-verdict>not measured</p>');
  if (item.kind !== "note") {
    out.push(`          <label for="fix-${id}">If it fails, what would fixing it be?</label>`);
    out.push(`          <select id="fix-${id}">`);
    [
      ["", "not decided"],
      ["cheap", "cheap: a threshold, a handle, a grab bar, a light"],
      ["expensive", "expensive: a widened opening, a rebuilt bathroom, a ramp with its run"],
      ["cannot", "cannot be fixed: the site, the storey count, the plot"],
    ].forEach(([v, text]) => out.push(`            <option value="${v}">${text}</option>`));
    out.push("          </select>");
  }
  if (item.source) {
    out.push(
      `          <p class="src"><a href="${esc(item.source.url)}">${esc(item.source.std)}, ${esc(item.source.clause)}</a></p>`,
    );
  }
  out.push("        </div>");
  return out.join("\n");
}

function formBody(page) {
  const out = [];
  sectionsFor(page, spec).forEach((section) => {
    if (section.heading) {
      out.push(`        <h2 id="group-${esc(section.group.id)}">${esc(section.group.title)}</h2>`);
      if (section.group.intro) out.push(`        <p class="muted">${esc(section.group.intro)}</p>`);
    }
    section.items.forEach((i) => out.push(row(i)));
  });
  return out.join("\n");
}

const form = AMBANG_PAGES.screen.children.find((c) => c.id === "form");
if (!form || !form.children) throw new Error("assets/pages.js has no form pages under screen");

const specPages = new Map(AMBANG_PAGES.spec.children.map((c) => [c.id, c]));
const rows = form.children.reduce(
  (n, area) => n + sectionsFor(specPages.get(area.area), spec).reduce((m, s) => m + s.items.length, 0),
  0,
);

const ok = `ok: the tool list and the ${form.children.length} form pages match the data (${tools.length} tools, ${rows} rows)`;
const stale = "a screening page is stale";

build("screen/tools/index.html", [["tools", toolsBlock]], { ok, stale });
form.children.forEach((area) => {
  const source = specPages.get(area.area);
  if (!source) throw new Error(`form area ${area.id} names ${area.area}, which is not a spec page`);
  build(`screen/form/${area.id}/index.html`, [["form", formBody(source)]], { ok, stale });
});

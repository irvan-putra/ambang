#!/usr/bin/env node
/* Write each spec page: the drawing that goes with it, and its own requirements.
 *
 * The list is the point of the pages, so it cannot depend on JavaScript running:
 * a reader with scripts off, a crawler or a link preview should still see every
 * dimension and its clause. Each page carries the requirements assets/pages.js
 * gives it, from assets/spec.js, and the drawing assets/steps.js puts beside it,
 * and nothing else. tools/check.mjs refuses a requirement that lands on no page
 * or on two, so nothing is lost between them.
 *
 *   node tools/build-spec.mjs          write the pages
 *   node tools/build-spec.mjs --check   fail if a page is stale
 */
import { build, esc, load, requirement, sectionsFor } from "./lib.mjs";

const { AMBANG } = load("assets/spec.js");
const { AMBANG_PAGES } = load("assets/pages.js");
const { AMBANG_STEPS, AMBANG_STEPS_DEFS } = load("assets/steps.js");
const spec = AMBANG.spec;

const figure = (s) =>
  `        <figure class="step">\n          ${s.svg}\n          <figcaption>${s.caption}</figcaption>\n        </figure>`;

function item(item) {
  const out = [`          <div class="item" data-item="${esc(item.id)}">`];
  const badge = item.origin === "id" ? ' <span class="badge">Indonesia</span>' : "";
  out.push(`            <h4>${esc(item.label)}${badge}</h4>`);
  out.push(`            <p><span class="req">${esc(requirement(item))}</span></p>`);
  out.push(`            <p class="muted">${esc(item.ask)}</p>`);
  if (item.note) {
    const cls = item.relation ? `relation rel-${esc(item.relation)}` : "relation";
    out.push(`            <p class="${cls}">${esc(item.note)}</p>`);
  }
  if (item.source) {
    out.push(
      `            <p class="src"><a href="${esc(item.source.url)}">${esc(item.source.std)}, ${esc(item.source.clause)}</a></p>`,
    );
  }
  out.push("          </div>");
  return out.join("\n");
}

function pageBody(page) {
  const out = [];
  sectionsFor(page, spec).forEach((section) => {
    if (section.heading) {
      out.push(`        <h2 id="group-${esc(section.group.id)}">${esc(section.group.title)}</h2>`);
      if (section.group.intro) out.push(`        <p class="muted">${esc(section.group.intro)}</p>`);
    }
    section.items.forEach((i) => out.push(item(i)));
  });
  return out.join("\n");
}

const ok = "ok: every spec page matches its requirements";
const stale = "a spec page is stale";

AMBANG_PAGES.spec.children.forEach((page) => {
  const steps = page.steps.map((id) => {
    const s = AMBANG_STEPS.find((x) => x.id === id);
    if (!s) throw new Error(`${page.id} names the drawing ${id}, which is not in assets/steps.js`);
    return s;
  });
  const figures = steps.length
    ? [AMBANG_STEPS_DEFS, '<div class="steps">', ...steps.map(figure), "</div>"].join("\n")
    : "";
  const blocks = [];
  if (steps.length) blocks.push(["steps", figures]);
  if (page.take.length) blocks.push(["spec", pageBody(page)]);
  if (blocks.length) build(`spec/${page.id}/index.html`, blocks, { ok, stale });
});

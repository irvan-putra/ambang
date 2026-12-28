#!/usr/bin/env node
/* Write every index and the opening of every page under it.
 *
 * Each index lists its children with one line saying what is inside, and that
 * same line opens the child page under its name. Both come from assets/pages.js,
 * so a name is never the only clue and the index and the page cannot disagree.
 * A node may have children of its own (the form has a page per area), and the
 * same two writes happen at that depth.
 *
 *   node tools/build-index.mjs          write them
 *   node tools/build-index.mjs --check   fail if a page has drifted from the tree
 */
import { build, esc, load, title } from "./lib.mjs";

const { AMBANG_PAGES } = load("assets/pages.js");
if (!AMBANG_PAGES) throw new Error("assets/pages.js did not define AMBANG_PAGES");

const ok = "ok: every index and every page opening matches the tree";
const stale = "a page does not match assets/pages.js";

function walk(path, node, back) {
  /* children are listed under the heading their group names, in the order they
   * appear: the areas first, then the examples, so a worked example is never
   * read as another area */
  const rows = [];
  let group; /* undefined, so the first child always opens its list */
  node.children.forEach((c) => {
    const g = c.group || null;
    if (g !== group) {
      if (rows.length) rows.push("      </ul>");
      if (g) rows.push(`      <h2 class="index-group">${esc(g)}</h2>`);
      rows.push('      <ul class="index">');
      group = g;
    }
    rows.push(`        <li><a href="${esc(c.id)}/">${esc(c.title)}</a><span>${esc(c.line)}</span></li>`);
  });
  if (rows.length) rows.push("      </ul>");
  build(`${path}/index.html`, [["children", rows.join("\n")]], { ok, stale });

  node.children.forEach((c) => {
    const head = [
      `      <a class="back" href="../">← ${esc(c.back || back)}</a>`,
      `      <h1>${esc(c.title)}</h1>`,
      `      <p class="lead">${esc(c.line)}</p>`,
    ].join("\n");
    build(`${path}/${c.id}/index.html`, [["head", head]], { ok, stale });
    title(`${path}/${c.id}/index.html`, `${c.title} · ambang`, { ok, stale });
    if (c.children) walk(`${path}/${c.id}`, c, c.back || c.title);
  });
}

Object.entries(AMBANG_PAGES).forEach(([section, tree]) => {
  walk(section, tree, tree.title);
});

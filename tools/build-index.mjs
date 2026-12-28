#!/usr/bin/env node
/* Write the three indexes and the opening of every page under them.
 *
 * Each index lists its children with one line saying what is inside, and that
 * same line opens the child page under its name. Both come from assets/pages.js,
 * so a name is never the only clue and the index and the page cannot disagree.
 *
 *   node tools/build-index.mjs          write them
 *   node tools/build-index.mjs --check   fail if a page has drifted from the tree
 */
import { build, esc, load } from "./lib.mjs";

const { AMBANG_PAGES } = load("assets/pages.js");
if (!AMBANG_PAGES) throw new Error("assets/pages.js did not define AMBANG_PAGES");

let ok = "ok: the three indexes and every page opening match the tree";
const stale = "a page does not match assets/pages.js";

Object.entries(AMBANG_PAGES).forEach(([section, tree]) => {
  const rows = [
    '      <ul class="index">',
    ...tree.children.map(
      (c) =>
        `        <li><a href="${esc(c.id)}/">${esc(c.title)}</a><span>${esc(c.line)}</span></li>`,
    ),
    "      </ul>",
  ].join("\n");
  build(`${section}/index.html`, [["children", rows]], { ok, stale });

  tree.children.forEach((c) => {
    const head = [
      `      <a class="back" href="../">← ${esc(tree.title)}</a>`,
      `      <h1>${esc(c.title)}</h1>`,
      `      <p class="lead">${esc(c.line)}</p>`,
    ].join("\n");
    build(`${section}/${c.id}/index.html`, [["head", head]], { ok, stale });
  });
});

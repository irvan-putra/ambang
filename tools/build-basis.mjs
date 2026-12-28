#!/usr/bin/env node
/* Write the standards table into the spec page as static HTML.
 *
 * The table says which country's rules the spec comes from, so it cannot depend
 * on a script running: a reader with JavaScript off, a crawler or a link preview
 * should still see the standards and where they apply. The rows come from
 * assets/spec.js, the same file the spec pages read, and each name keeps its
 * link. It sits on the spec's own index, where the argument it belongs to is.
 *
 *   node tools/build-basis.mjs          write it
 *   node tools/build-basis.mjs --check   fail if the committed page is stale
 */
import { build, esc, load } from "./lib.mjs";

const { AMBANG } = load("assets/spec.js");
const spec = AMBANG.spec;

const rows = (spec.basis || [])
  .map(
    (b) =>
      `          <tr data-basis="${esc(b.id)}">` +
      `<td><a href="${esc(b.url)}">${esc(b.name)}</a></td>` +
      `<td data-label="Where it applies">${esc(b.country)}</td>` +
      `<td data-label="What it asks of a private house">${esc(b.applies)}</td></tr>`,
  )
  .join("\n");

build("spec/index.html", [["basis", rows]], {
  ok: "ok: the standards table matches the data",
  stale: "spec/index.html does not match the standards data",
});

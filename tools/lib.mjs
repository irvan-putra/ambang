/* Shared bits for the builders: read the data, write one block into one page,
 * and fail the same way whether it is a write or a --check.
 *
 * Every page on the site is generated the same way: a marker pair in the HTML,
 * a builder that fills it from the data, and --check, which is what CI runs. A
 * page that has drifted from its data fails rather than shipping.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

/* The tree the builders read and write: this file's own repository unless --root
 * names another one, which is what tools/builder-tests.mjs uses to run the real
 * builder against a copy with one page made stale. */
const rootAt = process.argv.indexOf("--root");
export const root =
  rootAt > 0 && process.argv[rootAt + 1]
    ? process.argv[rootAt + 1]
    : join(dirname(fileURLToPath(import.meta.url)), "..");

/* the data files are plain scripts that hang things on window */
export function load(...files) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  for (const f of files) {
    vm.runInContext(readFileSync(join(root, f), "utf8"), sandbox, { filename: f });
  }
  return sandbox.window;
}

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const idr = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })
    .format(Math.round(n))
    /* a plain space, so the price is searchable and copyable rather than NBSP */
    .replace(/\u00a0/g, " ");

/* one requirement, written the same way on every page that shows it */
export function requirement(item) {
  /* some requirements are not a number to beat: two rails at two heights is a
   * shape, and printing "650 mm or more" would invite one rail at 650 */
  if (item.shows) return item.shows;
  if (item.kind === "bool") return "a yes";
  if (item.kind === "note") return "record it";
  if (item.kind === "ratio") return "1 : " + item.value + " or flatter";
  if (item.kind === "min") return item.value + " " + item.unit + " or more";
  if (item.kind === "max") return item.value + " " + item.unit + " or less";
  return String(item.value);
}

/* splice one block between its markers, keeping the end marker's indentation */
export function splice(text, name, block, page) {
  const start = `<!-- ${name}:begin -->`;
  const end = `<!-- ${name}:end -->`;
  const a = text.indexOf(start);
  const b = text.indexOf(end);
  if (a < 0 || b < 0) {
    throw new Error(`${page} has no ${start} / ${end} markers`);
  }
  const indent = text.slice(text.lastIndexOf("\n", b) + 1, b);
  return text.slice(0, a + start.length) + "\n" + block + "\n" + indent + text.slice(b);
}

/* write every block into its page, or with --check say which page is stale */
export function build(page, blocks, { ok, stale }) {
  const file = join(root, page);
  const before = readFileSync(file, "utf8");
  let after = before;
  for (const [name, block] of blocks) after = splice(after, name, block, page);

  if (process.argv.includes("--check")) {
    if (after !== before) {
      console.error(`${stale}: run node ${process.argv[1].replace(root + "/", "")}`);
      process.exit(1);
    }
    console.log(ok);
    return;
  }
  writeFileSync(file, after);
  console.log(ok);
}

/* a page's requirements, in its own order, gathered into the sections they come
 * from: a page takes whole groups and single items, and a section's heading is
 * left out when the page is already named after it */
export function sectionsFor(page, spec) {
  const groupById = new Map(spec.groups.map((g) => [g.id, g]));
  const groupOf = new Map();
  spec.groups.forEach((g) => g.items.forEach((i) => groupOf.set(i.id, g)));

  const out = [];
  const seen = new Map();
  for (const take of page.take) {
    const g = groupById.get(take) || groupOf.get(take);
    if (!g) throw new Error(`${page.id} takes ${take}, which is not a group or a requirement`);
    if (!seen.has(g.id)) {
      const section = { group: g, items: [], heading: g.title !== page.title };
      seen.set(g.id, section);
      out.push(section);
    }
    if (groupById.has(take)) seen.get(g.id).items.push(...g.items);
    else seen.get(g.id).items.push(g.items.find((i) => i.id === take));
  }
  return out;
}

/* the tab title comes from the tree too, so a page renamed in assets/pages.js
 * does not keep its old name in the browser tab */
export function title(page, text, { ok, stale }) {
  const file = join(root, page);
  const before = readFileSync(file, "utf8");
  const after = before.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(text)}</title>`);
  if (process.argv.includes("--check")) {
    if (after !== before) {
      console.error(`${stale}: run node ${process.argv[1].replace(root + "/", "")}`);
      process.exit(1);
    }
    return;
  }
  if (after !== before) writeFileSync(file, after);
}

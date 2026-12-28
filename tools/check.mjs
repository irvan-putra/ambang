#!/usr/bin/env node
/* Check the specification data before anything is published.
 *
 * A wrong dimension is the one failure this project cannot afford: it looks
 * authoritative, it is printed next to a clause number, and somebody builds to
 * it. So every scored entry must carry a number, a unit and a source with a
 * clause and an https link, and the ids must be unique.
 *
 *   node tools/check.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, "assets/spec.js"), "utf8"), sandbox);
const spec = sandbox.window.AMBANG.spec;

const htmlEsc = (v) =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const problems = [];
const seen = new Set();
const kinds = new Set(["min", "max", "ratio", "bool", "note"]);
const relations = new Set(["adds", "stricter", "looser", "two-elements", "same"]);
let scored = 0;

if (!spec || !Array.isArray(spec.groups) || !spec.groups.length) {
  problems.push("spec has no groups");
}

(spec.groups || []).forEach((group) => {
  if (!group.id || !group.title) problems.push(`group without id or title: ${JSON.stringify(group.title)}`);
  (group.items || []).forEach((item) => {
    const where = `${group.id}/${item.id}`;
    if (!item.id) problems.push(`item without id in ${group.id}`);
    if (seen.has(item.id)) problems.push(`duplicate id: ${item.id}`);
    seen.add(item.id);
    if (!item.label) problems.push(`${where}: no label`);
    if (!item.ask) problems.push(`${where}: no instruction on what to measure`);
    if (!kinds.has(item.kind)) problems.push(`${where}: unknown kind ${item.kind}`);

    if (item.kind === "note") return;
    scored++;
    if (item.kind === "bool") {
      /* a yes-or-no requirement carries no number of its own */
    } else if (typeof item.value !== "number" || !isFinite(item.value) || item.value <= 0) {
      problems.push(`${where}: value must be a positive number`);
    }
    if (item.kind === "ratio" && !(item.value > 1)) {
      problems.push(`${where}: a ratio is written 1:N with N greater than 1`);
    }
    if (item.origin === "id") {
      if (!relations.has(item.relation)) {
        problems.push(`${where}: an Indonesian entry must say its relation to the international set`);
      }
      if (!item.note) problems.push(`${where}: an Indonesian entry must say whether it adds a check, is stricter, is looser, wants two elements, or is the same number`);
      if (item.relation !== "adds" && !item.beside) {
        problems.push(`${where}: name the international item it sits beside`);
      }
      if (item.beside && !seen.has(item.beside)) {
        problems.push(`${where}: sits beside ${item.beside}, which is not in the spec`);
      }
    }
    if (item.kind !== "bool" && item.kind !== "ratio" && !item.unit) {
      problems.push(`${where}: no unit`);
    }
    const source = item.source;
    if (!source) {
      problems.push(`${where}: no source`);
    } else {
      if (!source.std) problems.push(`${where}: source has no standard`);
      if (!source.clause) problems.push(`${where}: source has no clause`);
      if (!source.url || !/^https:\/\//.test(source.url)) {
        problems.push(`${where}: source needs an https link`);
      }
    }
  });
});

/* every price in the tool list carries its listing and the day it was read */
const toolsSandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, "assets/tools.js"), "utf8"), toolsSandbox);
const tools = toolsSandbox.window.AMBANG.tools || [];
if (!tools.length) problems.push("no tools listed");
tools.forEach((t) => {
  if (!t.id || !t.name || !t.for) problems.push(`tool without id, name or purpose: ${JSON.stringify(t.name)}`);
  const price = t.price || {};
  const hasAmount = typeof price.amount === "number" && price.amount > 0;
  if (hasAmount) {
    if (!price.source || !/^https:\/\//.test(price.source)) {
      problems.push(`tool ${t.id}: a price needs the listing it came from, as an https link`);
    }
    if (!price.read_on || !/^\d{4}-\d{2}-\d{2}$/.test(price.read_on)) {
      problems.push(`tool ${t.id}: a price needs the day it was read, as YYYY-MM-DD`);
    }
    if (!t.model) problems.push(`tool ${t.id}: a price needs the exact model or size it was read for`);
    if (!t.seller || !t.seller.name || !["official store", "marketplace"].includes(t.seller.kind)) {
      problems.push(`tool ${t.id}: a price needs its seller, marked as an official store or a marketplace`);
    }
  } else if (price.amount !== null && price.amount !== undefined) {
    problems.push(`tool ${t.id}: a price is either a number with a source and a date, or null`);
  }
  if (t.market) {
    const m = t.market;
    if (!(m.amount > 0)) problems.push(`tool ${t.id}: a marketplace price needs an amount`);
    if (!m.source || !/^https:\/\//.test(m.source)) {
      problems.push(`tool ${t.id}: a marketplace price needs the listing it came from, as an https link`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.read_on || "")) {
      problems.push(`tool ${t.id}: a marketplace price needs the day it was read, as YYYY-MM-DD`);
    }
    if (!m.marketplace) problems.push(`tool ${t.id}: a marketplace price needs the marketplace's name`);
    if (!m.seller) problems.push(`tool ${t.id}: a marketplace price needs the seller's name`);
    if (!m.model) problems.push(`tool ${t.id}: a marketplace price needs the listing's own title`);
  }
  if (t.repair) {
    if (!(t.repair.amount > 0) || !t.repair.source || !/^https:\/\//.test(t.repair.source) || !/^\d{4}-\d{2}-\d{2}$/.test(t.repair.read_on || "")) {
      problems.push(`tool ${t.id}: a repair price needs an amount, an https source and the day it was read`);
    }
  }
});

/* the tool list and the form are content, so they are in the HTML, not only
 * built by the page script: a reader with JavaScript off must see the prices */
const homeHtml = existsSync(join(root, "index.html")) ? readFileSync(join(root, "index.html"), "utf8") : "";
if (!homeHtml.includes("<!-- basis:begin -->")) {
  problems.push("index.html has lost its basis markers, so the standards table cannot be built");
} else if (!/data-basis="ada"/.test(homeHtml) || !homeHtml.includes("https://www.access-board.gov/ada/")) {
  problems.push("index.html renders the standards table only in JavaScript: write it into the HTML");
}

const screenHtml = existsSync(join(root, "screen/index.html"))
  ? readFileSync(join(root, "screen/index.html"), "utf8")
  : "";
if (!screenHtml.includes("<!-- tools:begin -->") || !screenHtml.includes("<!-- form:begin -->")) {
  problems.push("screen/index.html has lost its tools or form markers, so the static list cannot be built");
}
if (/<div id="(tools|form)"><\/div>/.test(screenHtml)) {
  problems.push("screen/index.html renders the tools or the form only in JavaScript: write them into the HTML");
}
const sen = (n) => new Intl.NumberFormat("id-ID").format(n);
tools.forEach((t) => {
  if (!(t.price && typeof t.price.amount === "number" && t.price.amount > 0)) return;
  if (!screenHtml.includes(sen(t.price.amount))) {
    problems.push(`screen/index.html does not carry the price for ${t.id} (${sen(t.price.amount)})`);
  }
  if (!screenHtml.includes(t.price.source)) {
    problems.push(`screen/index.html does not carry the listing link for ${t.id}`);
  }
  if (!screenHtml.includes(t.model) && !screenHtml.includes(htmlEsc(t.model))) {
    problems.push(`screen/index.html does not carry the model for ${t.id}`);
  }
  if (!screenHtml.includes(t.price.read_on)) {
    problems.push(`screen/index.html does not carry the read date for ${t.id}`);
  }
});
if (!screenHtml.includes('data-item="door-clear"')) {
  problems.push("screen/index.html has no static requirement rows: the form is JavaScript-only");
}

/* a relation is a claim about two numbers, so the numbers have to bear it out:
 * a line called stricter must be stricter than the international one it names */
const intl = new Map();
spec.groups
  .filter((g) => g.id !== "indonesia")
  .forEach((g) => g.items.forEach((i) => intl.set(i.id, i)));
spec.groups
  .filter((g) => g.id === "indonesia")
  .forEach((g) =>
    g.items.forEach((item) => {
      if (item.relation === "adds" || item.relation === "two-elements") return;
      const other = intl.get(item.beside);
      if (!other) {
        problems.push(`${item.id}: set beside ${JSON.stringify(item.beside)}, which is not an international requirement`);
        return;
      }
      if (other.kind !== item.kind || other.unit !== item.unit) return;
      const a = item.value;
      const b = other.value;
      const stricter = item.kind === "max" ? a < b : a > b;
      const looser = item.kind === "max" ? a > b : a < b;
      if (item.relation === "stricter" && !stricter) {
        problems.push(`${item.id}: called stricter, but ${a} is not stricter than ${other.id}'s ${b}`);
      }
      if (item.relation === "looser" && !looser) {
        problems.push(`${item.id}: called looser, but ${a} is not looser than ${other.id}'s ${b}`);
      }
      if (item.relation === "same" && a !== b) {
        problems.push(`${item.id}: called the same, but ${a} is not ${other.id}'s ${b}`);
      }
    }),
  );

/* the worked example on the plan page is written by hand, so its arithmetic is
 * checked here: the numbers it prints have to be the numbers its own scenario
 * produces, and they have to be in the HTML rather than built by the script */
const journeyHtml = existsSync(join(root, "journey/index.html"))
  ? readFileSync(join(root, "journey/index.html"), "utf8")
  : "";
{
  const price = 1_000_000_000;
  const fees = 0.05;
  const mods = 55_000_000;
  const rentYear = 5_000_000 * 12;
  const upkeep = price * 0.01;
  const rate = 0.039;
  const cashIn = price + price * fees + mods;
  const net = rentYear - upkeep;
  const idr = (n) => "Rp " + new Intl.NumberFormat("id-ID").format(Math.round(n));
  const years = (Math.round((cashIn / net) * 10) / 10).toString().replace(".", ",");
  [
    [idr(cashIn), "cash to get in"],
    [idr(upkeep), "upkeep a year"],
    [idr(rentYear), "rent avoided a year"],
    [idr(net), "net a year"],
    [idr(rentYear / rate), "portfolio the rent would need"],
    [idr(net / rate), "portfolio the net is worth"],
    [years, "years to break even"],
  ].forEach(([value, what]) => {
    if (!journeyHtml.includes(value)) {
      problems.push(`journey/index.html does not carry the worked example's ${what} (${value})`);
    }
  });
  if (/<div id="result"[^>]*><\/div>/.test(journeyHtml) && !journeyHtml.includes("A worked example")) {
    problems.push("journey/index.html has a result box but no static worked example above it");
  }
}

/* the README quotes the count, so the count has to be the count */
const readme = readFileSync(join(root, "README.md"), "utf8");
const quoted = readme.match(/(\d+) scored requirements/);
if (!quoted) {
  problems.push("README.md no longer says how many requirements are scored");
} else if (Number(quoted[1]) !== scored) {
  problems.push(`README.md says ${quoted[1]} scored requirements, the spec has ${scored}`);
}

["index.html", "spec/index.html", "screen/index.html", "journey/index.html"].forEach((page) => {
  if (!existsSync(join(root, page))) problems.push(`missing page: ${page}`);
});

if (problems.length) {
  console.error(`${problems.length} problem(s):`);
  problems.forEach((p) => console.error("  " + p));
  process.exit(1);
}
console.log(`ok: ${scored} scored requirements, ${seen.size - scored} to record by hand, every one with a clause and a link`);

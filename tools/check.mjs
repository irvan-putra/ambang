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

/* The tree to check. It is this file's own repository unless --root names
 * another one, which is what tools/check-tests.mjs uses: it breaks one thing in
 * a copy and runs this same script against it, so the messages those cases
 * assert are the ones this script really prints. */
const rootAt = process.argv.indexOf("--root");
const root =
  rootAt > 0 && process.argv[rootAt + 1]
    ? process.argv[rootAt + 1]
    : join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, "assets/spec.js"), "utf8"), sandbox);
const spec = sandbox.window.AMBANG.spec;

const htmlEsc = (v) =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const problems = [];
const seen = new Set();
const kinds = new Set(["min", "max", "ratio", "bool", "note"]);
const relations = new Set([
  "adds",
  "stricter",
  "looser",
  "two-elements",
  "same",
]);
let scored = 0;

if (!spec || !Array.isArray(spec.groups) || !spec.groups.length) {
  problems.push("spec has no groups");
}
/* Every pass below reads the groups, and a spec without them must be reported rather than
 * crash the check: a tree with a broken spec should still say what is wrong with it. */
const groups = Array.isArray(spec && spec.groups) ? spec.groups : [];

groups.forEach((group) => {
  if (!group.id || !group.title)
    problems.push(`group without id or title: ${JSON.stringify(group.title)}`);
  (group.items || []).forEach((item) => {
    const where = `${group.id}/${item.id}`;
    if (!item.id) problems.push(`item without id in ${group.id}`);
    if (seen.has(item.id)) problems.push(`duplicate id: ${item.id}`);
    seen.add(item.id);
    if (!item.label) problems.push(`${where}: no label`);
    if (!item.ask) problems.push(`${where}: no instruction on what to measure`);
    if (!kinds.has(item.kind))
      problems.push(`${where}: unknown kind ${item.kind}`);

    if (item.kind === "note") return;
    scored++;
    if (item.kind === "bool") {
      /* a yes-or-no requirement carries no number of its own */
    } else if (
      typeof item.value !== "number" ||
      !isFinite(item.value) ||
      item.value <= 0
    ) {
      problems.push(`${where}: value must be a positive number`);
    }
    if (item.kind === "ratio" && !(item.value > 1)) {
      problems.push(`${where}: a ratio is written 1:N with N greater than 1`);
    }
    /* a line that asks for two elements cannot be printed as one number to beat:
     * "650 mm or more" invites one rail at 650, which is the requirement missed */
    if (item.relation === "two-elements") {
      if (!item.shows) {
        problems.push(
          `${where}: asks for two elements, so it has to say how it is written, not print one number`,
        );
      } else if (/^\d/.test(item.shows)) {
        problems.push(
          `${where}: asks for two elements, and its line still reads as one number (${item.shows})`,
        );
      }
    }

    if (item.origin === "id") {
      if (!relations.has(item.relation)) {
        problems.push(
          `${where}: an Indonesian entry must say its relation to the international set`,
        );
      }
      if (!item.note)
        problems.push(
          `${where}: an Indonesian entry must say whether it adds a check, is stricter, is looser, wants two elements, or is the same number`,
        );
      if (item.relation !== "adds" && !item.beside) {
        problems.push(`${where}: name the international item it sits beside`);
      }
      if (item.beside && !seen.has(item.beside)) {
        problems.push(
          `${where}: sits beside ${item.beside}, which is not in the spec`,
        );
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
vm.runInNewContext(
  readFileSync(join(root, "assets/tools.js"), "utf8"),
  toolsSandbox,
);
const tools = toolsSandbox.window.AMBANG.tools || [];
if (!tools.length) problems.push("no tools listed");
tools.forEach((t) => {
  if (!t.id || !t.name || !t.for)
    problems.push(
      `tool without id, name or purpose: ${JSON.stringify(t.name)}`,
    );
  const price = t.price || {};
  const hasAmount = typeof price.amount === "number" && price.amount > 0;
  if (hasAmount) {
    if (!price.source || !/^https:\/\//.test(price.source)) {
      problems.push(
        `tool ${t.id}: a price needs the listing it came from, as an https link`,
      );
    }
    if (!price.read_on || !/^\d{4}-\d{2}-\d{2}$/.test(price.read_on)) {
      problems.push(
        `tool ${t.id}: a price needs the day it was read, as YYYY-MM-DD`,
      );
    }
    if (!t.model)
      problems.push(
        `tool ${t.id}: a price needs the exact model or size it was read for`,
      );
    if (
      !t.seller ||
      !t.seller.name ||
      !["official store", "marketplace"].includes(t.seller.kind)
    ) {
      problems.push(
        `tool ${t.id}: a price needs its seller, marked as an official store or a marketplace`,
      );
    }
  } else if (price.amount !== null && price.amount !== undefined) {
    problems.push(
      `tool ${t.id}: a price is either a number with a source and a date, or null`,
    );
  }
  if (t.market) {
    const m = t.market;
    if (!(m.amount > 0))
      problems.push(`tool ${t.id}: a marketplace price needs an amount`);
    if (!m.source || !/^https:\/\//.test(m.source)) {
      problems.push(
        `tool ${t.id}: a marketplace price needs the listing it came from, as an https link`,
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.read_on || "")) {
      problems.push(
        `tool ${t.id}: a marketplace price needs the day it was read, as YYYY-MM-DD`,
      );
    }
    if (!m.marketplace)
      problems.push(
        `tool ${t.id}: a marketplace price needs the marketplace's name`,
      );
    if (!m.seller)
      problems.push(
        `tool ${t.id}: a marketplace price needs the seller's name`,
      );
    if (!m.model)
      problems.push(
        `tool ${t.id}: a marketplace price needs the listing's own title`,
      );
  }
  if (t.repair) {
    if (
      !(t.repair.amount > 0) ||
      !t.repair.source ||
      !/^https:\/\//.test(t.repair.source) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(t.repair.read_on || "")
    ) {
      problems.push(
        `tool ${t.id}: a repair price needs an amount, an https source and the day it was read`,
      );
    }
  }
});

/* every requirement lands on exactly one spec page, and every page is there */
const { AMBANG_PAGES } = (() => {
  const s = { window: {} };
  vm.runInNewContext(readFileSync(join(root, "assets/pages.js"), "utf8"), s);
  return s.window;
})();

const read = (p) =>
  existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : null;

/* the pages the tree names, and only those */
const pages = [];
["spec", "screen", "journey"].forEach((section) => {
  const tree = AMBANG_PAGES[section];
  const index = read(`${section}/index.html`);
  if (!index) {
    problems.push(`missing page: ${section}/index.html`);
    return;
  }
  if (!tree || !tree.children || !tree.children.length) {
    problems.push(`${section} has no children in assets/pages.js`);
    return;
  }
  tree.children.forEach((c) => {
    const html = read(`${section}/${c.id}/index.html`);
    if (!html) {
      problems.push(`missing page: ${section}/${c.id}/index.html`);
      return;
    }
    pages.push({ section, child: c, html });
    /* the index says what is inside, and the page opens with the same line */
    if (!index.includes(`href="${c.id}/"`))
      problems.push(`${section}/index.html does not link to ${c.id}/`);
    if (!index.includes(htmlEsc(c.line))) {
      problems.push(`${section}/index.html does not say what ${c.id} holds`);
    }
    if (!html.includes(htmlEsc(c.line))) {
      problems.push(
        `${section}/${c.id}/index.html does not open with the line the index gives it`,
      );
    }
    if (!html.includes('<a class="back" href="../">')) {
      problems.push(
        `${section}/${c.id}/index.html has no way back to its index`,
      );
    }
    (c.steps || []).forEach((s) => {
      if (!html.includes('class="step"'))
        problems.push(`${section}/${c.id}/index.html has no figure`);
    });
  });
});

/* nothing may be lost in the move: every requirement on exactly one page */
{
  const seenOn = new Map();
  pages
    .filter((p) => p.section === "spec")
    .forEach((p) => {
      for (const m of p.html.matchAll(/data-item="([^"]+)"/g)) {
        const id = m[1];
        seenOn.set(id, (seenOn.get(id) || []).concat(p.child.id));
      }
    });
  groups.forEach((g) =>
    g.items.forEach((i) => {
      const where = seenOn.get(i.id) || [];
      if (where.length === 0) problems.push(`${i.id} is on no spec page`);
      if (where.length > 1)
        problems.push(
          `${i.id} is on ${where.length} spec pages (${where.join(", ")})`,
        );
    }),
  );
  [...seenOn.keys()].forEach((id) => {
    if (!seen.has(id))
      problems.push(`spec pages carry ${id}, which is not in the spec`);
  });
}

/* the standards table is on the spec's own index, where the argument lives */
const specIndex = read("spec/index.html") || "";
if (!specIndex.includes("<!-- basis:begin -->")) {
  problems.push(
    "spec/index.html has lost its basis markers, so the standards table cannot be built",
  );
} else if (
  !/data-basis="ada"/.test(specIndex) ||
  !specIndex.includes("https://www.access-board.gov/ada/")
) {
  problems.push(
    "spec/index.html renders the standards table only in JavaScript: write it into the HTML",
  );
}

/* the tools and their prices are content, so they are in the HTML, not only
 * built by the page script: a reader with JavaScript off must see the prices */
const toolsHtml = read("screen/tools/index.html") || "";
if (!toolsHtml.includes("<!-- tools:begin -->")) {
  problems.push("screen/tools/index.html has lost its tools markers");
}
const sen = (n) => new Intl.NumberFormat("id-ID").format(n);
tools.forEach((t) => {
  if (!(t.price && typeof t.price.amount === "number" && t.price.amount > 0))
    return;
  if (!toolsHtml.includes(sen(t.price.amount))) {
    problems.push(
      `screen/tools/index.html does not carry the price for ${t.id} (${sen(t.price.amount)})`,
    );
  }
  if (!toolsHtml.includes(t.price.source)) {
    problems.push(
      `screen/tools/index.html does not carry the listing link for ${t.id}`,
    );
  }
  if (!toolsHtml.includes(t.model) && !toolsHtml.includes(htmlEsc(t.model))) {
    problems.push(
      `screen/tools/index.html does not carry the model for ${t.id}`,
    );
  }
  if (!toolsHtml.includes(t.price.read_on)) {
    problems.push(
      `screen/tools/index.html does not carry the read date for ${t.id}`,
    );
  }
});

/* every form row is on exactly one form page, and the rows are the spec's own
 * requirements: nothing dropped in the split, nothing counted twice */
{
  const form = AMBANG_PAGES.screen.children.find((c) => c.id === "form");
  if (!form || !form.children || !form.children.length) {
    problems.push("assets/pages.js has no form pages under screen");
  } else {
    const seenOn = new Map();
    form.children.forEach((area) => {
      const html = read(`screen/form/${area.id}/index.html`);
      if (!html) {
        problems.push(`missing page: screen/form/${area.id}/index.html`);
        return;
      }
      if (!html.includes("<!-- form:begin -->")) {
        problems.push(
          `screen/form/${area.id}/index.html has lost its form markers`,
        );
      }
      if (/<div id="(tools|form)"><\/div>/.test(html)) {
        problems.push(
          `screen/form/${area.id}/index.html renders its rows only in JavaScript`,
        );
      }
      for (const m of html.matchAll(/data-item="([^"]+)"/g)) {
        seenOn.set(m[1], (seenOn.get(m[1]) || []).concat(area.id));
      }
    });
    groups.forEach((g) =>
      g.items.forEach((i) => {
        const where = seenOn.get(i.id) || [];
        if (where.length === 0)
          problems.push(`the form has no row for ${i.id}`);
        if (where.length > 1)
          problems.push(
            `the form has ${where.length} rows for ${i.id} (${where.join(", ")})`,
          );
      }),
    );
    [...seenOn.keys()].forEach((id) => {
      if (!seen.has(id))
        problems.push(`the form carries ${id}, which is not in the spec`);
    });
    const index = read("screen/form/index.html") || "";
    if (!index.includes('id="summary"')) {
      problems.push(
        "screen/form/index.html has lost the tally that counts the whole list",
      );
    }
  }
}
/* a relation is a claim about two numbers, so the numbers have to bear it out:
 * a line called stricter must be stricter than the international one it names */
const intl = new Map();
groups
  .filter((g) => g.id !== "indonesia")
  .forEach((g) => g.items.forEach((i) => intl.set(i.id, i)));
groups
  .filter((g) => g.id === "indonesia")
  .forEach((g) =>
    g.items.forEach((item) => {
      if (item.relation === "adds" || item.relation === "two-elements") return;
      const other = intl.get(item.beside);
      if (!other) {
        problems.push(
          `${item.id}: set beside ${JSON.stringify(item.beside)}, which is not an international requirement`,
        );
        return;
      }
      if (other.kind !== item.kind || other.unit !== item.unit) return;
      const a = item.value;
      const b = other.value;
      const stricter = item.kind === "max" ? a < b : a > b;
      const looser = item.kind === "max" ? a > b : a < b;
      if (item.relation === "stricter" && !stricter) {
        problems.push(
          `${item.id}: called stricter, but ${a} is not stricter than ${other.id}'s ${b}`,
        );
      }
      if (item.relation === "looser" && !looser) {
        problems.push(
          `${item.id}: called looser, but ${a} is not looser than ${other.id}'s ${b}`,
        );
      }
      if (item.relation === "same" && a !== b) {
        problems.push(
          `${item.id}: called the same, but ${a} is not ${other.id}'s ${b}`,
        );
      }
    }),
  );

/* the worked example on the plan page is written by hand, so its arithmetic is
 * checked here: the numbers it prints have to be the numbers its own scenario
 * produces, and they have to be in the HTML rather than built by the script */
const exampleHtml = existsSync(join(root, "journey/example/index.html"))
  ? readFileSync(join(root, "journey/example/index.html"), "utf8")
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
  const idr = (n) =>
    "Rp " + new Intl.NumberFormat("id-ID").format(Math.round(n));
  const years = (Math.round((cashIn / net) * 10) / 10)
    .toString()
    .replace(".", ",");
  [
    [idr(cashIn), "cash to get in"],
    [idr(upkeep), "upkeep a year"],
    [idr(rentYear), "rent avoided a year"],
    [idr(net), "net a year"],
    [idr(rentYear / rate), "portfolio the rent would need"],
    [idr(net / rate), "portfolio the net is worth"],
    [years, "years to break even"],
  ].forEach(([value, what]) => {
    if (!exampleHtml.includes(value)) {
      problems.push(
        `journey/example/index.html does not carry the worked example's ${what} (${value})`,
      );
    }
  });
  /* the result box is the reader's own numbers, and it is on the page below */
  const numbersHtml = existsSync(join(root, "journey/numbers/index.html"))
    ? readFileSync(join(root, "journey/numbers/index.html"), "utf8")
    : "";
  if (!/<div class="box out" id="result"/.test(numbersHtml)) {
    problems.push("journey/numbers/index.html has lost the result box");
  }
  if (!numbersHtml.includes('id="mods"')) {
    problems.push(
      "journey/numbers/index.html has lost the modification list from the screening",
    );
  }
}

/* the README quotes the count, so the count has to be the count */
const readme = readFileSync(join(root, "README.md"), "utf8");
const quoted = readme.match(/(\d+) scored requirements/);
if (!quoted) {
  problems.push("README.md no longer says how many requirements are scored");
} else if (Number(quoted[1]) !== scored) {
  problems.push(
    `README.md says ${quoted[1]} scored requirements, the spec has ${scored}`,
  );
}

/* an index lists its children as a list, and lists all of them: a page that
 * lost its <ul> still shows the lines, so the list has to be checked as markup */
{
  const checkIndex = (path, node) => {
    const html = read(`${path}/index.html`);
    if (!html) return;
    const a = html.indexOf("<!-- children:begin -->");
    const b = html.indexOf("<!-- children:end -->");
    if (a < 0 || b < 0) {
      problems.push(`${path}/index.html has no children markers`);
      return;
    }
    const block = html.slice(a, b);
    const items = (block.match(/<li>/g) || []).length;
    if (items !== (node.children || []).length) {
      problems.push(
        `${path}/index.html lists ${items} children, the tree has ${(node.children || []).length}`,
      );
    }
    if (!block.includes('<ul class="index">')) {
      problems.push(
        `${path}/index.html lists its children without the index list`,
      );
    }
    (node.children || []).forEach((c) => {
      if (c.children) checkIndex(`${path}/${c.id}`, c);
    });
  };
  ["spec", "screen", "journey"].forEach((s) => checkIndex(s, AMBANG_PAGES[s]));
}

/* every link and every asset a page asks for has to exist: a page one directory
 * deeper than its neighbours is one ../ short of a stylesheet, and that is a
 * page that renders unstyled and says nothing about it */
{
  const all = [
    "index.html",
    "spec/index.html",
    "screen/index.html",
    "journey/index.html",
  ];
  const collect = (section, node, path) => {
    (node.children || []).forEach((c) => {
      all.push(`${path}/${c.id}/index.html`);
      if (c.children) collect(section, c, `${path}/${c.id}`);
    });
  };
  ["spec", "screen", "journey"].forEach((s) => collect(s, AMBANG_PAGES[s], s));

  all.forEach((page) => {
    const html = read(page);
    if (!html) return;
    const dir = page.split("/").slice(0, -1).join("/");
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const href = m[1];
      if (/^(https?:|mailto:|#)/.test(href)) continue;
      const [target, hash] = href.split("#");
      if (!target) continue;
      const resolved = target.startsWith("/")
        ? join(root, target)
        : join(root, dir, target);
      const file = target.endsWith("/")
        ? join(resolved, "index.html")
        : resolved;
      if (!existsSync(file))
        problems.push(`${page} links to ${href}, which is not there`);
      else if (hash && target.endsWith(".html")) {
        const dest = readFileSync(file, "utf8");
        if (!dest.includes(`id="${hash}"`))
          problems.push(
            `${page} links to ${href}, and that page has no #${hash}`,
          );
      } else if (hash && target.endsWith("/")) {
        const dest = readFileSync(file, "utf8");
        if (!dest.includes(`id="${hash}"`))
          problems.push(
            `${page} links to ${href}, and that page has no #${hash}`,
          );
      }
    }
  });
}

/* an inline script has to parse, on every page: a page that ships a syntax
 * error is a page whose form or plan silently does nothing */
{
  const all = [
    "index.html",
    ...pages.map((p) => `${p.section}/${p.child.id}/index.html`),
  ];
  all.forEach((page) => {
    const html = read(page);
    if (!html) return;
    /* a script tag with a src, or one that carries data rather than code, is not
     * JavaScript to parse */
    const blocks = [
      ...html.matchAll(
        /<script(?![^>]*\bsrc=)(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g,
      ),
    ].map((m) => m[1]);
    blocks.forEach((code, i) => {
      try {
        new vm.Script(code, { filename: `${page} inline script ${i + 1}` });
      } catch (e) {
        problems.push(
          `${page} has an inline script that does not parse: ${e.message}`,
        );
      }
    });
    if (/<script>\s*<script>/.test(html))
      problems.push(`${page} has a script tag inside a script tag`);
  });
}

if (!existsSync(join(root, "index.html")))
  problems.push("missing page: index.html");

if (problems.length) {
  console.error(`${problems.length} problem(s):`);
  problems.forEach((p) => console.error("  " + p));
  process.exit(1);
}
console.log(
  `ok: ${scored} scored requirements, ${seen.size - scored} to record by hand, every one with a clause and a link`,
);

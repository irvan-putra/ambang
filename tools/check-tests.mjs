#!/usr/bin/env node
// The check's failure paths, driven one at a time.
//
// tools/check.mjs only reaches a message when the thing it guards is broken, so
// running it on a good tree measures one arm of every branch and none of the
// rest. Each case here copies the repository into a temporary tree, breaks one
// thing, runs the real script there, and asserts the message it prints - the
// same command a person runs, against the same code.
//
//   node tools/check-tests.mjs
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COPY = [
  "assets",
  "tools",
  "index.html",
  "spec",
  "screen",
  "journey",
  "data",
  "README.md",
];

let failures = 0;
const ok = (name) => console.log(`ok   ${name}`);
const bad = (name, why) => {
  failures += 1;
  console.error(`FAIL ${name}: ${why}`);
};

/** A copy of the repository with nothing broken. */
function tree() {
  const dir = mkdtempSync(join(tmpdir(), "ambang-check-"));
  for (const path of COPY) {
    cpSync(join(ROOT, path), join(dir, path), { recursive: true });
  }
  return dir;
}

/** Run the real check in that tree. */
function run(dir) {
  // The repository's own script, pointed at the copy: a copy of the script would
  // measure nothing of the file that ships.
  const result = spawnSync(
    process.execPath,
    [join(ROOT, "tools", "check.mjs"), "--root", dir],
    { cwd: dir, encoding: "utf8" },
  );
  return { status: result.status, out: `${result.stdout}${result.stderr}` };
}

/** One case: break the tree with `break_`, then look for `says` in what it printed. */
function case_(name, break_, says) {
  const dir = tree();
  try {
    break_(dir);
    const { status, out } = run(dir);
    if (status === 0)
      return bad(
        name,
        `the check passed; it should have said ${JSON.stringify(says)}`,
      );
    if (!out.includes(says))
      return bad(
        name,
        `it said ${JSON.stringify(out.trim().split("\n").slice(0, 2).join(" | "))}`,
      );
    ok(name);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Append a statement to the spec, so the mutation reads as the data it breaks. */
const spec = (dir, statement) => {
  const path = join(dir, "assets", "spec.js");
  writeFileSync(path, `${readFileSync(path, "utf8")}\n${statement}\n`);
};

/** Edit a file in the copy: the page rules read the HTML, so they are broken in the HTML. */
const edit = (dir, path, change) => {
  const file = join(dir, path);
  writeFileSync(file, change(readFileSync(file, "utf8")));
};

/** The same, for the tools list: a price rule is broken in the file the prices live in. */
const toolFile = (dir, statement) => {
  const path = join(dir, "assets", "tools.js");
  writeFileSync(path, `${readFileSync(path, "utf8")}\n${statement}\n`);
};

// The tree as it ships: the check passes, which is what makes the rest mean something.
{
  const dir = tree();
  try {
    const { status, out } = run(dir);
    if (status === 0 && out.includes("ok:"))
      ok("the tree this repository ships passes");
    else
      bad(
        "the tree this repository ships passes",
        out.trim().split("\n").slice(0, 3).join(" | "),
      );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

case_(
  "a spec with no groups",
  (d) => spec(d, "window.AMBANG.spec.groups = [];"),
  "spec has no groups",
);

// The Indonesian entries: each one has to say how it relates to the international set.
const firstId =
  "window.AMBANG.spec.groups.flatMap((g) => g.items).find((i) => i.origin === 'id')";

case_(
  "an Indonesian entry with no relation to the international set",
  (d) => spec(d, `${firstId}.relation = 'unknown';`),
  "must say its relation to the international set",
);
case_(
  "an Indonesian entry with no note",
  (d) => spec(d, `${firstId}.note = '';`),
  "must say whether it adds a check",
);
case_(
  "an Indonesian entry that names no neighbour",
  (d) =>
    spec(d, `Object.assign(${firstId}, {relation: 'stricter', beside: ''});`),
  "name the international item it sits beside",
);
case_(
  "an Indonesian entry that sits beside an item the spec does not have",
  (d) => spec(d, `${firstId}.beside = 'no-such-item';`),
  "which is not in the spec",
);

// The tools list: a price is four things at once, and a marketplace price is five more.
case_(
  "no tools listed",
  (d) => toolFile(d, "window.AMBANG.tools = [];"),
  "no tools listed",
);

// The pages: each rule below is a way a page can stop saying what the data says.
case_(
  "a spec index that lost its basis markers",
  (d) =>
    edit(d, "spec/index.html", (h) => h.replace("<!-- basis:begin -->", "")),
  "has lost its basis markers",
);
case_(
  "a standards table that only JavaScript would draw",
  (d) =>
    edit(d, "spec/index.html", (h) =>
      h.replace('data-basis="ada"', 'data-basis="other"'),
    ),
  "renders the standards table only in JavaScript",
);
case_(
  "a tools page that lost its markers",
  (d) =>
    edit(d, "screen/tools/index.html", (h) =>
      h.replace("<!-- tools:begin -->", ""),
    ),
  "has lost its tools markers",
);
case_(
  "a tools page that does not carry a price",
  (d) => edit(d, "screen/tools/index.html", (h) => h.replace("51.900", "0")),
  "does not carry the price for tape",
);
case_(
  "a tools page that does not carry the day a price was read",
  (d) =>
    edit(d, "screen/tools/index.html", (h) =>
      h.split("2026-12-28").join("2026-12-01"),
    ),
  "does not carry the read date for tape",
);
case_(
  "a form page with no form pages under screen",
  (d) =>
    edit(d, "assets/pages.js", (s) => s.replace('"form"', '"form-renamed"')),
  "has no form pages under screen",
);
case_(
  "a form page that is missing",
  (d) => rmSync(join(d, "screen", "form", "entrance", "index.html")),
  "missing page: screen/form/entrance/index.html",
);
case_(
  "a form page that lost its markers",
  (d) =>
    edit(d, "screen/form/entrance/index.html", (h) =>
      h.replace("<!-- form:begin -->", ""),
    ),
  "has lost its form markers",
);
case_(
  "a form page that would draw its rows in JavaScript",
  (d) =>
    edit(d, "screen/form/entrance/index.html", (h) =>
      h.replace("</main>", '<div id="form"></div></main>'),
    ),
  "renders its rows only in JavaScript",
);

case_(
  "no tools listed",
  (d) => toolFile(d, "window.AMBANG.tools = [];"),
  "no tools listed",
);
case_(
  "a tool with no purpose",
  (d) => toolFile(d, "window.AMBANG.tools[0].for = '';"),
  "tool without id, name or purpose",
);
case_(
  "a price that is neither a number nor null",
  (d) => toolFile(d, "window.AMBANG.tools[0].price.amount = 'lots';"),
  "a price is either a number with a source and a date, or null",
);
case_(
  "a marketplace price with no listing",
  (d) => toolFile(d, "window.AMBANG.tools[0].market.source = '';"),
  "a marketplace price needs the listing it came from",
);
case_(
  "a marketplace price with no day it was read",
  (d) => toolFile(d, "window.AMBANG.tools[0].market.read_on = '';"),
  "a marketplace price needs the day it was read",
);
case_(
  "a marketplace price with no marketplace",
  (d) => toolFile(d, "window.AMBANG.tools[0].market.marketplace = '';"),
  "a marketplace price needs the marketplace's name",
);
case_(
  "a marketplace price with no seller",
  (d) => toolFile(d, "window.AMBANG.tools[0].market.seller = '';"),
  "a marketplace price needs the seller's name",
);
case_(
  "a marketplace price with no listing title",
  (d) => toolFile(d, "window.AMBANG.tools[0].market.model = '';"),
  "a marketplace price needs the listing's own title",
);
case_(
  "a repair price with no day it was read",
  (d) =>
    toolFile(
      d,
      "window.AMBANG.tools[0].repair = {amount: 1000, source: 'https://x.test/a', read_on: ''};",
    ),
  "a repair price needs an amount, an https source and the day it was read",
);
case_(
  "a group with no title",
  (d) => spec(d, "window.AMBANG.spec.groups[0].title = '';"),
  "group without id or title",
);
case_(
  "two items with the same id",
  (d) =>
    spec(
      d,
      "window.AMBANG.spec.groups[0].items.push({...window.AMBANG.spec.groups[0].items[0]});",
    ),
  "duplicate id",
);
case_(
  "an item with no label",
  (d) => spec(d, "window.AMBANG.spec.groups[0].items[0].label = '';"),
  "no label",
);
case_(
  "an item with no instruction",
  (d) => spec(d, "window.AMBANG.spec.groups[0].items[0].ask = '';"),
  "no instruction on what to measure",
);
case_(
  "an item of an unknown kind",
  (d) => spec(d, "window.AMBANG.spec.groups[0].items[0].kind = 'somewhen';"),
  "unknown kind",
);
case_(
  "a measurement that is not a positive number",
  (d) =>
    spec(
      d,
      "Object.assign(window.AMBANG.spec.groups[0].items[0], {kind: 'min', value: 0});",
    ),
  "value must be a positive number",
);
case_(
  "a ratio written as a decimal",
  (d) =>
    spec(
      d,
      "Object.assign(window.AMBANG.spec.groups[0].items[0], {kind: 'ratio', value: 1});",
    ),
  "a ratio is written 1:N",
);
case_(
  "a measurement with no unit",
  (d) => spec(d, "window.AMBANG.spec.groups[0].items[0].unit = '';"),
  "no unit",
);
case_(
  "a measurement with no source",
  (d) => spec(d, "window.AMBANG.spec.groups[0].items[0].source = null;"),
  "no source",
);
case_(
  "a source with no clause",
  (d) => spec(d, "window.AMBANG.spec.groups[0].items[0].source.clause = '';"),
  "source has no clause",
);
case_(
  "a source that is not an https link",
  (d) =>
    spec(
      d,
      "window.AMBANG.spec.groups[0].items[0].source.url = 'http://example.org/x';",
    ),
  "source needs an https link",
);
case_(
  "no tools listed",
  (d) =>
    writeFileSync(
      join(d, "assets", "tools.js"),
      "window.AMBANG = window.AMBANG || {};\nwindow.AMBANG.tools = [];\n",
    ),
  "no tools listed",
);
case_(
  "a page that is not there",
  (d) => rmSync(join(d, "index.html")),
  "missing page: index.html",
);
case_(
  "a link to a file that is not there",
  (d) =>
    writeFileSync(
      join(d, "index.html"),
      readFileSync(join(d, "index.html"), "utf8").replace(
        "</body>",
        '<a href="gone.html">gone</a></body>',
      ),
    ),
  "links to gone.html, which is not there",
);
case_(
  "a link to an anchor that is not there",
  (d) =>
    writeFileSync(
      join(d, "index.html"),
      readFileSync(join(d, "index.html"), "utf8").replace(
        "</body>",
        '<a href="spec/index.html#nowhere">x</a></body>',
      ),
    ),
  "that page has no #nowhere",
);
case_(
  "an inline script that does not parse",
  (d) =>
    writeFileSync(
      join(d, "index.html"),
      readFileSync(join(d, "index.html"), "utf8").replace(
        "</body>",
        "<script>if (</script></body>",
      ),
    ),
  "has an inline script that does not parse",
);
case_(
  "a script tag inside a script tag",
  (d) =>
    writeFileSync(
      join(d, "index.html"),
      readFileSync(join(d, "index.html"), "utf8").replace(
        "</body>",
        "<script><script></script></script></body>",
      ),
    ),
  "has a script tag inside a script tag",
);

// The tool list: every price carries its listing, its day, its model and its seller,
// and a listing that is not https is not a listing.
const tools = (d, statement) => {
  const path = join(d, "assets", "tools.js");
  writeFileSync(path, `${readFileSync(path, "utf8")}\n${statement}\n`);
};
case_(
  "a tool with no name or purpose",
  (d) => toolFile(d, "window.AMBANG.tools[0].name = '';"),
  "tool without id, name or purpose",
);
case_(
  "a price with no https listing",
  (d) =>
    toolFile(
      d,
      "window.AMBANG.tools[0].price.source = 'http://acehardware.co.id/x';",
    ),
  "a price needs the listing it came from, as an https link",
);
case_(
  "a price with no day it was read",
  (d) => toolFile(d, "window.AMBANG.tools[0].price.read_on = '';"),
  "a price needs the day it was read",
);
case_(
  "a price with no model",
  (d) => toolFile(d, "window.AMBANG.tools[0].model = '';"),
  "a price needs the exact model or size",
);
case_(
  "a price with no seller",
  (d) => toolFile(d, "window.AMBANG.tools[0].seller = null;"),
  "a price needs its seller",
);
case_(
  "a marketplace price with no amount",
  (d) => toolFile(d, "window.AMBANG.tools[0].market.amount = 0;"),
  "a marketplace price needs an amount",
);

// The pages' own halves: an index that stops linking to a child, and the two
// markers the builders write into the HTML.
case_(
  "an index that does not link to one of its children",
  (d) =>
    writeFileSync(
      join(d, "spec", "index.html"),
      readFileSync(join(d, "spec", "index.html"), "utf8").replace(
        'href="stairs/"',
        'href="stairs-typo/"',
      ),
    ),
  "does not link to stairs/",
);
case_(
  "the spec index without its basis markers",
  (d) =>
    writeFileSync(
      join(d, "spec", "index.html"),
      readFileSync(join(d, "spec", "index.html"), "utf8").replace(
        "<!-- basis:begin -->",
        "",
      ),
    ),
  "has lost its basis markers",
);
case_(
  "the tools page without its tools markers",
  (d) =>
    writeFileSync(
      join(d, "screen", "tools", "index.html"),
      readFileSync(join(d, "screen", "tools", "index.html"), "utf8").replace(
        "<!-- tools:begin -->",
        "",
      ),
    ),
  "has lost its tools markers",
);

// The pages' openings and their figures, and the two things the spec index has
// to render into the HTML rather than in JavaScript.
case_(
  "a spec page with no way back to its index",
  (d) =>
    writeFileSync(
      join(d, "spec", "stairs", "index.html"),
      readFileSync(join(d, "spec", "stairs", "index.html"), "utf8").replace(
        '<a class="back" href="../">',
        "<a>",
      ),
    ),
  "has no way back to its index",
);
case_(
  "a spec page with no figure where the index gives it a step",
  (d) =>
    writeFileSync(
      join(d, "spec", "stairs", "index.html"),
      readFileSync(join(d, "spec", "stairs", "index.html"), "utf8").replace(
        /class="step"/g,
        'class="stepp"',
      ),
    ),
  "has no figure",
);
case_(
  "the standards table rendered only in JavaScript",
  (d) =>
    writeFileSync(
      join(d, "spec", "index.html"),
      readFileSync(join(d, "spec", "index.html"), "utf8").replace(
        'data-basis="ada"',
        'data-basis="none"',
      ),
    ),
  "renders the standards table only in JavaScript",
);
case_(
  "the form index without its tally",
  (d) =>
    writeFileSync(
      join(d, "screen", "form", "index.html"),
      readFileSync(join(d, "screen", "form", "index.html"), "utf8").replace(
        /id="summary"/g,
        'id="summary-gone"',
      ),
    ),
  "has lost the tally",
);

// Nothing may be lost in the move: every requirement on exactly one spec page,
// and no page carrying one the spec does not have.
case_(
  "a spec page carrying a requirement the spec does not have",
  (d) =>
    writeFileSync(
      join(d, "spec", "stairs", "index.html"),
      readFileSync(join(d, "spec", "stairs", "index.html"), "utf8").replace(
        'data-item="stair-riser"',
        'data-item="stair-riser" data-item="not-in-the-spec"',
      ),
    ),
  "which is not in the spec",
);
case_(
  "a requirement that is on two spec pages",
  (d) =>
    writeFileSync(
      join(d, "spec", "ramps", "index.html"),
      readFileSync(join(d, "spec", "ramps", "index.html"), "utf8").replace(
        'data-item="ramp-slope"',
        'data-item="ramp-slope" data-item="stair-riser"',
      ),
    ),
  "is on 2 spec pages",
);
case_(
  "a requirement that is on no spec page",
  (d) =>
    writeFileSync(
      join(d, "spec", "stairs", "index.html"),
      readFileSync(join(d, "spec", "stairs", "index.html"), "utf8").replace(
        /data-item="handrail-height"/g,
        'data-item="handrail-height-gone"',
      ),
    ),
  "is on no spec page",
);

// The tools page is content, so the price, the listing, the model and the day
// have to be in the HTML and not only in the script.
case_(
  "a tools page that does not carry a price",
  (d) => toolFile(d, "window.AMBANG.tools[0].price.amount = 999999;"),
  "does not carry the price for",
);
case_(
  "a tools page that does not carry the listing link",
  (d) =>
    toolFile(
      d,
      "window.AMBANG.tools[0].price.source = 'https://acehardware.co.id/other';",
    ),
  "does not carry the listing link for",
);
case_(
  "a tools page that does not carry the model",
  (d) =>
    toolFile(d, "window.AMBANG.tools[0].model = 'A different model entirely';"),
  "does not carry the model for",
);

// The spec's own shapes: a line that asks for two elements, a source with no
// standard named, and the tree's two ways of being incomplete.
case_(
  "a two-element line with nothing said about how it is written",
  (d) =>
    spec(
      d,
      "Object.assign(window.AMBANG.spec.groups[0].items[0], {relation: 'two-elements', shows: ''});",
    ),
  "asks for two elements, so it has to say how it is written",
);
case_(
  "a two-element line still printed as one number",
  (d) =>
    spec(
      d,
      "Object.assign(window.AMBANG.spec.groups[0].items[0], {relation: 'two-elements', shows: '650 mm'});",
    ),
  "still reads as one number",
);
case_(
  "a source with no standard named",
  (d) => spec(d, "window.AMBANG.spec.groups[0].items[0].source.std = '';"),
  "source has no standard",
);
case_(
  "a section with no index page",
  (d) => rmSync(join(d, "spec", "index.html")),
  "missing page: spec/index.html",
);
// The gate's own pass line. A run with no browser measures the tools and leaves the pages
// out of the measurement altogether, so "every range covered" would read as the whole site
// when it is only the tools. Both arms are driven here against a synthetic report, because
// the CI runner always has a browser and would only ever show the other one.
{
  const dir = tree();
  const report = join(dir, "coverage.json");
  const write = (pages_measured) =>
    writeFileSync(
      report,
      JSON.stringify({
        statements: 100,
        pages_measured,
        ranges: { covered: 3, total: 3 },
        files: [{ file: "/tools/a.mjs", covered: 3, total: 3, pct: 100 }],
      }),
    );
  const gate = () =>
    spawnSync(
      process.execPath,
      [join(ROOT, "tools", "coverage-gate.mjs"), "--report", report],
      {
        cwd: dir,
        encoding: "utf8",
      },
    );
  try {
    write(false);
    const noBrowser = gate();
    if (
      noBrowser.status === 0 &&
      noBrowser.stdout.includes("every range covered (3/3)") &&
      noBrowser.stdout.includes("the pages were not measured: no browser here")
    ) {
      ok("a pass with no browser says the pages were not measured");
    } else {
      bad(
        "a pass with no browser says the pages were not measured",
        `${noBrowser.status} ${noBrowser.stdout.trim()}`,
      );
    }
    write(true);
    const withBrowser = gate();
    if (
      withBrowser.status === 0 &&
      withBrowser.stdout.includes("every range covered (3/3)") &&
      !withBrowser.stdout.includes("not measured")
    ) {
      ok("a pass with a browser carries no note");
    } else {
      bad(
        "a pass with a browser carries no note",
        `${withBrowser.status} ${withBrowser.stdout.trim()}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The gate's other answers, on synthetic reports: a short file, a missing report, an exclusion
// printed, and an exclusion that has outlived its reason. Each is a report the gate reads, so each
// is driven here rather than waited for in CI.
{
  const dir = tree();
  const report = join(dir, "coverage.json");
  const gate = (...args) =>
    spawnSync(
      process.execPath,
      [join(ROOT, "tools", "coverage-gate.mjs"), ...args],
      {
        cwd: dir,
        encoding: "utf8",
      },
    );
  const write = (body) => writeFileSync(report, JSON.stringify(body));
  try {
    // two short files with different percentages, which also sorts them
    write({
      statements: 50,
      pages_measured: true,
      ranges: { covered: 3, total: 6 },
      files: [
        { file: "/tools/a.mjs", covered: 2, total: 3, pct: 66.6 },
        { file: "/tools/b.mjs", covered: 1, total: 3, pct: 33.3 },
      ],
    });
    const short = gate("--report", report);
    const named = short.stderr.trim().split("\n");
    if (
      short.status === 1 &&
      named[0].includes("b.mjs 1/3") &&
      named[1].includes("a.mjs 2/3") &&
      short.stderr.includes("every range has to be covered")
    ) {
      ok("a short file fails the gate, worst first, and says the rule");
    } else {
      bad(
        "a short file fails the gate, worst first, and says the rule",
        `${short.status} ${short.stderr.trim()}`,
      );
    }

    // an exclusion is printed on every run, pass or fail
    write({
      statements: 100,
      pages_measured: true,
      ranges: { covered: 3, total: 3 },
      files: [{ file: "/tools/a.mjs", covered: 3, total: 3, pct: 100 }],
      excluded: [
        {
          file: "/tools/a.mjs",
          start: 1,
          end: 2,
          line: 4,
          why: "the instrument cannot see it",
        },
      ],
    });
    const withExclusion = gate("--report", report);
    if (
      withExclusion.status === 0 &&
      withExclusion.stdout.includes(
        "excluded as unmeasurable /tools/a.mjs line 4",
      ) &&
      withExclusion.stdout.includes("1 range(s) excluded as unmeasurable")
    ) {
      ok("an exclusion is printed on the pass line and by name");
    } else {
      bad(
        "an exclusion is printed on the pass line and by name",
        `${withExclusion.status} ${withExclusion.stdout.trim()}`,
      );
    }

    // an exclusion whose range is credited now fails the gate
    write({
      statements: 100,
      pages_measured: true,
      ranges: { covered: 3, total: 3 },
      files: [{ file: "/tools/a.mjs", covered: 3, total: 3, pct: 100 }],
      stale_exclusions: [
        {
          file: "/tools/a.mjs",
          start: 1,
          end: 2,
          line: 4,
          why: "credited now",
        },
      ],
    });
    const stale = gate("--report", report);
    if (
      stale.status === 1 &&
      stale.stderr.includes("stale exclusion /tools/a.mjs line 4")
    ) {
      ok("an exclusion that outlived its reason fails the gate");
    } else {
      bad(
        "an exclusion that outlived its reason fails the gate",
        `${stale.status} ${stale.stderr.trim()}`,
      );
    }

    // no report at all, and the default path when nobody names one
    const missing = gate("--report", join(dir, "not-there.json"));
    if (missing.status === 2 && missing.stderr.includes("no measurement at")) {
      ok("a missing report is its own answer, not a coverage verdict");
    } else {
      bad(
        "a missing report is its own answer, not a coverage verdict",
        `${missing.status} ${missing.stderr.trim()}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The harness's own failure path, which nothing else can reach: a case whose
// expected message is wrong has to be reported as a failure, and the run has to
// exit non-zero because of it. A harness that cannot tell you it is broken is
// the one thing here that cannot be measured by running the site.
// The spec's own shape: no groups at all, and an item that never got an id. Both are
// things a half-written data file does, and the check has to say which one it found.
case_(
  "a spec with no groups at all",
  (d) => spec(d, "window.AMBANG.spec.groups = [];"),
  "spec has no groups",
);
case_(
  "an item with no id",
  (d) =>
    spec(
      d,
      'window.AMBANG.spec.groups[0].items.push({ label: "x", ask: "y", kind: "note" });',
    ),
  "item without id in",
);

// The tool list is what the screening reads its prices from: an empty one is a defect, not
// a page with nothing to say.
case_(
  "a tool list with nothing in it",
  (d) => {
    const file = join(d, "assets", "tools.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\nwindow.AMBANG.tools = [];\n`,
    );
  },
  "no tools listed",
);

// A section with no children in the page data: the index has nothing to list, and the
// check says so rather than passing an empty page.
case_(
  "a section with no children in the page data",
  (d) => {
    const file = join(d, "assets", "pages.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\nwindow.AMBANG_PAGES.spec.children = [];\n`,
    );
  },
  "has no children in assets/pages.js",
);

// A child whose line the index does not carry: the index and the page must say the same
// thing, so a line that changed in the data leaves both of them wrong and both are named.
case_(
  "a child whose line the index does not carry",
  (d) => {
    const file = join(d, "assets", "pages.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\nwindow.AMBANG_PAGES.spec.children[0].line = "a line the index does not carry";\n`,
    );
  },
  "does not say what doors holds",
);

// The page itself, not the index: the same disagreement read from the other side.
case_(
  "a child page that does not open with the line the index gives it",
  (d) => {
    const file = join(d, "assets", "pages.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\nwindow.AMBANG_PAGES.spec.children[0].line = "another line the page does not open with";\n`,
    );
  },
  "does not open with the line the index gives it",
);

// The site's own front page, gone.
case_(
  "a site with no front page",
  (d) => rmSync(join(d, "index.html")),
  "missing page: index.html",
);

// The README quotes the number of scored requirements, so a stale quote is a defect and a
// README that stopped quoting it is a different one.
case_(
  "a README that quotes a count the spec does not have",
  (d) => {
    const file = join(d, "README.md");
    writeFileSync(
      file,
      readFileSync(file, "utf8").replace(
        /(\d+) scored requirements/,
        "9999 scored requirements",
      ),
    );
  },
  "scored requirements, the spec has",
);
case_(
  "a README that stopped saying how many requirements are scored",
  (d) => {
    const file = join(d, "README.md");
    writeFileSync(
      file,
      readFileSync(file, "utf8").replace(
        /\d+ scored requirements/,
        "requirements scored",
      ),
    );
  },
  "no longer says how many requirements are scored",
);

// The standards table lives in the spec's index as HTML, not only in the page script: a
// reader with JavaScript off has to see it, so the markers and the rendered row both matter.
case_(
  "a spec index that lost its basis markers",
  (d) =>
    edit(d, "spec/index.html", (t) => t.replace("<!-- basis:begin -->", "")),
  "has lost its basis markers",
);
case_(
  "a spec index that renders the standards table only in JavaScript",
  (d) =>
    edit(d, "spec/index.html", (t) =>
      t.replace(/data-basis="ada"/, 'data-basis="none"'),
    ),
  "renders the standards table only in JavaScript",
);

// The same rule for the tool list on the screening page.
case_(
  "a screening tools page that lost its markers",
  (d) =>
    edit(d, "screen/tools/index.html", (t) =>
      t.replace("<!-- tools:begin -->", ""),
    ),
  "has lost its tools markers",
);

// The form's tally counts the whole list, and the form carries no requirement the spec
// does not have: both are read off the page as HTML.
case_(
  "a form page that lost the tally",
  (d) =>
    edit(d, "screen/form/index.html", (t) =>
      t.replace('id="summary"', 'id="total"'),
    ),
  "has lost the tally that counts the whole list",
);

// A link to a page that has no such anchor: the check reads every link in every page.
case_(
  "a page that links to an anchor the other page does not have",
  (d) =>
    edit(d, "spec/index.html", (t) =>
      t.replace("</body>", '<a href="doors/#nowhere">a dead anchor</a></body>'),
    ),
  "and that page has no #",
);

// The form is the spec split into pages, so the check reads both sides: every requirement
// has a row, no row is counted twice, and no row names something the spec does not have.
case_(
  "a form page that lost its markers",
  (d) =>
    edit(d, "screen/form/entrance/index.html", (t) =>
      t.replace("<!-- form:begin -->", ""),
    ),
  "has lost its form markers",
);
case_(
  "a form page that renders its rows only in JavaScript",
  (d) =>
    edit(d, "screen/form/entrance/index.html", (t) =>
      t.replace("</body>", '<div id="form"></div></body>'),
    ),
  "renders its rows only in JavaScript",
);
case_(
  "a form with no rows for a requirement",
  (d) =>
    edit(d, "screen/form/entrance/index.html", (t) =>
      t.replace(/data-item="[^"]+"/, 'data-requirement="gone"'),
    ),
  "the form has no row for",
);
case_(
  "a form carrying a row the spec does not have",
  (d) =>
    edit(d, "screen/form/entrance/index.html", (t) =>
      t.replace("</body>", '<p data-item="not-a-requirement"></p></body>'),
    ),
  "which is not in the spec",
);
case_(
  "a form with no pages under it",
  (d) => {
    const file = join(d, "assets", "pages.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\nwindow.AMBANG_PAGES.screen.children[2].children = [];\n`,
    );
  },
  "has no form pages under screen",
);

if (process.argv.includes("--self-test")) {
  const before = failures;
  case_(
    "a case whose expectation is wrong",
    () => {},
    "a message the check never prints",
  );
  if (failures === before + 1) {
    console.log("ok   a wrong expectation is reported as a failure");
    process.exit(0);
  }
  console.error("FAIL a wrong expectation was not reported");
  process.exit(1);
}

// The gaps list reads the report coverage.mjs writes, so its own two arms are a report it
// can list and the absence of one.
{
  const dir = mkdtempSync(join(tmpdir(), "ambang-gaps-"));
  try {
    const report = join(dir, "gaps.json");
    writeFileSync(
      report,
      JSON.stringify({
        files: [
          {
            file: "tools/a.mjs",
            covered: 1,
            total: 2,
            pct: 50,
            open: [{ start: 10, end: 20, line: 3 }],
          },
        ],
      }),
    );
    const listed = spawnSync(
      process.execPath,
      [join(ROOT, "tools", "coverage-gaps.mjs"), "--report", report],
      { encoding: "utf8" },
    );
    const text = `${listed.stdout}${listed.stderr}`;
    const name = "the gaps list names each short file and where its ranges are";
    if (
      listed.status === 0 &&
      text.includes("tools/a.mjs 1/2") &&
      text.includes("line 3") &&
      text.includes("1 range(s) in 1 file(s)")
    )
      ok(name);
    else bad(name, `${listed.status} ${text.trim().slice(0, 140)}`);

    const missing = spawnSync(
      process.execPath,
      [
        join(ROOT, "tools", "coverage-gaps.mjs"),
        "--report",
        join(dir, "none.json"),
      ],
      { encoding: "utf8" },
    );
    const absent = "the gaps list says when there is no measurement to read";
    if (missing.status === 2 && missing.stderr.includes("no measurement at"))
      ok(absent);
    else
      bad(absent, `${missing.status} ${missing.stderr.trim().slice(0, 140)}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The sentence a failing case prints is only ever written by a run that is already
// failing, so nothing on a green tree would notice it being wrong. Each entry breaks one
// thing in a copy, runs the copy's own harness, and asserts that the case which should
// notice says so by name. The inner run is told to skip this, or it would recurse.
const SELF_TEST = process.argv.includes("--self-test");
const BREAKS = [
  [
    "tools/coverage-gate.mjs",
    "process.exit(2);",
    "process.exit(0);",
    "a missing report is its own answer, not a coverage verdict",
  ],
  [
    "tools/coverage-gate.mjs",
    ': " (the pages were not measured: no browser here)";',
    ': "";',
    "a pass with no browser says the pages were not measured",
  ],
  [
    "tools/coverage-gate.mjs",
    "a.pct - b.pct",
    "b.pct - a.pct",
    "a short file fails the gate, worst first, and says the rule",
  ],
  [
    "tools/coverage-gate.mjs",
    "if (stale.length) process.exit(1);",
    "if (stale.length) process.exit(0);",
    "an exclusion that outlived its reason fails the gate",
  ],
];
for (const [file, from, to, wanted] of SELF_TEST ? BREAKS : []) {
  const name = `a case that fails says which case it was: ${wanted}`;
  const dir = tree();
  try {
    const path = join(dir, file);
    const before = readFileSync(path, "utf8");
    const after = before.replace(from, to);
    if (after === before) throw new Error(`${file} has no ${from} to break`);
    writeFileSync(path, after);
    const inner = spawnSync(
      process.execPath,
      [join(dir, "tools", "check-tests.mjs")],
      {
        cwd: dir,
        encoding: "utf8",
        env: { ...process.env },
      },
    );
    const out = `${inner.stdout}${inner.stderr}`;
    const sentence = `FAIL ${wanted}`;
    if (inner.status === 1 && out.includes(sentence)) ok(name);
    else
      bad(
        name,
        `${inner.status} ${out
          .split("\n")
          .filter((line) => line.startsWith("FAIL"))
          .slice(0, 2)
          .join(" | ")}`,
      );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(
  failures
    ? `check tests: ${failures} case(s) failed`
    : "check tests: every failure path says what it should",
);
process.exit(failures ? 1 : 0);

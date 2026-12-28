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
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COPY = ["assets", "tools", "index.html", "spec", "screen", "journey", "data", "README.md"];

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
    if (status === 0) return bad(name, `the check passed; it should have said ${JSON.stringify(says)}`);
    if (!out.includes(says)) return bad(name, `it said ${JSON.stringify(out.trim().split("\n").slice(0, 2).join(" | "))}`);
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

// The tree as it ships: the check passes, which is what makes the rest mean something.
{
  const dir = tree();
  try {
    const { status, out } = run(dir);
    if (status === 0 && out.includes("ok:")) ok("the tree this repository ships passes");
    else bad("the tree this repository ships passes", out.trim().split("\n").slice(0, 3).join(" | "));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

case_("a spec with no groups", (d) => spec(d, "window.AMBANG.spec.groups = [];"), "spec has no groups");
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
  (d) => spec(d, "window.AMBANG.spec.groups[0].items[0].source.url = 'http://example.org/x';"),
  "source needs an https link",
);
case_(
  "no tools listed",
  (d) => writeFileSync(join(d, "assets", "tools.js"), "window.AMBANG = window.AMBANG || {};\nwindow.AMBANG.tools = [];\n"),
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
      readFileSync(join(d, "index.html"), "utf8").replace("</body>", '<a href="gone.html">gone</a></body>'),
    ),
  "links to gone.html, which is not there",
);
case_(
  "a link to an anchor that is not there",
  (d) =>
    writeFileSync(
      join(d, "index.html"),
      readFileSync(join(d, "index.html"), "utf8").replace("</body>", '<a href="spec/index.html#nowhere">x</a></body>'),
    ),
  "that page has no #nowhere",
);
case_(
  "an inline script that does not parse",
  (d) =>
    writeFileSync(
      join(d, "index.html"),
      readFileSync(join(d, "index.html"), "utf8").replace("</body>", "<script>if (</script></body>"),
    ),
  "has an inline script that does not parse",
);
case_(
  "a script tag inside a script tag",
  (d) =>
    writeFileSync(
      join(d, "index.html"),
      readFileSync(join(d, "index.html"), "utf8").replace("</body>", "<script><script></script></script></body>"),
    ),
  "has a script tag inside a script tag",
);

console.log(
  failures ? `check tests: ${failures} case(s) failed` : "check tests: every failure path says what it should",
);
process.exit(failures ? 1 : 0);

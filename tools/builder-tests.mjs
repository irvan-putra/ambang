#!/usr/bin/env node
// The builders' two arms, driven one at a time.
//
// A builder fills a marker pair in a page from the data. In CI it runs with
// --check, which fails when the page has drifted; the other arm, the write,
// only runs when someone regenerates. Neither arm is reached by running the
// build once on a good tree, so each case here copies the repository, makes one
// page stale, and runs the real builder against the copy with --root.
//
//   node tools/builder-tests.mjs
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

function tree() {
  const dir = mkdtempSync(join(tmpdir(), "ambang-builder-"));
  for (const path of COPY)
    cpSync(join(ROOT, path), join(dir, path), { recursive: true });
  return dir;
}

function run(dir, builder, ...args) {
  const result = spawnSync(
    process.execPath,
    [join(ROOT, "tools", builder), "--root", dir, ...args],
    {
      cwd: dir,
      encoding: "utf8",
    },
  );
  return { status: result.status, out: `${result.stdout}${result.stderr}` };
}

/** One case: make a page stale with `break_`, then run the builder's check. */
function case_(name, builder, break_, says) {
  const dir = tree();
  try {
    break_(dir);
    const { status, out } = run(dir, builder, "--check");
    if (status === 0)
      return bad(
        name,
        `the check passed; it should have said ${JSON.stringify(says)}`,
      );
    if (!out.includes(says)) {
      return bad(
        name,
        `it said ${JSON.stringify(out.trim().split("\n").slice(0, 2).join(" | "))}`,
      );
    }
    ok(name);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** A page made stale by one character, which is all a drift needs to be. */
const drift = (path) => (dir) => {
  const file = join(dir, path);
  writeFileSync(
    file,
    readFileSync(file, "utf8").replace("</body>", "<!-- drifted --></body>"),
  );
};

// Each builder on a tree as it ships: the check passes. This is the arm CI runs
// on every commit, and it is the one that says a builder still agrees with the
// pages it wrote.
for (const builder of [
  "build-spec.mjs",
  "build-steps.mjs",
  "build-figures.mjs",
  "build-screen.mjs",
  "build-twin.mjs",
  "build-basis.mjs",
  "build-index.mjs",
]) {
  const dir = tree();
  try {
    const { status, out } = run(dir, builder, "--check");
    if (status === 0) ok(`${builder} passes on the tree as it ships`);
    else
      bad(
        `${builder} passes on the tree as it ships`,
        out.trim().split("\n").slice(0, 2).join(" | "),
      );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** One label edited in the data: a page built from it is stale from then on. */
const editLabel = (dir) => {
  const path = join(dir, "assets", "spec.js");
  writeFileSync(
    path,
    `${readFileSync(path, "utf8")}\nwindow.AMBANG.spec.groups[0].items[0].label += " (edited)";\n`,
  );
};

case_(
  "a spec page that drifted from its data",
  "build-spec.mjs",
  editLabel,
  "is stale",
);
case_(
  "a screening page that drifted from its data",
  "build-screen.mjs",
  editLabel,
  "is stale",
);
case_(
  "the twin page that drifted from its data",
  "build-twin.mjs",
  editLabel,
  "is stale",
);

// The write arm: a stale page is rewritten, and the check that follows passes.
{
  const dir = tree();
  try {
    editLabel(dir);
    const wrote = run(dir, "build-spec.mjs");
    const after = run(dir, "build-spec.mjs", "--check");
    if (wrote.status === 0 && after.status === 0)
      ok("a stale spec page is rewritten and the check passes");
    else
      bad(
        "a stale spec page is rewritten and the check passes",
        `${wrote.status}/${after.status}: ${wrote.out.trim().slice(0, 120)}`,
      );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// A page the builder cannot write at all: the markers are what a builder splices
// between, and a page without them has to say so rather than be silently skipped.
case_(
  "a page with no markers to write between",
  "build-spec.mjs",
  (d) => {
    const file = join(d, "spec", "stairs", "index.html");
    writeFileSync(
      file,
      readFileSync(file, "utf8")
        .replace(/<!--\s*[a-z-]+:begin\s*-->/g, "")
        .replace(/<!--\s*[a-z-]+:end\s*-->/g, ""),
    );
  },
  "has no",
);
// A page that takes something the spec does not have: the tree and the spec have
// to agree about what a page is made of.
case_(
  "a page that takes a requirement the spec does not have",
  "build-spec.mjs",
  (d) => {
    const file = join(d, "assets", "pages.js");
    writeFileSync(
      file,
      readFileSync(file, "utf8").replace(
        'take: ["stairs"',
        'take: ["not-a-group", "stairs"',
      ),
    );
  },
  "which is not a group or a requirement",
);

// The screening builder's two refusals: no form pages in the tree at all, and an
// area that names a spec page the tree does not have.
case_(
  "a screening builder with no form pages in the tree",
  "build-screen.mjs",
  (d) => {
    const file = join(d, "assets", "pages.js");
    // The form page and its children are the whole list; without them there is
    // nothing to build and the builder has to say so rather than write nothing.
    writeFileSync(
      file,
      readFileSync(file, "utf8").replace('id: "form",', 'id: "form-gone",'),
    );
  },
  "has no form pages under screen",
);
// A tree whose page data defines no pages at all: the index builder has nothing to
// walk and has to say so rather than write nothing and call it a pass.
case_(
  "an index builder with no page data",
  "build-index.mjs",
  (d) => {
    const file = join(d, "assets", "pages.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\ndelete window.AMBANG_PAGES;\n`,
    );
  },
  "did not define AMBANG_PAGES",
);

// The other two guards of the same shape: a tree whose data file defines nothing, so the
// builder refuses rather than writing an empty page and calling it a pass. Each of these also
// writes a range covering the module's remainder, which is named in coverage-unmeasurable.json
// because it exists only while the module aborts.
case_(
  "a figures builder with no plan data",
  "build-figures.mjs",
  (d) => {
    const file = join(d, "assets", "plan.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\ndelete window.AMBANG_PLAN;\n`,
    );
  },
  "did not define AMBANG_PLAN",
);

case_(
  "a twin builder with no twin data",
  "build-twin.mjs",
  (d) => {
    const file = join(d, "assets", "twin.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\ndelete window.AMBANG_TWIN;\n`,
    );
  },
  "did not define AMBANG_TWIN",
);

// A page that holds pages of its own and names no way up: its children's back link is
// its own title. The write arm is what puts it on the page, so this case reads the page
// back rather than trusting that the branch was taken.
{
  const dir = tree();
  try {
    const file = join(dir, "assets", "pages.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\ndelete window.AMBANG_PAGES.screen.children[2].back;\n`,
    );
    const wrote = run(dir, "build-index.mjs");
    const page = readFileSync(
      join(dir, "screen", "form", "entrance", "index.html"),
      "utf8",
    );
    const back = (page.match(/class="back"[^>]*>([^<]*)</) || [])[1] || "";
    if (wrote.status === 0 && back.includes("The form")) {
      ok("a page with no back of its own sends you up to its parent's title");
    } else {
      bad(
        "a page with no back of its own sends you up to its parent's title",
        `${wrote.status}: ${JSON.stringify(back)} ${wrote.out.trim().slice(0, 120)}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// A spec page that names a drawing the steps file does not have: the two files have to
// agree about what a page is made of, and the builder refuses rather than skipping it.
case_(
  "a spec page that names a drawing the steps file does not have",
  "build-spec.mjs",
  (d) => {
    const file = join(d, "assets", "pages.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\nwindow.AMBANG_PAGES.spec.children[0].steps = ["not-a-drawing"];\n`,
    );
  },
  "which is not in assets/steps.js",
);

// A tree whose page data defines no pages at all: the index builder has nothing to walk
// and has to say so rather than write nothing and call it a pass.
case_(
  "an index builder with no page data",
  "build-index.mjs",
  (d) => {
    const file = join(d, "assets", "pages.js");
    writeFileSync(
      file,
      `${readFileSync(file, "utf8")}\ndelete window.AMBANG_PAGES;\n`,
    );
  },
  "did not define AMBANG_PAGES",
);

// The harness's own failure path: a case whose expected message is wrong has to
// be reported, and the run has to exit non-zero because of it.
if (process.argv.includes("--self-test")) {
  const before = failures;
  case_(
    "a case whose expectation is wrong",
    "build-spec.mjs",
    () => {},
    "a message the builder never prints",
  );
  if (failures === before + 1) {
    console.log("ok   a wrong expectation is reported as a failure");
    process.exit(0);
  }
  console.error("FAIL a wrong expectation was not reported");
  process.exit(1);
}

// A builder reading data a page does not carry: the standards table and the tool list
// both fall back to an empty list rather than throwing. The shipped tree always has the
// data, so the only way to reach those arms is to take the key away from a copy.
for (const [builder, file, line, empty] of [
  [
    "build-basis.mjs",
    "assets/spec.js",
    "delete window.AMBANG.spec.basis;",
    'data-basis="',
  ],
  [
    "build-screen.mjs",
    "assets/tools.js",
    "delete window.AMBANG.tools;",
    'data-tool="',
  ],
]) {
  const dir = tree();
  try {
    const path = join(dir, file);
    writeFileSync(path, `${readFileSync(path, "utf8")}\n${line}\n`);
    const wrote = run(dir, builder);
    const page = readFileSync(
      join(
        dir,
        builder === "build-basis.mjs" ? "spec" : "screen",
        "index.html",
      ),
      "utf8",
    );
    const name = `${builder} writes an empty list when the data has none`;
    if (wrote.status === 0 && !page.includes(empty)) ok(name);
    else
      bad(
        name,
        `${wrote.status}: ${JSON.stringify(page.includes(empty))} ${wrote.out.trim().slice(0, 120)}`,
      );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(
  failures
    ? `builder tests: ${failures} case(s) failed`
    : "builder tests: both arms behave",
);
process.exit(failures ? 1 : 0);

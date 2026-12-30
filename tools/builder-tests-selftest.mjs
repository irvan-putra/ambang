#!/usr/bin/env node
// The builder harness's own failure sentences, driven from outside it.
//
// tools/builder-tests.mjs can only print the sentence a failing case produces when it is
// already failing, so on a green tree nothing checks that sentence. Each entry here breaks
// one thing in a copy, runs the copy's builder tests and asserts the exact FAIL line the
// case that should notice prints.
//
// It lives beside the harness rather than inside it for the same reason
// tools/check-tests-selftest.mjs does: a case that adds arms to the harness it tests is a
// loop that cannot converge.
//
//   node tools/builder-tests-selftest.mjs
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  const dir = mkdtempSync(join(tmpdir(), "ambang-builder-selftest-"));
  for (const path of COPY)
    cpSync(join(ROOT, path), join(dir, path), { recursive: true });
  return dir;
}

const append = (dir, file, text) => {
  const path = join(dir, file);
  writeFileSync(path, `${readFileSync(path, "utf8")}\n${text}\n`);
};

// Each entry: what to break, and the case name whose FAIL line the break must produce.
const BREAKS = [
  [
    "the tree a builder is checked against, so its check has something to report",
    (dir) =>
      append(
        dir,
        "assets/spec.js",
        'window.AMBANG.spec.groups[0].items[0].label += " (edited)";',
      ),
    "build-spec.mjs passes on the tree as it ships",
  ],
  [
    "the write a stale page needs, so rewriting it leaves the page stale",
    (dir) => {
      const path = join(dir, "tools", "lib.mjs");
      const before = readFileSync(path, "utf8");
      const after = before.replace(
        "  writeFileSync(file, after);",
        "  void after;",
      );
      if (after === before) throw new Error("lib.mjs has no write to break");
      writeFileSync(path, after);
    },
    "a stale spec page is rewritten and the check passes",
  ],
  [
    "the fallback that puts a parent's title on a page with no back of its own",
    (dir) => {
      const path = join(dir, "tools", "build-index.mjs");
      const before = readFileSync(path, "utf8");
      const after = before.replace("esc(c.back || back)", "esc(c.back)");
      if (after === before) throw new Error("build-index.mjs has no fallback to break");
      writeFileSync(path, after);
    },
    "a page with no back of its own sends you up to its parent's title",
  ],
];

for (const [what, breakIt, wanted] of BREAKS) {
  const name = `a case that fails says which case it was: ${wanted}`;
  const dir = tree();
  try {
    breakIt(dir);
    const inner = spawnSync(
      process.execPath,
      [join(dir, "tools", "builder-tests.mjs")],
      { cwd: dir, encoding: "utf8", env: { ...process.env } },
    );
    const out = `${inner.stdout}${inner.stderr}`;
    if (inner.status === 1 && out.includes(`FAIL ${wanted}`)) ok(name);
    else
      bad(
        name,
        `${inner.status} ${out
          .split("\n")
          .filter((line) => line.startsWith("FAIL"))
          .slice(0, 2)
          .join(" | ")}`,
      );
  } catch (error) {
    bad(name, `could not break ${what}: ${error.message}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(
  failures
    ? `builder tests self-test: ${failures} case(s) failed`
    : "builder tests self-test: every failure sentence says what it should",
);
process.exit(failures ? 1 : 0);

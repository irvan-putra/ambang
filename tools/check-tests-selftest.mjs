#!/usr/bin/env node
// The harness's own failure sentences, driven from outside it.
//
// tools/check-tests.mjs can only print the sentence a failing case produces when it is
// already failing, so on a green tree nothing checks that sentence. Each entry here breaks
// one thing in a copy, runs the copy's harness and asserts the exact FAIL line the case
// that should notice prints.
//
// It lives beside the harness rather than inside it so the meta-cases do not inflate the
// denominator of the file they measure: a case that adds arms to the harness it tests is a
// loop that cannot converge (main, 2026-12-29 19:04).
//
//   node tools/check-tests-selftest.mjs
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
  const dir = mkdtempSync(join(tmpdir(), "ambang-selftest-"));
  for (const path of COPY)
    cpSync(join(ROOT, path), join(dir, path), { recursive: true });
  return dir;
}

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
  [
    "tools/coverage-gate.mjs",
    'const pagesNote = summary.pages_measured\n  ? ""',
    'const pagesNote = summary.pages_measured\n  ? " (the pages were not measured: no browser here)"',
    "a pass with a browser carries no note",
  ],
  [
    "tools/coverage-gate.mjs",
    "? `, ${excluded.length} range(s) excluded as unmeasurable`",
    '? ""',
    "an exclusion is printed on the pass line and by name",
  ],
  [
    "assets/spec.js",
    `source: { std: "Permen PUPR 14/2017", clause: "Lampiran I, B.3", url: "https://spi.unej.ac.id/wp-content/uploads/2021/10/Lamp1-PermenPUPR14-2017.pdf" },`,
    `source: { std: "Permen PUPR 14/2017", clause: "Lampiran I, B.3", url: "https://spi.unej.ac.id/wp-content/uploads/2021/10/Lamp1-PermenPUPR14-2017.pdf" },
window.AMBANG.spec.groups[0].items[0].source = null;`,
    "the tree this repository ships passes",
  ],
  [
    "tools/coverage-gate.mjs",
    `    "coverage gate: the report has no ranges in it; nothing was measured, so nothing can pass",
  );
  process.exit(1);`,
    `    "coverage gate: the report has no ranges in it; nothing was measured, so nothing can pass",
  );
  process.exit(0);`,
    "a report that measured nothing fails instead of reading as 100%",
  ],
];
for (const [file, from, to, wanted] of BREAKS) {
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
    ? `check tests self-test: ${failures} case(s) failed`
    : "check tests self-test: every failure sentence says what it should",
);
process.exit(failures ? 1 : 0);

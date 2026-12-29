#!/usr/bin/env node
// What the tools and the pages actually run.
//
//   node tools/coverage.mjs          measure, print the table, write coverage/coverage.json
//
// Two halves, because this repository has two kinds of code. The tools are node
// programs, so V8 measures them directly: NODE_V8_COVERAGE is set for every
// command below and the JSON it writes is the coverage. The pages are scripts in
// a browser, so they need a browser: tools/page-coverage.mjs drives them through
// Chrome's own DevTools protocol, the same collector daya and denting use, with
// no dependency beyond the browser.
//
// Every range counts, covered or not: a branch that never ran is the thing this
// measures, and a report that counted only lines would miss it.
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "coverage");

/** The commands whose own execution is measured, in the order the checks run them. */
const COMMANDS = [
  ["tools/check.mjs"],
  // The check's failure paths: each case runs the real script against a tree with
  // one thing broken, which is the only way those messages are ever reached.
  ["tools/check-tests.mjs"],
  // The builders' two arms, each case running a real builder against a copy with
  // one page made stale.
  ["tools/builder-tests.mjs"],
  // And each harness's own failure path, which only its --self-test reaches.
  ["tools/test.mjs", "--self-test"],
  ["tools/check-tests.mjs", "--self-test"],
  // The sentences a failing case prints, driven by breaking the gate in a copy. Its own
  // file, so the meta-cases do not inflate the denominator of the harness they measure.
  ["tools/check-tests-selftest.mjs"],
  // The twin library loaded where there is no window: the arm of its guard that a page
  // never reaches, and the one a reader with JavaScript off depends on not throwing.
  ["assets/twin.js"],
  ["tools/builder-tests.mjs", "--self-test"],
  ["tools/test.mjs"],
  // The list of ranges that never ran, read from the report this measurement writes: it
  // runs here so the path it takes when nobody names a report is measured too.
  ["tools/coverage-gaps.mjs", "--allow-missing"],
  ["tools/build-index.mjs", "--check"],
  ["tools/build-spec.mjs", "--check"],
  ["tools/build-steps.mjs", "--check"],
  ["tools/build-figures.mjs", "--check"],
  ["tools/build-screen.mjs", "--check"],
  ["tools/build-twin.mjs", "--check"],
  ["tools/build-basis.mjs", "--check"],
];

/** A script this repository owns, as a path from the root, or null. */
function owned(url) {
  if (!url.startsWith("file://")) return null;
  let path;
  try {
    path = fileURLToPath(url);
  } catch {
    return null;
  }
  const rel = relative(ROOT, path).split("\\").join("/");
  if (rel.startsWith("..") || rel.startsWith("coverage/")) return null;
  if (!/\.(mjs|cjs|js)$/.test(rel)) return null;
  return rel;
}

function add(tally, file, script) {
  const entry = tally.get(file) || { runs: [], keys: new Map() };
  const fns = [];
  for (const fn of script.functions || []) {
    const ranges = fn.ranges || [];
    if (!ranges.length) continue;
    fns.push({ range: ranges[0], blocks: ranges.slice(1) });
    for (const range of ranges)
      entry.keys.set(
        `${range.startOffset}-${range.endOffset}`,
        range.startOffset,
      );
  }
  entry.runs.push(fns);
  tally.set(file, entry);
}

/**
 * What one run says about one key. A function the run never entered says nothing: V8 writes no
 * block ranges for it, so absence there is not evidence that a block ran. Inside a function the
 * run did enter, a skipped block is written at 0 and a block that ran is left out, so absence
 * means it ran and carries the count of the function's own range.
 */
function credit(run, key, offset) {
  for (const fn of run) {
    const r = fn.range;
    if (!(r.startOffset <= offset && offset < r.endOffset)) continue;
    if (r.count === 0) return null;
    for (const b of fn.blocks)
      if (`${b.startOffset}-${b.endOffset}` === key) return b.count;
    return r.count;
  }
  return null;
}

function counts(entry) {
  const out = new Map();
  for (const [key, offset] of entry.keys) {
    let best = -1;
    for (const run of entry.runs) {
      const c = credit(run, key, offset);
      if (c !== null && c > best) best = c;
    }
    out.set(key, best);
  }
  return out;
}

/** Read every V8 report in a directory into one tally. */
function readReports(tally, dir) {
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".json")) continue;
    let report;
    try {
      report = JSON.parse(readFileSync(join(dir, name), "utf8"));
    } catch {
      continue;
    }
    for (const script of report.result || report) {
      const file = owned(script.url || "");
      if (file) add(tally, file, script);
    }
  }
}

/** Run the commands with V8 coverage on, and return the directory it wrote into. */
function runTools() {
  const dir = mkdtempSync(join(tmpdir(), "ambang-coverage-"));
  for (const [command, ...args] of COMMANDS) {
    const run = spawnSync(process.execPath, [join(ROOT, command), ...args], {
      cwd: ROOT,
      env: { ...process.env, NODE_V8_COVERAGE: dir },
      encoding: "utf8",
    });
    if (run.status !== 0) {
      throw new Error(
        `${command} exited ${run.status}: ${(run.stderr || run.stdout || "").trim().split("\n").slice(0, 3).join(" | ")}`,
      );
    }
  }
  return dir;
}

/** The pages the page pass drives, as paths from the root. */
export const PAGES = [
  "index.html",
  "spec/index.html",
  "spec/stairs/index.html",
  "spec/twin/index.html",
  "screen/index.html",
  "screen/form/stairs/index.html",
];

/** The coverage a percentage, one decimal, or 100 exactly when every range ran. */
function pct(entry) {
  if (!entry || !entry.total) return 100;
  const value = (entry.covered / entry.total) * 100;
  return value === 100 ? 100 : Math.floor(value * 10) / 10;
}

/**
 * Ranges V8 cannot credit, from tools/coverage-unmeasurable.json: a top-level throw ends
 * the process before the module finishes loading, so the range covering it is recorded as
 * count 0 even though the line ran. Each entry carries its why and the report that proves
 * it, the gate prints every one on every run, and an entry whose range starts being
 * credited is reported as stale, so an exclusion cannot outlive its reason.
 */
/** Files that are not this repository's code, with where each came from. */
function vendored() {
  const file = join(ROOT, "tools", "coverage-unmeasurable.json");
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, "utf8")).vendored || [];
}

function exclusions() {
  const file = join(ROOT, "tools", "coverage-unmeasurable.json");
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, "utf8")).ranges || [];
}

async function main() {
  const tally = new Map();
  const toolsDir = runTools();
  readReports(tally, toolsDir);
  rmSync(toolsDir, { recursive: true, force: true });

  // The pages, when a browser is here to drive them. A machine without Chrome
  // measures the tools and says so, rather than reporting the pages at 0.
  let pagesMeasured = false;
  if (existsSync(join(ROOT, "tools", "page-coverage.mjs"))) {
    const page = await import(
      pathToFileURL(join(ROOT, "tools", "page-coverage.mjs")).href
    );
    const pages = await page.measure({ pages: PAGES, root: ROOT });
    if (pages) {
      pagesMeasured = true;
      for (const [file, entry] of Object.entries(pages)) {
        const into = tally.get(file) || { runs: [], keys: new Map() };
        for (const run of entry.runs || []) {
          for (const fn of run) {
            into.keys.set(
              `${fn.range.startOffset}-${fn.range.endOffset}`,
              fn.range.startOffset,
            );
            for (const b of fn.blocks)
              into.keys.set(`${b.startOffset}-${b.endOffset}`, b.startOffset);
          }
          into.runs.push(run);
        }
        tally.set(file, into);
      }
    }
  }

  // Applied before the count, so the figure the gate reads already has them credited, and
  // reported either way: credited ones as exclusions, ones that ran as stale entries.
  const excluded = [];
  const stale = [];
  for (const entry of exclusions()) {
    const key = `${entry.start}-${entry.end}`;
    const into = tally.get(entry.file) || { runs: [], keys: new Map() };
    const count = counts(into).get(key);
    if (count === undefined) {
      stale.push({
        ...entry,
        why: `no range ${key} in the measurement: the exclusion names a range this file no longer has`,
      });
      continue;
    }
    if (count > 0) {
      stale.push({
        ...entry,
        why: "the range is credited now, so this exclusion has outlived its reason",
      });
      continue;
    }
    into.excluded = (into.excluded || new Set()).add(key);
    tally.set(entry.file, into);
    excluded.push(entry);
  }

  const files = [...tally.keys()].sort();
  const counted = files.map((file) => {
    const entry = tally.get(file);
    const map = counts(entry);
    const ex = entry.excluded || new Set();
    let covered = 0;
    const open = [];
    for (const [key, count] of map) {
      if (count > 0 || ex.has(key)) covered += 1;
      else open.push(key);
    }
    return { file, covered, total: map.size, open };
  });
  // Every range that never ran, with the line it starts on, written into the report so a
  // diagnostic can list them without a second copy of the rule above: the ranges a file is
  // short by are decided here and nowhere else.
  // A vendored framework is measured and named, but not judged: its ranges are not ours to
  // cover, so they leave the denominator rather than being excluded one by one inside it.
  const ours = new Set(counted.map((row) => row.file));
  const vendoredFiles = vendored().filter((entry) => ours.has(entry.file));
  const judged = counted.filter(
    (row) => !vendoredFiles.some((entry) => entry.file === row.file),
  );
  const rows = judged.map((row) => ({ ...row, pct: pct(row) }));
  for (const row of rows) {
    if (!row.open.length) continue;
    const text = readFileSync(join(ROOT, row.file), "utf8");
    row.open = row.open.map((key) => {
      const [start, end] = key.split("-").map(Number);
      return { start, end, line: text.slice(0, start).split("\n").length };
    });
  }
  const covered = rows.reduce((n, r) => n + r.covered, 0);
  const total = rows.reduce((n, r) => n + r.total, 0);
  const summary = {
    statements: pct({ covered, total }),
    branches: pct({ covered, total }),
    functions: pct({ covered, total }),
    lines: pct({ covered, total }),
    pages_measured: pagesMeasured,
    ranges: { covered, total },
    files: rows,
    vendored: vendoredFiles.map((entry) => ({
      ...entry,
      ranges: counted.find((row) => row.file === entry.file).total,
    })),
    excluded,
    stale_exclusions: stale,
  };

  mkdirSync(OUT, { recursive: true });
  writeFileSync(
    join(OUT, "coverage.json"),
    JSON.stringify(summary, null, 1) + "\n",
  );
  // The shape ci/coverage_point.py reads, so the point is recorded from this
  // same measurement rather than from a second, differently-counted one.
  // The four names istanbul reports under, each carrying the same ranges: what
  // this measures is whether a range of code ran, which is all four of them at
  // once here. The counts are what ci/coverage_point.py reads.
  const measure = (name) => ({ pct: summary[name], covered, total });
  writeFileSync(
    join(OUT, "coverage-summary.json"),
    JSON.stringify(
      {
        total: {
          statements: measure("statements"),
          branches: measure("branches"),
          functions: measure("functions"),
          lines: measure("lines"),
        },
      },
      null,
      1,
    ) + "\n",
  );

  const width = Math.max(...rows.map((r) => r.file.length), 4);
  for (const r of rows) {
    console.log(
      `${r.file.padEnd(width)}  ${String(r.covered).padStart(5)}/${String(r.total).padEnd(5)} ${String(r.pct).padStart(5)}%`,
    );
  }
  console.log(
    `coverage: ${covered}/${total} ranges, ${summary.statements}% (pages ${pagesMeasured ? "measured" : "not measured: no browser here"})`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  await main();
}

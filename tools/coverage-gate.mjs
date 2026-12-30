#!/usr/bin/env node
// The gate over the measurement: every range has to be covered.
//
//   node tools/coverage-gate.mjs [--report coverage/coverage.json]
//
// 100 is the whole rule, with nothing excluded. A range no page or no tool
// reaches is either a branch that should have a case, code that should be
// deleted, or something the measurement cannot see - and the third kind is
// worth writing down rather than leaving the number short. So there is no
// threshold here to lower: the gate fails below 100 and names what is short.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const report = process.argv.includes("--report")
  ? process.argv[process.argv.indexOf("--report") + 1]
  : join(ROOT, "coverage", "coverage.json");

let summary;
try {
  summary = JSON.parse(readFileSync(report, "utf8"));
} catch (err) {
  console.error(`coverage gate: no measurement at ${report}: ${err.message}`);
  process.exit(2);
}

// Said on the pass line too: a run with no browser measures the tools and leaves the
// pages out of the measurement altogether, so "every range covered" would read as the
// whole site when it is only the tools. The failure line already carried this note; a
// gate that can pass with a whole half unmeasured and say nothing is a green that lies
// (main, 2026-12-29 15:54).
const pagesNote = summary.pages_measured
  ? ""
  : " (the pages were not measured: no browser here)";

// The ranges V8 cannot credit, printed on every run so they are never invisible: an
// exclusion that only lives in a file nobody reads is a silent threshold by another name.
// An entry whose range is credited now, or whose range is gone, fails the gate: an
// exclusion must not outlive its reason.
const excluded = summary.excluded || [];
const stale = summary.stale_exclusions || [];
for (const entry of excluded) {
  console.log(
    `coverage gate: excluded as unmeasurable ${entry.file} line ${entry.line} (${entry.start}-${entry.end}): ${entry.why}`,
  );
}
for (const entry of stale) {
  console.error(
    `coverage gate: stale exclusion ${entry.file} line ${entry.line}: ${entry.why}`,
  );
}

// A vendored file is out of scope rather than short: it is measured, and it is not ours to
// judge. Printed on every run for the same reason the exclusions are.
for (const entry of summary.vendored || []) {
  console.log(
    `coverage gate: vendored, not judged ${entry.file} (${entry.ranges} ranges), from ${entry.from}`,
  );
}

const short = (summary.files || []).filter((file) => file.pct < 100);
// A report with no ranges measured nothing, and a gate that reads that as 100% is a gate that
// passes on an empty run. It fails instead, and says which it was.
if (!summary.ranges.total) {
  console.error(
    "coverage gate: the report has no ranges in it; nothing was measured, so nothing can pass",
  );
  process.exit(1);
}

// the percentage is computed here from the counts, so a report cannot carry a percentage
// that disagrees with its own totals
const pct = Math.floor((10000 * summary.ranges.covered) / summary.ranges.total) / 100;

if (!short.length && pct === 100 && !stale.length) {
  console.log(
    `coverage gate: every range covered (${summary.ranges.covered}/${summary.ranges.total})${pagesNote}` +
      (excluded.length
        ? `, ${excluded.length} range(s) excluded as unmeasurable`
        : ""),
  );
  process.exit(0);
}
if (stale.length) process.exit(1);

for (const file of short.sort((a, b) => a.pct - b.pct)) {
  const open = file.total - file.covered;
  console.error(
    `coverage gate: ${file.file} ${file.covered}/${file.total}, ${open} range(s) never ran`,
  );
}
console.error(
  `coverage gate: ${pct}% of ${summary.ranges.total} ranges; every range has to be covered` +
    pagesNote,
);
process.exit(1);

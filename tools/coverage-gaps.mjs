#!/usr/bin/env node
// Every range the measurement found that never ran, with its line.
//
//   node tools/coverage-gaps.mjs [--report coverage/coverage.json]
//
// The gate says which files are short; this says where. The ranges come from the report
// coverage.mjs writes, so the rule that decides a range never ran lives in one place and
// this file cannot drift from it - a diagnostic carrying its own copy of the rule would
// send people at ranges that are already credited.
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
  console.error(`coverage gaps: no measurement at ${report}: ${err.message}`);
  process.exit(2);
}

const short = (summary.files || []).filter((file) => file.pct < 100);
for (const file of short.sort((a, b) => a.pct - b.pct)) {
  console.log(`${file.file} ${file.covered}/${file.total}`);
  for (const range of file.open || [])
    console.log(`  line ${range.line}  ${range.start}-${range.end}`);
}
const open = short.reduce((n, f) => n + (f.open || []).length, 0);
console.log(`coverage gaps: ${open} range(s) in ${short.length} file(s)`);

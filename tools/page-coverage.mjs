// The page scripts, measured in a real browser.
//
// The pages here are static files, so their scripts run in Chrome and nowhere
// else: opening each page through file:// and taking V8's own coverage is the
// only way to see which of a page's ranges ran. The collector is
// tools/v8-coverage.cjs, the one daya and denting use, which speaks Chrome's
// DevTools protocol directly and needs no package installed.
//
// A machine with no browser is not a failed measurement, it is no measurement:
// measure() answers null and tools/coverage.mjs says the pages were not
// measured rather than reporting them at zero.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { collect } = require("./v8-coverage.cjs");

const CHROME = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].find((path) => path && existsSync(path));

/** A script this repository owns, as a path from the root, or null. */
function owned(root, url) {
  if (!url || !url.startsWith("file://")) return null;
  let path;
  try {
    path = fileURLToPath(url);
  } catch {
    return null;
  }
  const rel = relative(root, path);
  if (rel.startsWith("..") || !/\.(mjs|cjs|js)$/.test(rel)) return null;
  return rel.split("\\").join("/");
}

/**
 * The ranges of every script the pages load. Answers null when there is no
 * browser here to run them in.
 */
export async function measure({ pages, root }) {
  if (!CHROME) return null;
  const tally = {};
  for (const page of pages) {
    const url = pathToFileURL(join(root, page)).href;
    const { scripts } = await collect({ url, origin: url, settleMs: 1800 });
    for (const script of scripts) {
      const file = owned(root, script.url);
      if (!file) continue;
      // One page's answer, handed back as its own run rather than merged here: two pages load
      // the same script, and merging them by taking the highest count per key let one page's 0
      // win over another page that ran the block - the same fault tools/coverage.mjs had
      // (29 December 2026). tools/coverage.mjs credits each run with the per-function rule, so
      // this file's job is only to say what each page saw.
      const entry = tally[file] || (tally[file] = { runs: [] });
      const fns = [];
      for (const fn of script.functions || []) {
        const ranges = fn.ranges || [];
        if (!ranges.length) continue;
        fns.push({ range: ranges[0], blocks: ranges.slice(1) });
      }
      entry.runs.push(fns);
    }
  }
  return tally;
}

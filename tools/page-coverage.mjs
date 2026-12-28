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
      const entry = tally[file] || (tally[file] = { ranges: new Map() });
      for (const fn of script.functions || []) {
        for (const range of fn.ranges || []) {
          // Keyed by the range, not counted again: two pages load the same script.
          const key = `${range.startOffset}-${range.endOffset}`;
          const before = entry.ranges.has(key) ? entry.ranges.get(key) : -1;
          if (range.count > before) entry.ranges.set(key, range.count);
        }
      }
    }
  }
  return tally;
}

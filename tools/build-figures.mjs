#!/usr/bin/env node
/* Draw the worked example, from the same numbers the spec page prints.
 *
 * The point of generating it rather than drawing it by hand: if a requirement
 * changes in assets/spec.js, the drawing changes with it, so the picture can
 * never disagree with the list above it. The example is a diagram of the
 * requirements, not a design of a house: no structure, no services, no site.
 *
 *   node tools/build-figures.mjs          write the figures
 *   node tools/build-figures.mjs --check  fail when a page is stale
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, "assets/spec.js"), "utf8"), sandbox);
const spec = sandbox.window.AMBANG.spec;
const all = spec.groups.flatMap((g) => g.items);
const byId = Object.fromEntries(all.map((i) => [i.id, i]));
const v = (id) => {
  const item = byId[id];
  if (!item) throw new Error(`no requirement with id ${id}`);
  return item.value;
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ---- the example, in millimetres ---- */
const wall = 150;
const outsideW = 9000;
const outsideD = 7200;
const corridor = v("route-width");            /* 915 clear */
const door = v("door-clear");                 /* 815 clear */
const turn = v("turning-space");              /* 1525 diameter */
const clearFloorW = v("clear-floor");         /* 760 short side */
const rampSlope = v("ramp-slope");            /* 1:N */
const rise = 600;                             /* the example's entrance step */
const runNeeded = rise * rampSlope;           /* 7200 */
const runAvailable = 4500;                    /* what the plot's frontage allows */
const runSlope = Math.round(runAvailable / rise); /* 1 in N that run actually gives */

const x0 = wall;
const y0 = wall;
const innerW = outsideW - wall * 2;
const innerD = outsideD - wall * 2;
const corrX = x0 + 3000;
const corrX2 = corrX + corridor;
const midY = y0 + 3900;
const bathY = y0 + 3300;

const dim = (x1, y1, x2, y2, label, cls = "") =>
  `<g class="dimline ${cls}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-start="url(#tick)" marker-end="url(#tick)" /><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 8}" text-anchor="middle">${esc(label)}</text></g>`;

const plan = `<svg viewBox="-500 -700 ${outsideW + 1600} ${outsideD + 2100}" role="img" aria-label="A worked example drawn to the requirements: a single-storey plan ${outsideW} by ${outsideD} millimetres with a ${corridor} millimetre corridor, ${door} millimetre door openings, a ${turn} millimetre turning circle in the bathroom and a ${clearFloorW} by 1220 millimetre clear floor at the basin, and an entrance ramp drawn at the ${runAvailable} millimetres the plot allows, which gives a slope of about 1 in ${runSlope} where the requirement is 1 in ${rampSlope}." font-family="system-ui, sans-serif">
  <defs>
    <marker id="tick" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M4,0 L4,8 M0,4 L8,4" stroke="#47605a" stroke-width="1.2" fill="none" />
    </marker>
    <pattern id="hatch" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="60" stroke="#9db5a9" stroke-width="8" />
    </pattern>
  </defs>

  <rect x="0" y="0" width="${outsideW}" height="${outsideD}" fill="#fffdf8" stroke="#202b29" stroke-width="40" />
  <rect x="${x0}" y="${y0}" width="${innerW}" height="${innerD}" fill="#f4f1eb" stroke="none" />

  <!-- the corridor, exactly the requirement wide -->
  <rect x="${corrX}" y="${y0}" width="${corridor}" height="${innerD}" fill="#e6efe9" stroke="#47605a" stroke-width="20" />
  <text x="${corrX + corridor / 2}" y="${y0 + 260}" text-anchor="middle" font-size="150" fill="#35544b">corridor</text>

  <!-- rooms either side -->
  <line x1="${x0}" y1="${midY}" x2="${corrX}" y2="${midY}" stroke="#47605a" stroke-width="20" />
  <line x1="${corrX2}" y1="${bathY}" x2="${x0 + innerW}" y2="${bathY}" stroke="#47605a" stroke-width="20" />
  <text x="${x0 + 200}" y="${y0 + 400}" font-size="170" fill="#202b29">living</text>
  <text x="${x0 + 200}" y="${midY + 400}" font-size="170" fill="#202b29">kitchen</text>
  <text x="${corrX2 + 200}" y="${y0 + 400}" font-size="170" fill="#202b29">bedroom</text>
  <text x="${corrX2 + 200}" y="${bathY + 400}" font-size="170" fill="#202b29">bathroom</text>

  <!-- the turning circle, drawn at its real size -->
  <circle cx="${corrX2 + 700 + turn / 2}" cy="${bathY + 500 + turn / 2}" r="${turn / 2}" fill="none" stroke="#156c60" stroke-width="18" stroke-dasharray="70 50" />
  <text x="${corrX2 + 700 + turn / 2}" y="${bathY + 500 + turn / 2 + 40}" text-anchor="middle" font-size="140" fill="#156c60">${turn} turning circle</text>

  <!-- the clear floor at the basin -->
  <rect x="${corrX2 + 400}" y="${bathY + 2200}" width="${clearFloorW}" height="1220" fill="none" stroke="#8a5a00" stroke-width="16" stroke-dasharray="40 30" />
  <text x="${corrX2 + 400 + clearFloorW + 90}" y="${bathY + 2820}" font-size="130" fill="#8a5a00">${clearFloorW} × 1220 at the basin</text>

  <!-- the entrance and its ramp -->
  <rect x="${corrX + (corridor - door) / 2}" y="${outsideD - wall}" width="${door}" height="${wall}" fill="#fffdf8" stroke="#156c60" stroke-width="16" />
  <text x="${corrX + corridor + 120}" y="${outsideD - 40}" font-size="140" fill="#156c60">${door} clear opening</text>
  <rect x="${corrX - 600}" y="${outsideD + 40}" width="${corridor + 1200}" height="1500" fill="url(#hatch)" opacity="0.5" />
  <line x1="${corrX - 600}" y1="${outsideD + 40}" x2="${corrX + corridor + 600}" y2="${outsideD + 1540}" stroke="#9c1c1c" stroke-width="16" stroke-dasharray="60 40" />
  <path d="M ${corrX - 700} ${outsideD + 1620} l 120 60 l -120 60 l 120 60" stroke="#9c1c1c" stroke-width="14" fill="none" />
  <text x="${corrX + corridor + 750}" y="${outsideD + 300}" font-size="130" fill="#9c1c1c">ramp, shown broken:</text>
  <text x="${corrX + corridor + 750}" y="${outsideD + 470}" font-size="130" fill="#9c1c1c">${rise} mm rise over ${runAvailable} mm run</text>
  <text x="${corrX + corridor + 750}" y="${outsideD + 640}" font-size="130" fill="#9c1c1c">about 1 in ${runSlope}, not 1 in ${rampSlope}</text>

  <!-- dimensions -->
  ${dim(corrX, outsideD - 200, corrX2, outsideD - 200, `${corridor} clear`, "bad")}
  <text x="${x0 + 100}" y="${outsideD + 1750}" font-size="130" fill="#605f58">outside ${outsideW} by ${outsideD} mm, walls ${wall} mm, inside ${innerW} by ${innerD} mm</text>
</svg>`;

const misses = [
  `The entrance ramp. A ${rise} mm step needs ${runNeeded} mm of run at 1 in ${rampSlope}; the plot's frontage allows ${runAvailable} mm, which gives about 1 in ${runSlope}. This is the requirement a house most often cannot meet, and the drawing shows why.`,
  `Nothing structural, no services, no site: this is a diagram of the requirements, not a design of a building.`,
];

const meets = [
  `A ${corridor} mm clear corridor, at the requirement's own width.`,
  `Every door opening ${door} mm clear, measured with the leaf open.`,
  `A ${turn} mm turning circle drawn at full size in the bathroom, with a ${clearFloorW} by 1220 mm clear floor at the basin.`,
  `A WC on the entrance storey, which is England's M1(1) requirement and the visitability minimum at once.`,
];

const table = `<table>
          <thead>
            <tr><th scope="col">The example</th><th scope="col">What it does</th></tr>
          </thead>
          <tbody>
            <tr><td class="q">Meets</td><td><ul class="plain">${meets.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></td></tr>
            <tr><td class="q">Misses</td><td><ul class="plain">${misses.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></td></tr>
          </tbody>
        </table>`;

const figStart = "<!-- plan:begin -->";
const figEnd = "<!-- plan:end -->";
const tabStart = "<!-- plan-table:begin -->";
const tabEnd = "<!-- plan-table:end -->";

function replaceBlock(text, start, end, body) {
  const a = text.indexOf(start);
  const b = text.indexOf(end);
  if (a < 0 || b < 0) throw new Error(`missing markers ${start} / ${end}`);
  return text.slice(0, a + start.length) + "\n        " + body + "\n        " + text.slice(b);
}

const page = join(root, "spec/index.html");
const before = readFileSync(page, "utf8");
let after = replaceBlock(before, figStart, figEnd, `<figure>\n          ${plan}\n          <figcaption>The worked example, drawn from the requirements in the list below. A single-storey plan of ${outsideW} by ${outsideD} mm: the corridor is drawn at exactly the clear width the requirement asks, the turning circle at its real diameter, and the entrance ramp at the length the plot allows rather than the length the requirement needs. It is a diagram, not a design.</figcaption>\n        </figure>`);
after = replaceBlock(after, tabStart, tabEnd, table);

if (process.argv.includes("--check")) {
  if (after !== before) {
    console.error("spec/index.html is stale: run node tools/build-figures.mjs");
    process.exit(1);
  }
  console.log("ok: the worked example matches the requirements");
} else {
  writeFileSync(page, after);
  console.log("wrote the worked example into spec/index.html");
}

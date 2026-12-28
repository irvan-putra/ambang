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
const step = 600;                             /* a step this high, for the note */
const stepRun = step * rampSlope;             /* 7200, the run a 600 mm step needs */

const x0 = wall;
const y0 = wall;
const innerW = outsideW - wall * 2;
const innerD = outsideD - wall * 2;
/* ---- a whole house, drawn in plan, in millimetres ---- */
const wcRoom = v("id-wc-room");               /* 2275, the long side of the WC room */
const wcRoomShort = 1525;                     /* its short side, the turning circle */
const mainDoor = v("id-door-main");           /* 900, the Indonesian main entrance */
const wcDoor = v("id-wc-door");               /* 900, the accessible WC door */

const cw = 100;                               /* interior partition thickness */
const corrX = x0 + 3000;
const corrX2 = corrX + corridor;              /* 4065 */
const corrWallR = corrX2 + cw;                /* 4165 */
const midY = y0 + 3900;                       /* living / kitchen */
const midWall = midY + cw;
const bedY = y0 + 3300;                       /* bedroom / bathroom */
const bedWall = bedY + cw;
const stripY = y0 + 4625;                     /* bathroom strip / WC and basin */
const stripWall = stripY + cw;
const wcX2 = corrWallR + wcRoomShort;         /* 5690: WC room is 1525 wide */
const wcWallR = wcX2 + cw;

const doorCx = corrX + corridor / 2;           /* the main door, centred on the corridor */
const pathW = mainDoor + 600;                  /* the path outside it, a margin each side */

const leaf = 40;
const swing = (hx, hy, len, a1, a2) => {
  const p = (a) => [hx + len * Math.cos((a * Math.PI) / 180), hy + len * Math.sin((a * Math.PI) / 180)];
  const [x1, y1] = p(a1);
  const [x2, y2] = p(a2);
  return `<g><line x1="${hx}" y1="${hy}" x2="${x1.toFixed(0)}" y2="${y1.toFixed(0)}" stroke="#202b29" stroke-width="${leaf}" /><path d="M ${x1.toFixed(0)} ${y1.toFixed(0)} A ${len} ${len} 0 0 0 ${x2.toFixed(0)} ${y2.toFixed(0)}" fill="none" stroke="#7d8b86" stroke-width="22" stroke-dasharray="60 45" /></g>`;
};
const win = (x, y, w, h) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#dceaf0" stroke="#47605a" stroke-width="14" /><line x1="${x + (h > w ? w / 2 : 0)}" y1="${y + (h > w ? 0 : h / 2)}" x2="${x + (h > w ? w / 2 : w)}" y2="${y + (h > w ? h : h / 2)}" stroke="#47605a" stroke-width="14" /></g>`;
const room = (x, y, label, size = 380) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="#202b29" font-weight="600">${esc(label)}</text>`;

const plan = `<svg viewBox="-260 -360 9760 10620" role="img" aria-label="A worked example drawn from the requirements: a complete single-storey house ${outsideW} by ${outsideD} millimetres in plan, with living room, kitchen, bedroom, bathroom and WC, a ${corridor} millimetre corridor between them, ${door} millimetre door openings, a ${turn} millimetre turning circle in the bathroom, a ${clearFloorW} by 1220 millimetre clear floor at the basin, a WC room ${wcRoomShort} by ${wcRoom} millimetres, and an entrance level with its path, so that the route in carries no step and no ramp." font-family="system-ui, sans-serif">
  <defs>
    <marker id="tick" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="9" markerHeight="9" orient="auto">
      <path d="M4,0 L4,8 M0,4 L8,4" stroke="#35544b" stroke-width="1.4" fill="none" />
    </marker>
    <pattern id="hatch" width="90" height="90" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="90" stroke="#9db5a9" stroke-width="12" />
    </pattern>
  </defs>

  <!-- the building: walls are the dark band, the floor is what is left -->
  <rect x="0" y="0" width="${outsideW}" height="${outsideD}" fill="#202b29" />
  <rect x="${x0}" y="${y0}" width="${innerW}" height="${innerD}" fill="#f4f1eb" />

  <!-- interior partitions, with the door openings left out -->
  <g fill="#202b29">
    <rect x="${corrX - cw}" y="${y0}" width="${cw}" height="${1900 - y0}" />
    <rect x="${corrX - cw}" y="2715" width="${cw}" height="${5200 - 2715}" />
    <rect x="${corrX - cw}" y="6015" width="${cw}" height="${outsideD - wall - 6015}" />
    <rect x="${corrX2}" y="${y0}" width="${cw}" height="${1200 - y0}" />
    <rect x="${corrX2}" y="2015" width="${cw}" height="${3600 - 2015}" />
    <rect x="${corrX2}" y="4415" width="${cw}" height="${outsideD - wall - 4415}" />
    <rect x="${x0}" y="${midY}" width="${corrX - cw - x0}" height="${cw}" />
    <rect x="${corrWallR}" y="${bedY}" width="${outsideW - wall - corrWallR}" height="${cw}" />
    <rect x="${corrWallR}" y="${stripY}" width="4650 - ${corrWallR}" height="${cw}" />
    <rect x="5550" y="${stripY}" width="${wcX2 - 5550}" height="${cw}" />
    <rect x="${wcX2}" y="${stripY}" width="${cw}" height="${outsideD - wall - stripY}" />
  </g>

  <!-- the corridor, exactly the requirement wide -->
  <rect x="${corrX}" y="${y0}" width="${corridor}" height="${innerD}" fill="#e6efe9" />
  <text x="${corrX + corridor / 2 + 120}" y="${(y0 + outsideD - wall) / 2}" text-anchor="middle" font-size="320" fill="#35544b" transform="rotate(-90 ${corrX + corridor / 2 + 120} ${(y0 + outsideD - wall) / 2})">corridor</text>

  <!-- rooms -->
  ${room(x0 + 180, y0 + 560, "living")}
  ${room(x0 + 180, midWall + 520, "kitchen")}
  ${room(corrWallR + 200, y0 + 560, "bedroom")}
  ${room(corrWallR + 200, bedWall + 520, "bathroom", 360)}
  ${room(corrWallR + 120, stripWall + 420, "WC", 360)}

  <!-- windows -->
  ${win(10, y0 + 800, 130, 1500)}
  ${win(10, midWall + 700, 130, 1500)}
  ${win(x0 + 700, 10, 1500, 130)}
  ${win(corrWallR + 700, 10, 1500, 130)}
  ${win(outsideW - 140, y0 + 900, 130, 1400)}
  ${win(outsideW - 140, stripWall + 300, 130, 1100)}

  <!-- doors, with their swings -->
  ${swing(corrX - cw / 2, 1900, door, 180, 90)}
  ${swing(corrX - cw / 2, 5200, door, 180, 90)}
  ${swing(corrX2 + cw / 2, 1200, door, 0, 90)}
  ${swing(corrX2 + cw / 2, 3600, door, 0, 90)}
  ${swing(4650, stripWall - cw / 2, wcDoor, 0, 90)}
  ${swing(corrX + (corridor - mainDoor) / 2, outsideD - wall, mainDoor, 270, 0)}

  <!-- the turning circle, drawn at its real size -->
  <circle cx="${wcWallR + 640 + turn / 2}" cy="${stripWall + 130 + turn / 2}" r="${turn / 2}" fill="none" stroke="#156c60" stroke-width="26" stroke-dasharray="90 60" />
  <text x="${wcWallR + 640 + turn / 2}" y="${stripWall + 130 + turn / 2 - 30}" text-anchor="middle" font-size="320" fill="#156c60">${turn} turning</text>
  <text x="${wcWallR + 640 + turn / 2}" y="${stripWall + 130 + turn / 2 + 290}" text-anchor="middle" font-size="320" fill="#156c60">circle</text>

  <!-- the WC room, at the rule's own two dimensions -->
  <rect x="${corrWallR}" y="${stripWall}" width="${wcRoomShort}" height="${wcRoom}" fill="none" stroke="#8a5a00" stroke-width="18" stroke-dasharray="70 45" />
  <text x="${corrWallR + 100}" y="${outsideD - wall - 180}" font-size="290" fill="#8a5a00">${wcRoomShort} × ${wcRoom}</text>
  <rect x="${wcX2 - 520}" y="${stripWall + 700}" width="360" height="620" rx="120" fill="#9db5a9" stroke="#35544b" stroke-width="16" />

  <!-- the clear floor at the basin -->
  <rect x="${outsideW - wall - 900}" y="${stripWall + 260}" width="${clearFloorW}" height="1220" fill="none" stroke="#8a5a00" stroke-width="20" stroke-dasharray="55 40" />
  <rect x="${outsideW - wall - 560}" y="${stripWall + 60}" width="500" height="180" rx="60" fill="#9db5a9" stroke="#35544b" stroke-width="16" />
  <text x="${outsideW - wall - 40}" y="${stripWall + 200}" text-anchor="end" font-size="270" fill="#8a5a00">${clearFloorW} × 1220</text>

  <!-- kitchen counter -->
  <rect x="${x0 + 60}" y="${midWall + 900}" width="600" height="2100" fill="#e4e0d6" stroke="#8a8778" stroke-width="16" />

  <!-- the corridor's own width, measured where it matters -->
  <g><line x1="${corrX}" y1="${y0 + 2400}" x2="${corrX2}" y2="${y0 + 2400}" stroke="#9c1c1c" stroke-width="18" marker-start="url(#tick)" marker-end="url(#tick)" />
  <text x="${corrX + corridor / 2}" y="${y0 + 2300}" text-anchor="middle" font-size="330" fill="#9c1c1c">${corridor}</text></g>

  <!-- the entrance: level with its path, so there is no step and no ramp -->
  <text x="${corrX + corridor / 2}" y="${outsideD + 420}" text-anchor="middle" font-size="340" fill="#156c60">${mainDoor} clear</text>
  <rect x="${doorCx - pathW / 2}" y="${outsideD}" width="${pathW}" height="1520" fill="#e8e5dc" stroke="#8a8778" stroke-width="16" />
  <line x1="${x0}" y1="${outsideD + 1520}" x2="${outsideW - wall}" y2="${outsideD + 1520}" stroke="#8a8778" stroke-width="26" stroke-dasharray="150 100" />
  <text x="${doorCx}" y="${outsideD + 1900}" text-anchor="middle" font-size="340" fill="#35544b">level path</text>
  <text x="${x0}" y="${outsideD + 1400}" font-size="290" fill="#8a8778">plot edge</text>
  <text x="${doorCx + pathW / 2 + 320}" y="${outsideD + 500}" font-size="360" fill="#156c60">no step,</text>
  <text x="${doorCx + pathW / 2 + 320}" y="${outsideD + 900}" font-size="360" fill="#156c60">no ramp</text>
  <text x="${doorCx + pathW / 2 + 320}" y="${outsideD + 1300}" font-size="310" fill="#4a4a44">13 mm lip at most, bevelled</text>

  <text x="${x0}" y="${outsideD + 2700}" font-size="300" fill="#4a4a44">${outsideW} × ${outsideD} mm outside · walls ${wall} mm · partitions ${cw} mm</text>
</svg>`;

const misses = [
  `Nothing structural, no services, no site: this is a plan of the requirements, not a design of a building.`,
];

const note = `<p class="muted">A house with a step at this door would need ${stepRun} mm of run at 1 in ${rampSlope} for a ${step} mm step, plus a landing at each end, which is more than this whole house is deep. The example has no step, so it has no ramp to fit: the path and the floor are at the same level. That is the cheapest way to meet the requirement, and the reason to look for a level entrance before anything else.</p>`;

const meets = [
  `A whole house in plan: living, kitchen, bedroom, bathroom and WC, the corridor between them, and an entrance level with its path, so the route in has no step and no ramp.`,
  `A ${corridor} mm clear corridor, at the requirement's own width.`,
  `Every door opening ${door} mm clear, measured with the leaf open.`,
  `A ${turn} mm turning circle drawn at full size in the bathroom, with a ${clearFloorW} by 1220 mm clear floor at the basin.`,
  `A WC room ${wcRoomShort} by ${wcRoom} mm, the Indonesian rule's own two dimensions, with a ${wcDoor} mm door.`,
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
        </table>
        ${note}`;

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
let after = replaceBlock(before, figStart, figEnd, `<figure>\n          ${plan}\n          <figcaption>The worked example, drawn from the requirements in the list below. A single-storey plan of ${outsideW} by ${outsideD} mm: the corridor is drawn at exactly the clear width the requirement asks, the turning circle at its real diameter, and the entrance at the level of its path, with no step to climb and no ramp to fit. It is a plan of the requirements, not a design of a building.</figcaption>\n        </figure>\n        <figure>\n          <img src="../assets/illustration.jpg" alt="An illustration of the same house in cutaway view: living room, kitchen, corridor, bedroom, bathroom and WC in the plan's own arrangement, with the same level path to the same door." width="1400" height="1050" />\n          <figcaption><b>An illustration, not the drawing.</b> What the same arrangement might look like lived in. It was made from the plan above as its reference, it carries no numbers, and where the picture and the drawing disagree, the drawing is right.</figcaption>\n        </figure>`);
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

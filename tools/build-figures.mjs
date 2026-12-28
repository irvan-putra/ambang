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
const nf = (n) => new Intl.NumberFormat("en-GB").format(n);

/* ---- the house, in millimetres, with the front door at the bottom ---- */
const wall = 150;
const outsideW = 9000;
const outsideD = 7200;
const corridor = v("route-width");            /* 915 clear */
const door = v("door-clear");                 /* 815 clear */
const turn = v("turning-space");              /* 1525 diameter */
const clearFloorW = v("clear-floor");         /* 760 short side */
const rampSlope = v("ramp-slope");            /* 1:N */
const landing = v("ramp-landing");            /* 1525 at each end */
const rampW = v("id-ramp-width") + 250;       /* 1200 over the rails */
const railHeights = [v("id-stair-handrail"), v("id-ramp-handrail"), v("handrail-height") + 35]; /* 650, 800, 900 */
const mainDoor = v("id-door-main");           /* 900, the Indonesian main entrance */
const wcDoor = v("id-wc-door");               /* 900, the accessible WC door */
const wcRoom = v("id-wc-room");               /* 2275, the long side of the WC room */

/* the step at the door, and the ramp that answers it */
const step = 300;                             /* the rise from the path to the floor */
const run = step * rampSlope;                 /* 3600 of ramp */
const pathToEdge = 350;                       /* from the bottom landing to the plot edge */
const gardenD = landing + run + landing + pathToEdge; /* 7000 in front of the door */

const x0 = wall;
const y0 = wall;
const innerW = outsideW - wall * 2;
const innerD = outsideD - wall * 2;

const cw = 100;                               /* interior partition thickness */
/* the front band is the living room, the door opens into it */
const livY = y0 + 4400;                       /* 4550: the living room starts here */
const livWall = livY - cw;                    /* 4450 */
/* the corridor runs from the living room to the back of the house */
const corrX = x0 + 3000;                      /* 3150 */
const corrX2 = corrX + corridor;              /* 4065 */
const corrWallL = corrX - cw;                 /* 3050 */
const corrWallR = corrX2 + cw;                /* 4165 */
/* the back band: kitchen west of the corridor, bedroom, bathroom and WC east */
const bedY = y0 + 2100;                       /* 2250: the bedroom ends here */
const bedWall = bedY + cw;                    /* 2350: the bathroom and the WC room start here */
const bathX2 = corrWallR + 2300;              /* 6465: the bathroom ends here */
const wcX = bathX2 + cw;                      /* 6565: the WC room starts here */

const doorL = 1400;
const doorCx = doorL + mainDoor / 2;          /* 1850, the front door's centre */
const doorR = doorL + mainDoor;

const leaf = 40;
const swing = (hx, hy, len, a1, a2) => {
  const p = (a) => [hx + len * Math.cos((a * Math.PI) / 180), hy + len * Math.sin((a * Math.PI) / 180)];
  const [x1, y1] = p(a1);
  const [x2, y2] = p(a2);
  return `<g><line x1="${hx}" y1="${hy}" x2="${x1.toFixed(0)}" y2="${y1.toFixed(0)}" stroke="#202b29" stroke-width="${leaf}" /><path d="M ${x1.toFixed(0)} ${y1.toFixed(0)} A ${len} ${len} 0 0 0 ${x2.toFixed(0)} ${y2.toFixed(0)}" fill="none" stroke="#7d8b86" stroke-width="24" stroke-dasharray="70 50" /></g>`;
};
const win = (x, y, w, h) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#dceaf0" stroke="#47605a" stroke-width="16" /><line x1="${x + (h > w ? w / 2 : 0)}" y1="${y + (h > w ? 0 : h / 2)}" x2="${x + (h > w ? w / 2 : w)}" y2="${y + (h > w ? h : h / 2)}" stroke="#47605a" stroke-width="16" /></g>`;
const room = (x, y, label, size = 470) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="#202b29" font-weight="600">${esc(label)}</text>`;
const dim = (x1, y1, x2, y2, label, colour = "#9c1c1c", size = 400) => {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  const tx = vertical ? mx + 90 : mx;
  const ty = vertical ? my : my - 90;
  return `<g><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${colour}" stroke-width="22" marker-start="url(#tick)" marker-end="url(#tick)" /><text x="${tx}" y="${ty}" text-anchor="middle" font-size="${size}" fill="${colour}">${esc(label)}</text></g>`;
};

/* ---- the entrance: a step, a ramp, two landings, handrails, the plot ---- */
const rampY0 = outsideD + landing;            /* 8725, the top of the ramp */
const rampY1 = rampY0 + run;                  /* 12325, the bottom of the ramp */
const plotFront = outsideD + gardenD;         /* 14200, the front boundary */
const plotBack = -1000;
const plotL = -1500;
const plotR = outsideW + 1500;
const railInset = 60;
const rampL = doorCx - rampW / 2;
const rampR = doorCx + rampW / 2;
const landingL = doorCx - (rampW + 400) / 2;
const landingR = doorCx + (rampW + 400) / 2;

const plan = `<svg viewBox="${plotL - 420} ${plotBack - 420} ${plotR - plotL + 840} ${plotFront - plotBack + 840}" role="img" aria-label="A worked example drawn from the requirements: a complete single-storey house ${outsideW} by ${outsideD} millimetres in plan on a plot ${plotR - plotL} millimetres wide, with the living room across the front, kitchen, bedroom, bathroom and WC behind it, a ${corridor} millimetre corridor, ${door} millimetre door openings, a ${turn} millimetre turning circle in the bathroom, a ${clearFloorW} by 1220 millimetre clear floor at the basin, a WC room ${wcRoom} by 1525 millimetres at the back of the plan, and an entrance with a ${step} millimetre step climbed by a ramp, not a path, at 1 in ${rampSlope}: ${nf(run)} millimetres of run with a ${landing} millimetre landing at each end, handrails on both sides at ${railHeights.join(", ")} millimetres, all inside the plot edge." font-family="system-ui, sans-serif">
  <defs>
    <marker id="tick" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="9" markerHeight="9" orient="auto">
      <path d="M4,0 L4,8 M0,4 L8,4" stroke="#35544b" stroke-width="1.4" fill="none" />
    </marker>
    <pattern id="hatch" width="110" height="110" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="110" stroke="#9db5a9" stroke-width="14" />
    </pattern>
  </defs>

  <!-- the plot -->
  <rect x="${plotL}" y="${plotBack}" width="${plotR - plotL}" height="${plotFront - plotBack}" fill="#f2f4ec" />
  <rect x="${plotL}" y="${plotBack}" width="${plotR - plotL}" height="${plotFront - plotBack}" fill="none" stroke="#8a8778" stroke-width="26" stroke-dasharray="170 110" />

  <!-- the building: walls are the dark band, the floor is what is left -->
  <rect x="0" y="0" width="${outsideW}" height="${outsideD}" fill="#202b29" />
  <rect x="${x0}" y="${y0}" width="${innerW}" height="${innerD}" fill="#f4f1eb" />

  <!-- interior partitions, with the door openings left out -->
  <g fill="#202b29">
    <!-- the wall between the living room and the back rooms, with the corridor's mouth in it -->
    <rect x="${x0}" y="${livWall}" width="${corrX - x0}" height="${cw}" />
    <rect x="${corrX2}" y="${livWall}" width="${outsideW - wall - corrX2}" height="${cw}" />
    <!-- the corridor's two walls, with the kitchen and bedroom doors in the west and east ones -->
    <rect x="${corrWallL}" y="${y0}" width="${cw}" height="${2200 - y0}" />
    <rect x="${corrWallL}" y="3015" width="${cw}" height="${livWall - 3015}" />
    <rect x="${corrX2}" y="${y0}" width="${cw}" height="${800 - y0}" />
    <rect x="${corrX2}" y="1615" width="${cw}" height="${3300 - 1615}" />
    <rect x="${corrX2}" y="4115" width="${cw}" height="${livWall - 4115}" />
    <!-- the wall between the bedroom and the bathroom and WC room -->
    <rect x="${corrWallR}" y="${bedY}" width="${outsideW - wall - corrWallR}" height="${cw}" />
    <!-- the wall between the bathroom and the WC room, with the WC door in it -->
    <rect x="${bathX2}" y="${bedWall}" width="${cw}" height="${3200 - bedWall}" />
    <rect x="${bathX2}" y="4100" width="${cw}" height="${livWall - 4100}" />
  </g>

  <!-- the corridor, exactly the requirement wide -->
  <rect x="${corrX}" y="${y0}" width="${corridor}" height="${livWall - y0}" fill="#e6efe9" />
  <text x="${corrX + corridor / 2 + 150}" y="${y0 + 3200}" text-anchor="middle" font-size="430" fill="#35544b" transform="rotate(-90 ${corrX + corridor / 2 + 150} ${y0 + 3200})">corridor</text>

  <!-- rooms -->
  ${room(x0 + 200, livY + 640, "living")}
  ${room(x0 + 900, y0 + 640, "kitchen")}
  ${room(corrWallR + 220, y0 + 640, "bedroom", 440)}
  ${room(corrWallR + 535, livWall - 50, "bathroom", 280)}
  ${room(wcX + 110, bedWall + 380, "WC", 400)}

  <!-- windows -->
  ${win(10, 900, 130, 1500)}
  ${win(10, livY + 450, 130, 1500)}
  ${win(700, 10, 1500, 130)}
  ${win(4700, 10, 1500, 130)}
  ${win(outsideW - 140, 400, 130, 900)}
  ${win(outsideW - 140, 2800, 130, 1100)}
  ${win(3300, outsideD - 140, 1500, 130)}
  ${win(6000, outsideD - 140, 1500, 130)}

  <!-- doors, with their swings -->
  ${swing(doorL, outsideD - wall, mainDoor, 0, -90)}
  ${swing(corrWallL, 3015, door, 270, 180)}
  ${swing(corrWallR, 1615, door, 270, 0)}
  ${swing(corrWallR, 4115, door, 270, 0)}
  ${swing(wcX, 4100, wcDoor, 270, 0)}

  <!-- the turning circle, drawn at its real size -->
  <circle cx="${corrWallR + 60 + turn / 2}" cy="${bedWall + turn / 2}" r="${turn / 2}" fill="none" stroke="#156c60" stroke-width="30" stroke-dasharray="110 70" />
  <text x="${corrWallR + 60 + turn / 2}" y="${bedWall + turn / 2 + 130}" text-anchor="middle" font-size="380" fill="#156c60">${turn}</text>

  <!-- the WC room, at the rule's own two dimensions -->
  <rect x="${wcX}" y="${bedWall}" width="${wcRoom}" height="${turn}" fill="none" stroke="#8a5a00" stroke-width="20" stroke-dasharray="80 55" />
  <text x="${wcX + 70}" y="${bedWall + turn - 80}" font-size="330" fill="#8a5a00">${wcRoom} × ${turn}</text>
  <rect x="${outsideW - wall - 600}" y="${bedWall + 420}" width="380" height="640" rx="120" fill="#9db5a9" stroke="#35544b" stroke-width="18" />

  <!-- the clear floor at the basin -->
  <rect x="${bathX2 - 60 - clearFloorW}" y="${bedWall + 60}" width="${clearFloorW}" height="1220" fill="none" stroke="#8a5a00" stroke-width="22" stroke-dasharray="60 45" />
  <rect x="${bathX2 - 40 - 420}" y="${bedWall + 20}" width="420" height="170" rx="60" fill="#9db5a9" stroke="#35544b" stroke-width="18" />
  

  <!-- kitchen counter -->
  <rect x="${x0 + 60}" y="${y0 + 400}" width="600" height="2000" fill="#e4e0d6" stroke="#8a8778" stroke-width="18" />

  <!-- the corridor's own width, measured where it matters -->
  ${dim(corrX, y0 + 1500, corrX2, y0 + 1500, corridor)}

  <!-- the entrance: a step, a ramp at 1 in 12, a landing at each end -->
  <rect x="${landingL}" y="${outsideD}" width="${landingR - landingL}" height="${landing}" fill="#e8e5dc" stroke="#8a8778" stroke-width="18" />
  <rect x="${rampL}" y="${rampY0}" width="${rampW}" height="${run}" fill="#dfe4d8" stroke="#8a8778" stroke-width="18" />
  <rect x="${landingL}" y="${rampY1}" width="${landingR - landingL}" height="${landing}" fill="#e8e5dc" stroke="#8a8778" stroke-width="18" />
  <rect x="${rampL}" y="${rampY1 + landing}" width="${rampW}" height="${pathToEdge}" fill="#e8e5dc" stroke="#8a8778" stroke-width="18" />
  <!-- handrails: two sides, three heights -->
  <g stroke="#202b29" stroke-width="34" stroke-linecap="round">
    <line x1="${rampL + railInset}" y1="${rampY0 - 300}" x2="${rampL + railInset}" y2="${rampY1 + 300}" />
    <line x1="${rampR - railInset}" y1="${rampY0 - 300}" x2="${rampR - railInset}" y2="${rampY1 + 300}" />
  </g>
  <text x="${rampR + 320}" y="${rampY0 + 700}" font-size="360" fill="#202b29">handrails both sides</text>
  <text x="${rampR + 320}" y="${rampY0 + 1120}" font-size="360" fill="#202b29">${railHeights.join(" · ")} mm</text>
  <text x="${rampR + 320}" y="${rampY0 + 1540}" font-size="360" fill="#202b29">above the surface</text>

  <!-- the ramp's length, its landings, and the step at the door -->
  <g><line x1="${rampL - 240}" y1="${rampY0}" x2="${rampL - 240}" y2="${rampY1}" stroke="#9c1c1c" stroke-width="22" marker-start="url(#tick)" marker-end="url(#tick)" />
  <text x="${rampL - 360}" y="${(rampY0 + rampY1) / 2}" text-anchor="middle" font-size="400" fill="#9c1c1c" transform="rotate(-90 ${rampL - 360} ${(rampY0 + rampY1) / 2})">ramp · 1 in ${rampSlope} · ${nf(run)} run</text></g>
  ${dim(rampR + 220, outsideD, rampR + 220, rampY0, `${landing}`, "#35544b", 340)}
  ${dim(rampR + 220, rampY1, rampR + 220, rampY1 + landing, `${landing}`, "#35544b", 340)}
  <text x="${landingL - 220}" y="${outsideD + 330}" text-anchor="end" font-size="380" fill="#9c1c1c">step ${step}</text>
  <text x="${doorCx}" y="${outsideD + 330}" text-anchor="middle" font-size="330" fill="#156c60">${mainDoor} clear</text>

  <text x="${plotL + 120}" y="${plotFront - 160}" font-size="360" fill="#8a8778">plot edge</text>
  <text x="${plotL + 120}" y="${plotBack + 470}" font-size="340" fill="#4a4a44">${outsideW} × ${outsideD} mm house · plot ${plotR - plotL} × ${plotFront - plotBack} mm</text>
</svg>`;

/* ---- a section across the ramp: the three rails, on both sides ---- */
const railAnnex = railHeights.slice(0, 2);    /* 650 and 800, the annex's two */
const railIntl = railHeights[2];              /* 900, inside the ADA's 865 to 965 */
const detail = `<svg viewBox="-220 -1300 2780 2010" role="img" aria-label="A section across the ramp: ${rampW} millimetres wide, with a handrail on each side carrying three rails at ${railHeights.join(", ")} millimetres above the surface. The two lower rails are the annex's, at 650 for children and 800 for adults; the upper one is the ADA's, between 865 and 965." font-family="system-ui, sans-serif">
  <text x="620" y="-1130" text-anchor="middle" font-size="125" font-weight="600" fill="#202b29">the ramp, seen end on</text>
  <!-- the ramp, end on -->
  <rect x="0" y="0" width="${rampW}" height="150" fill="#dfe4d8" stroke="#35544b" stroke-width="18" />
  <!-- the posts and the rails, both sides -->
  <g stroke="#4a4a44" stroke-width="36" stroke-linecap="round">
    <line x1="${railInset}" y1="0" x2="${railInset}" y2="-${railIntl}" />
    <line x1="${rampW - railInset}" y1="0" x2="${rampW - railInset}" y2="-${railIntl}" />
  </g>
  ${railHeights
    .map(
      (h) =>
        `<g fill="${railAnnex.includes(h) ? "#8a5a00" : "#156c60"}"><circle cx="${railInset}" cy="-${h}" r="48" /><circle cx="${rampW - railInset}" cy="-${h}" r="48" /></g>`,
    )
    .join("")}
  <!-- the heights, dimensioned to the right -->
  <g stroke="#9c1c1c" stroke-width="16" fill="none">
    <line x1="1500" y1="0" x2="1500" y2="-${railIntl}" marker-start="url(#tickd)" marker-end="url(#tickd)" />
    ${railHeights.map((h) => `<line x1="1260" y1="-${h}" x2="1520" y2="-${h}" stroke-dasharray="50 40" />`).join("")}
  </g>
  ${railHeights.map((h) => `<text x="1570" y="-${h - 35}" font-size="120" fill="#9c1c1c">${h}</text>`).join("")}
  <!-- what each rail is there for -->
  <g font-size="105">
    <circle cx="30" cy="290" r="30" fill="#8a5a00" /><text x="100" y="325" fill="#8a5a00">650 and 800: the annex's two rails</text>
    <circle cx="30" cy="430" r="30" fill="#156c60" /><text x="100" y="465" fill="#156c60">900: the ADA's one, 865 to 965</text>
    <text x="30" y="600" font-size="100" fill="#35544b">${rampW} wide · ${rampW - 120} clear between the rails</text>
  </g>
  <defs>
    <marker id="tickd" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="9" markerHeight="9" orient="auto">
      <path d="M4,0 L4,8 M0,4 L8,4" stroke="#9c1c1c" stroke-width="1.6" fill="none" />
    </marker>
  </defs>
</svg>`;

const meets = [
  `A whole house in plan: living across the front, kitchen, bedroom, bathroom and WC behind it, with the corridor between them.`,
  `The front door opens into the living room, and the WC is at the back of the plan behind a turn, not facing or beside the door.`,
  `An entrance with a ${step} mm step, climbed by a ramp rather than a path: ${nf(run)} mm of run at 1 in ${rampSlope}, a ${landing} mm landing at each end, ${rampW} mm wide with handrails on both sides, drawn inside the plot edge. The 1 in 20 figure is the rule for a path and does not apply to this route: it is a ramp, built to the ramp lines instead (ADA 405.2 for the slope, 405.7 for the landings, 505.4 for the rail heights), so no part of it is a step.`,
  `Handrails on both sides of the ramp, drawn at ${railHeights.join(", ")} mm above the surface.`,
  `A ${corridor} mm clear corridor, at the requirement's own width.`,
  `Every door opening ${door} mm clear, measured with the leaf open, and the two entrance doors at ${mainDoor} mm.`,
  `A ${turn} mm turning circle drawn at full size in the bathroom, with a ${clearFloorW} by 1220 mm clear floor at the basin.`,
  `A WC room ${wcRoom} by ${turn} mm, the Indonesian rule's own two dimensions, with a ${wcDoor} mm door.`,
];

const misses = [`Nothing structural, no services, no site: this is a plan of the requirements, not a design of a building.`];

const note = `<p class="muted">A ${nf(600)} mm step at this door would need ${nf(600 * rampSlope)} mm of run at 1 in ${rampSlope}, plus a ${landing} mm landing at each end, and the plot has ${nf(gardenD)} mm in front of the house. That is why the example's step is ${step} mm: ${nf(run)} mm of run and two landings take ${nf(run + landing * 2)} mm of it. The step is the first number to fix on a plot, because it decides how much of the garden the ramp will take.</p>`;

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
let after = replaceBlock(
  before,
  figStart,
  figEnd,
  `<figure>
          ${plan}
          <figcaption>The worked example, drawn from the requirements in the list below, with the plot, the ramp and the house at one scale. A single-storey plan of ${outsideW} by ${outsideD} mm on a plot ${plotR - plotL} by ${plotFront - plotBack} mm: the corridor is drawn at exactly the clear width the requirement asks, the turning circle at its real diameter, and the ramp at the length its own rule asks for: it is a ramp, not a path, so the 1 in 20 path figure does not apply to it and the ramp lines do. It is a plan of the requirements, not a design of a building.</figcaption>
        </figure>
        <figure class="rail-detail">
          ${detail}
          <figcaption>The ramp seen end on. The annex asks for two rails, at 650 mm for children and 800 mm for adults; the ADA asks for one between 865 and 965 mm. Both go on, on both sides, so one ramp carries three.</figcaption>
        </figure>
        <figure class="illustration">
          <img src="../assets/illustration.jpg" alt="An illustration of the same house in cutaway view: living room across the front, kitchen, bedroom, bathroom and WC behind it in the plan's own arrangement, with the same ramp and handrails at the front door." width="1400" height="1050" />
          <figcaption><b>An illustration, not the drawing.</b> What the same arrangement might look like lived in. It was made from the plan above as its reference, it carries no numbers, and where the picture and the drawing disagree, the drawing is right.</figcaption>
        </figure>`,
);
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

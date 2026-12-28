/* plan.js — the worked example, drawn from numbers.
 *
 * Used twice, and only once written: tools/build-figures.mjs runs this file to
 * write the static page, and the page itself runs the same file when a Tangle
 * control is dragged. There is no second copy of the geometry, so the picture
 * cannot disagree with the numbers, and the page with JavaScript off shows
 * exactly what the page with it shows at the defaults.
 *
 *   AMBANG_PLAN.defaults()   the numbers the page starts with
 *   AMBANG_PLAN.derive(p)    what follows from them (the ramp run, the fit)
 *   AMBANG_PLAN.block(p)     the whole example: controls, plan, table, checks
 *   AMBANG_PLAN.controls(p)  the draggable numbers on their own
 *   AMBANG_PLAN.figure(p)    the plan, the section and the illustration
 *   AMBANG_PLAN.table(p)     what the example meets and misses
 *   AMBANG_PLAN.checks(p)    every requirement the numbers decide, pass or fail
 */
(function (root) {
  "use strict";

  /* the numbers the rules fix: a control may go below one of these, and then
   * the check beside the drawing says so */
  var REQ = {
    corridor: 915,
    door: 815,
    frontDoor: 900,
    wcDoor: 900,
    turn: 1525,
    wcLong: 2275,
    landing: 1525,
    slope: 12,
    clearFloor: 760,
  };

  /* the numbers the example fixes: the house, its rooms, and the fittings */
  var FIXED = {
    houseW: 9000,
    houseD: 7200,
    wall: 150,
    cw: 100,
    livingD: 2500,
    kitchenW: 2250,
    bedroomD: 2450,
    tubL: 1700,
    tubW: 750,
    basinW: 420,
    basinD: 170,
    path: 350,
    rampW: 1200,
    plotSide: 1500,
    plotBack: 1000,
    railHeights: [650, 800, 900],
  };

  function defaults() {
    return {
      step: 300,
      corridor: REQ.corridor,
      door: REQ.door,
      frontDoor: REQ.frontDoor,
      turn: REQ.turn,
      wcLong: REQ.wcLong,
      wcShort: REQ.turn,
      plotDepth: 7000,
    };
  }

  function derive(p) {
    var run = p.step * REQ.slope;
    var foot = REQ.landing * 2 + run;
    return { run: run, foot: foot, spare: p.plotDepth - foot };
  }

  var esc = function (s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  };
  var nf = function (n) {
    return new Intl.NumberFormat("en-GB").format(n);
  };

  /* ---- the geometry, every wall and fitting from the numbers ---- */
  function geom(p) {
    var g = {};
    g.houseW = FIXED.houseW;
    g.houseD = FIXED.houseD;
    g.wall = FIXED.wall;
    g.cw = FIXED.cw;
    g.x0 = FIXED.wall;
    g.y0 = FIXED.wall;
    g.innerW = g.houseW - g.wall * 2;
    g.innerD = g.houseD - g.wall * 2;
    g.right = g.houseW - g.wall; /* 8850 */
    g.livY = g.y0 + g.innerD - FIXED.livingD; /* 4550 */
    g.livWall = g.livY - g.cw; /* 4450 */
    g.corrX = g.x0 + FIXED.kitchenW + g.cw; /* 2500 */
    g.corrX2 = g.corrX + p.corridor;
    g.corrWallL = g.corrX - g.cw;
    g.corrWallR = g.corrX2 + g.cw;
    g.eastX = g.corrWallR;
    g.bedY = g.y0 + FIXED.bedroomD; /* 2600 */
    g.bedWall = g.bedY + g.cw; /* 2700 */
    g.bathTop = g.bedWall;
    g.bathD = g.livWall - g.bathTop; /* 1750 */
    g.bathW = g.right - g.eastX;
    g.wcX = g.right - p.wcLong;
    g.wcWall = g.wcX - g.cw;
    g.wcY2 = g.y0 + p.wcShort;
    g.wcWallY = g.wcY2 + g.cw;
    g.wcDoorL = g.wcX + 125;
    g.wcDoorR = g.wcDoorL + REQ.wcDoor;
    g.tubX = g.right - 150 - FIXED.tubL; /* 7000 */
    g.tubY = g.bathTop + 50; /* 2750 */
    g.circleX = g.eastX + 1635; /* 5150 */
    g.circleY = g.bathTop + 900; /* 3600 */
    g.basinX = g.eastX + 2685; /* 6200 */
    g.basinY = g.livWall - 420; /* 4030 */
    g.cfX = g.basinX - 170;
    g.cfY = g.basinY - 1220;
    g.livDoorL = g.corrX + 50;
    g.livDoorR = g.livDoorL + p.door;
    g.doorL = 1400;
    g.doorCx = g.doorL + p.frontDoor / 2;
    g.run = derive(p).run;
    g.rampY0 = g.houseD + REQ.landing;
    g.rampY1 = g.rampY0 + g.run;
    g.plotFront = g.houseD + p.plotDepth;
    g.plotBack = -FIXED.plotBack;
    g.plotL = -FIXED.plotSide;
    g.plotR = g.houseW + FIXED.plotSide;
    g.rampL = g.doorCx - FIXED.rampW / 2;
    g.rampR = g.doorCx + FIXED.rampW / 2;
    g.landingL = g.doorCx - (FIXED.rampW + 400) / 2;
    g.landingR = g.doorCx + (FIXED.rampW + 400) / 2;
    g.pathY = g.rampY1 + REQ.landing;
    g.pathH = Math.max(0, g.plotFront - g.pathY);
    return g;
  }

  /* ---- the walls, the rooms and the fittings, once, for both pictures ----
   *
   * plan() draws the plan from these lists and plan-3d.js builds the cutaway
   * from the same lists, so the two pictures cannot disagree about where a wall
   * is or where a door opens. The exterior is four runs of wall with the front
   * door left out of the south run, exactly as the partitions leave their own
   * doorways out.
   */
  function walls(p) {
    var g = geom(p);
    var w = [];
    var ext = function (x, y, ww, hh, side) {
      w.push({ x: x, y: y, w: ww, h: hh, ext: true, side: side });
    };
    ext(0, 0, g.houseW, g.wall, "north");
    ext(0, g.wall, g.wall, g.houseD - g.wall * 2, "west");
    ext(g.houseW - g.wall, g.wall, g.wall, g.houseD - g.wall * 2, "east");
    ext(g.wall, g.houseD - g.wall, g.doorL - g.wall, g.wall, "south");
    ext(g.doorL + p.frontDoor, g.houseD - g.wall, g.houseW - g.wall - (g.doorL + p.frontDoor), g.wall, "south");
    var part = function (x, y, ww, hh) {
      w.push({ x: x, y: y, w: ww, h: hh, ext: false });
    };
    part(g.x0, g.livWall, g.livDoorL - g.x0, g.cw);
    part(g.livDoorR, g.livWall, g.right - g.livDoorR, g.cw);
    part(g.corrWallL, g.y0, g.cw, 2200 - g.y0);
    part(g.corrWallL, 3015, g.cw, g.livWall - 3015);
    part(g.corrX2, g.y0, g.cw, 800 - g.y0);
    part(g.corrX2, 1615, g.cw, g.bedWall - 1615);
    part(g.corrX2, 3615, g.cw, g.livWall - 3615);
    part(g.corrWallR, g.bedY, g.right - g.corrWallR, g.cw);
    part(g.wcWall, g.y0, g.cw, g.wcWallY - g.y0);
    part(g.wcWall, g.wcY2, g.wcDoorL - g.wcWall, g.cw);
    part(g.wcDoorR, g.wcY2, g.right - g.wcDoorR, g.cw);
    return w;
  }

  /* the rooms as floor areas, with the label the plan puts in each */
  function rooms(p) {
    var g = geom(p);
    return [
      { id: "living", x: g.x0, y: g.livY, w: g.innerW, h: FIXED.livingD, tint: "#f7f3e9",
        label: "living", lx: g.x0 + 200, ly: g.livY + 640, size: 470 },
      { id: "kitchen", x: g.x0, y: g.y0, w: FIXED.kitchenW, h: g.livWall - g.y0, tint: "#ece4cd",
        label: "kitchen", lx: g.x0 + 620, ly: g.y0 + 3450, size: 400 },
      { id: "corridor", x: g.corrX, y: g.y0, w: p.corridor, h: g.livWall - g.y0, fill: "#e6efe9", tint: "#cfe0d7",
        label: "corridor", lx: g.corrX + p.corridor / 2 + 150, ly: g.y0 + 3200, size: 430, rotate: true },
      { id: "bedroom", x: g.corrWallR, y: g.y0, w: g.right - g.corrWallR, h: g.bedY - g.y0, tint: "#f0e6cd",
        label: "bedroom", lx: g.corrWallR + 200, ly: g.y0 + 640, size: 440 },
      { id: "bathroom", x: g.eastX, y: g.bathTop, w: g.bathW, h: g.bathD, tint: "#d3e3e9",
        label: "bathroom", lx: g.tubX + 60, ly: g.livWall - 70, size: 300 },
      { id: "wc", x: g.wcX, y: g.y0, w: p.wcLong, h: p.wcShort, tint: "#e2e8d5",
        label: "WC", lx: g.wcX + 100, ly: g.y0 + 380, size: 400 },
    ];
  }

  /* the fittings the plan draws, with the height each one stands to */
  function fittings(p) {
    var g = geom(p);
    var t = FIXED.tubW / 2 > 120 ? 110 : 90;
    return [
      { id: "counter", x: g.x0 + 60, y: g.y0 + 400, w: 600, h: 2000, z0: 0, z1: 900, fill: "#e4e0d6" },
      { id: "pan", x: g.right - 600, y: g.y0 + 420, w: 380, h: 640, z0: 0, z1: 420, fill: "#b7c8bf" },
      { id: "basin", x: g.basinX, y: g.basinY, w: FIXED.basinW, h: FIXED.basinD, z0: 0, z1: 850, fill: "#b7c8bf" },
      { id: "tubBody", x: g.tubX, y: g.tubY, w: FIXED.tubL, h: FIXED.tubW, z0: 0, z1: 400, fill: "#dfe8e4" },
      { id: "tubRimN", x: g.tubX, y: g.tubY, w: FIXED.tubL, h: t, z0: 400, z1: 560, fill: "#eef4f1" },
      { id: "tubRimS", x: g.tubX, y: g.tubY + FIXED.tubW - t, w: FIXED.tubL, h: t, z0: 400, z1: 560, fill: "#eef4f1" },
      { id: "tubRimW", x: g.tubX, y: g.tubY + t, w: t, h: FIXED.tubW - t * 2, z0: 400, z1: 560, fill: "#eef4f1" },
      { id: "tubRimE", x: g.tubX + FIXED.tubL - t, y: g.tubY + t, w: t, h: FIXED.tubW - t * 2, z0: 400, z1: 560, fill: "#eef4f1" },
    ];
  }

  function swing(hx, hy, len, a1, a2) {
    var p1 = [hx + len * Math.cos((a1 * Math.PI) / 180), hy + len * Math.sin((a1 * Math.PI) / 180)];
    var p2 = [hx + len * Math.cos((a2 * Math.PI) / 180), hy + len * Math.sin((a2 * Math.PI) / 180)];
    return (
      '<g><line x1="' + hx + '" y1="' + hy + '" x2="' + p1[0].toFixed(0) + '" y2="' + p1[1].toFixed(0) +
      '" stroke="#202b29" stroke-width="40" /><path d="M ' + p1[0].toFixed(0) + " " + p1[1].toFixed(0) +
      " A " + len + " " + len + " 0 0 0 " + p2[0].toFixed(0) + " " + p2[1].toFixed(0) +
      '" fill="none" stroke="#7d8b86" stroke-width="24" stroke-dasharray="70 50" /></g>'
    );
  }

  function win(x, y, w, h) {
    var vertical = h > w;
    return (
      '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
      '" fill="#dceaf0" stroke="#47605a" stroke-width="16" /><line x1="' + (x + (vertical ? w / 2 : 0)) +
      '" y1="' + (y + (vertical ? 0 : h / 2)) + '" x2="' + (x + (vertical ? w / 2 : w)) + '" y2="' +
      (y + (vertical ? h : h / 2)) + '" stroke="#47605a" stroke-width="16" /></g>'
    );
  }

  function room(x, y, label, size) {
    return (
      '<text x="' + x + '" y="' + y + '" font-size="' + (size || 470) + '" fill="#202b29" font-weight="600">' +
      esc(label) + "</text>"
    );
  }

  function plan(p) {
    var g = geom(p);
    var houseW = g.houseW,
      houseD = g.houseD,
      wall = g.wall,
      cw = g.cw,
      x0 = g.x0,
      y0 = g.y0,
      right = g.right,
      livY = g.livY,
      livWall = g.livWall,
      corrX = g.corrX,
      corrX2 = g.corrX2,
      corrWallL = g.corrWallL,
      corrWallR = g.corrWallR,
      eastX = g.eastX,
      bedY = g.bedY,
      bedWall = g.bedWall,
      wcX = g.wcX,
      wcWall = g.wcWall,
      wcY2 = g.wcY2,
      wcWallY = g.wcWallY,
      wcDoorL = g.wcDoorL,
      wcDoorR = g.wcDoorR,
      tubX = g.tubX,
      tubY = g.tubY,
      circleX = g.circleX,
      circleY = g.circleY,
      basinX = g.basinX,
      basinY = g.basinY,
      cfX = g.cfX,
      cfY = g.cfY,
      livDoorL = g.livDoorL,
      livDoorR = g.livDoorR,
      doorL = g.doorL,
      rampY0 = g.rampY0,
      rampY1 = g.rampY1,
      plotFront = g.plotFront,
      plotBack = g.plotBack,
      plotL = g.plotL,
      plotR = g.plotR,
      rampL = g.rampL,
      landingL = g.landingL,
      landingR = g.landingR,
      run = g.run,
      turn = p.turn;

    var aria =
      "A worked example drawn from the requirements: a complete single-storey house " + houseW + " by " + houseD +
      " millimetres in plan on a plot " + (plotR - plotL) + " millimetres wide, with the living room across the front, " +
      "the kitchen behind it, a bedroom at the back with its own WC, and a bathroom off the corridor with a " +
      FIXED.tubL + " by " + FIXED.tubW + " millimetre bath, a " + p.corridor + " millimetre corridor, " + p.door +
      " millimetre door openings, a " + p.turn + " millimetre turning circle in the bathroom, a " + REQ.clearFloor +
      " by 1220 millimetre clear floor at the basin, a WC room " + p.wcLong + " by " + p.wcShort +
      " millimetres inside the bedroom, and an entrance with a " + p.step +
      " millimetre step climbed by a ramp, not a path, at 1 in " + REQ.slope + ": " + nf(run) +
      " millimetres of run with a " + REQ.landing + " millimetre landing at each end, handrails on both sides at " +
      FIXED.railHeights.join(", ") + " millimetres, all inside the plot edge.";

    var rails =
      '<g stroke="#202b29" stroke-width="34" stroke-linecap="round">' +
      '<line x1="' + (rampL + 60) + '" y1="' + rampY0 + '" x2="' + (rampL + 60) + '" y2="' + rampY1 + '" />' +
      '<line x1="' + (g.rampR - 60) + '" y1="' + rampY0 + '" x2="' + (g.rampR - 60) + '" y2="' + rampY1 + '" />' +
      "</g>";

    return (
      '<svg viewBox="' + (plotL - 420) + " " + (plotBack - 420) + " " + (plotR - plotL + 840) + " " +
      (plotFront - plotBack + 840) + '" role="img" aria-label="' + esc(aria) +
      '" font-family="system-ui, sans-serif">' +
      '<defs><marker id="tick" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="9" markerHeight="9" orient="auto">' +
      '<path d="M4,0 L4,8 M0,4 L8,4" stroke="#35544b" stroke-width="1.4" fill="none" /></marker></defs>' +
      /* the plot */
      '<rect x="' + plotL + '" y="' + plotBack + '" width="' + (plotR - plotL) + '" height="' +
      (plotFront - plotBack) + '" fill="#f2f4ec" />' +
      '<rect x="' + plotL + '" y="' + plotBack + '" width="' + (plotR - plotL) + '" height="' +
      (plotFront - plotBack) + '" fill="none" stroke="#8a8778" stroke-width="26" stroke-dasharray="170 110" />' +
      /* the building: the floor, then every wall from the one list, with the
       * front door and the interior doorways left out of it as openings */
      '<rect x="' + x0 + '" y="' + y0 + '" width="' + g.innerW + '" height="' + g.innerD + '" fill="#f4f1eb" />' +
      '<g fill="#202b29">' +
      walls(p)
        .map(function (w) {
          return '<rect x="' + w.x + '" y="' + w.y + '" width="' + w.w + '" height="' + w.h + '" />';
        })
        .join("") +
      "</g>" +
      /* the corridor's own floor, and every room named from the same list */
      rooms(p)
        .map(function (r) {
          var out = "";
          if (r.fill) {
            out += '<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" fill="' + r.fill + '" />';
          }
          if (r.rotate) {
            out += '<text x="' + r.lx + '" y="' + r.ly + '" text-anchor="middle" font-size="' + r.size +
              '" fill="#35544b" transform="rotate(-90 ' + r.lx + " " + r.ly + ')">' + esc(r.label) + "</text>";
          } else {
            out += room(r.lx, r.ly, r.label, r.size);
          }
          return out;
        })
        .join("") +
      /* windows */
      win(10, 900, 130, 1500) +
      win(10, livY + 450, 130, 1500) +
      win(700, 10, 1500, 130) +
      win(3900, 10, 1500, 130) +
      win(right + 10, 400, 130, 900) +
      win(right + 10, 2900, 130, 1100) +
      win(3300, houseD - 140, 1500, 130) +
      win(6000, houseD - 140, 1500, 130) +
      /* doors */
      swing(doorL, houseD - wall, p.frontDoor, 0, -90) +
      swing(livDoorR, livY, p.door, 180, 90) +
      swing(corrWallL, 3015, p.door, 270, 180) +
      swing(corrWallR, 1615, p.door, 270, 0) +
      swing(corrWallR, 3615, p.door, 270, 0) +
      swing(wcDoorL, wcWallY, REQ.wcDoor, 0, 90) +
      /* the turning circle */
      '<circle cx="' + circleX + '" cy="' + circleY + '" r="' + turn / 2 +
      '" fill="none" stroke="#156c60" stroke-width="30" stroke-dasharray="110 70" />' +
      '<text x="' + circleX + '" y="' + (circleY + 130) + '" text-anchor="middle" font-size="380" fill="#156c60">' +
      turn + "</text>" +
      /* the WC room */
      '<rect x="' + wcX + '" y="' + y0 + '" width="' + p.wcLong + '" height="' + p.wcShort +
      '" fill="none" stroke="#8a5a00" stroke-width="20" stroke-dasharray="80 55" />' +
      '<text x="' + (wcX + 70) + '" y="' + (y0 + p.wcShort - 80) + '" font-size="330" fill="#8a5a00">' +
      p.wcLong + " × " + p.wcShort + "</text>" +
      '<rect x="' + (right - 600) + '" y="' + (y0 + 420) + '" width="380" height="640" rx="120" ' +
      'fill="#9db5a9" stroke="#35544b" stroke-width="18" />' +
      /* the bath, the basin, and the clear floor in front of it */
      '<rect x="' + tubX + '" y="' + tubY + '" width="' + FIXED.tubL + '" height="' + FIXED.tubW +
      '" rx="90" fill="#dfe8e4" stroke="#35544b" stroke-width="22" />' +
      '<rect x="' + (tubX + 95) + '" y="' + (tubY + 80) + '" width="' + (FIXED.tubL - 190) + '" height="' +
      (FIXED.tubW - 160) + '" rx="60" fill="#cfe0da" stroke="#35544b" stroke-width="14" />' +
      '<rect x="' + cfX + '" y="' + cfY + '" width="' + REQ.clearFloor +
      '" height="1220" fill="none" stroke="#8a5a00" stroke-width="22" stroke-dasharray="60 45" />' +
      '<rect x="' + basinX + '" y="' + basinY + '" width="' + FIXED.basinW + '" height="' + FIXED.basinD +
      '" rx="60" fill="#9db5a9" stroke="#35544b" stroke-width="18" />' +
      /* the kitchen counter */
      '<rect x="' + (x0 + 60) + '" y="' + (y0 + 400) + '" width="600" height="2000" fill="#e4e0d6" ' +
      'stroke="#8a8778" stroke-width="18" />' +
      /* the corridor's own width */
      '<g><line x1="' + corrX + '" y1="' + (y0 + 1500) + '" x2="' + corrX2 + '" y2="' + (y0 + 1500) +
      '" stroke="#9c1c1c" stroke-width="22" marker-start="url(#tick)" marker-end="url(#tick)" />' +
      '<text x="' + (corrX + p.corridor / 2) + '" y="' + (y0 + 1420) +
      '" text-anchor="middle" font-size="400" fill="#9c1c1c">' + p.corridor + "</text></g>" +
      /* the entrance */
      '<rect x="' + landingL + '" y="' + houseD + '" width="' + (landingR - landingL) + '" height="' +
      REQ.landing + '" fill="#e8e5dc" stroke="#8a8778" stroke-width="18" />' +
      '<rect x="' + rampL + '" y="' + rampY0 + '" width="' + FIXED.rampW + '" height="' + run +
      '" fill="#dfe4d8" stroke="#8a8778" stroke-width="18" />' +
      '<rect x="' + landingL + '" y="' + rampY1 + '" width="' + (landingR - landingL) + '" height="' +
      REQ.landing + '" fill="#e8e5dc" stroke="#8a8778" stroke-width="18" />' +
      (g.pathH > 0
        ? '<rect x="' + rampL + '" y="' + g.pathY + '" width="' + FIXED.rampW + '" height="' + g.pathH +
          '" fill="#e8e5dc" stroke="#8a8778" stroke-width="18" />'
        : "") +
      rails +
      /* the ramp's own labels */
      '<text x="' + (rampL - 360) + '" y="' + (rampY0 + rampY1) / 2 +
      '" text-anchor="middle" font-size="400" fill="#9c1c1c" transform="rotate(-90 ' + (rampL - 360) + " " +
      (rampY0 + rampY1) / 2 + ')">ramp · 1 in ' + REQ.slope + " · " + nf(run) + " run</text>" +
      '<text x="' + (landingL - 220) + '" y="' + (houseD + 330) +
      '" text-anchor="end" font-size="380" fill="#9c1c1c">step ' + p.step + "</text>" +
      '<text x="' + (landingR + 60) + '" y="' + (houseD + 330) + '" font-size="380" fill="#35544b">' +
      p.frontDoor + " clear</text>" +
      '<text x="' + (landingR + 40) + '" y="' + (houseD + 700) + '" font-size="380" fill="#35544b">' +
      REQ.landing + "</text>" +
      '<text x="' + (landingR + 40) + '" y="' + (rampY1 + REQ.landing - 60) + '" font-size="380" fill="#35544b">' +
      REQ.landing + "</text>" +
      '<text x="' + (g.rampR + 200) + '" y="' + (rampY0 + 700) + '" font-size="380" fill="#202b29">' +
      "handrails both sides</text>" +
      '<text x="' + (g.rampR + 200) + '" y="' + (rampY0 + 1120) + '" font-size="380" fill="#202b29">' +
      FIXED.railHeights.join(" · ") + " mm</text>" +
      '<text x="' + (g.rampR + 200) + '" y="' + (rampY0 + 1540) + '" font-size="380" fill="#202b29">' +
      "above the surface</text>" +
      '<text x="' + (plotL + 120) + '" y="' + (plotFront - 120) + '" font-size="400" fill="#6b6a5e">' +
      "plot edge</text>" +
      '<text x="' + (plotL + 120) + '" y="' + (plotBack + 330) + '" font-size="400" fill="#6b6a5e">' +
      houseW + " × " + houseD + " mm house · plot " + (plotR - plotL) + " × " + (plotFront - plotBack) +
      " mm</text>" +
      "</svg>"
    );
  }

  function section() {
    /* the ramp seen end on: three rails a side, at their real heights */
    var base = 520,
      left = 120,
      right = 520,
      top = 40,
      h = FIXED.railHeights;
    var y = function (mm) {
      return base - mm * 0.42;
    };
    var post = function (x) {
      return (
        '<line x1="' + x + '" y1="' + base + '" x2="' + x + '" y2="' + y(900) + '" stroke="#35544b" stroke-width="9" />'
      );
    };
    var dot = function (x, mm, colour) {
      return '<circle cx="' + x + '" cy="' + y(mm) + '" r="9" fill="' + colour + '" stroke="#202b29" stroke-width="1.5" />';
    };
    var marks = "";
    h.forEach(function (mm, i) {
      var colour = i === 2 ? "#156c60" : "#9c5a00";
      marks += post(left) + post(right) + dot(left, mm, colour) + dot(right, mm, colour);
      marks +=
        '<line x1="' + (right + 20) + '" y1="' + y(mm) + '" x2="' + (right + 70) + '" y2="' + y(mm) +
        '" stroke="#9c1c1c" stroke-width="2" stroke-dasharray="4 3" />' +
        '<text x="' + (right + 76) + '" y="' + (y(mm) + 4) + '" font-size="14" fill="#9c1c1c">' + mm + "</text>";
    });
    return (
      '<svg viewBox="0 0 620 560" role="img" aria-label="The ramp seen end on, 1200 millimetres wide with handrails on both sides at 650, 800 and 900 millimetres.">' +
      '<rect x="' + (left - 30) + '" y="' + base + '" width="' + (right - left + 60) + '" height="26" fill="#dfe4d8" stroke="#35544b" stroke-width="2" />' +
      marks +
      '<line x1="' + (right + 40) + '" y1="' + y(950) + '" x2="' + (right + 40) + '" y2="' + (base + 20) +
      '" stroke="#9c1c1c" stroke-width="2" marker-start="url(#tick)" marker-end="url(#tick)" />' +
      "</svg>"
    );
  }

  function controls(p) {
    var c = function (name, value, min, max, step, unit) {
      return (
        '<span class="TKAdjustableNumber" data-var="' + name + '" data-min="' + min + '" data-max="' + max +
        '" data-step="' + step + '"><noscript>' + value + "</noscript></span>" + (unit || "")
      );
    };
    return (
      '<div class="plan-controls">' +
      "<p><b>Drag the numbers.</b> The plan, its labels and the checks below follow them. " +
      "The step at the front door is " + c("step", p.step, 100, 600, 10, " mm") +
      ", so at 1 in " + REQ.slope + " the ramp runs " +
      '<span id="run-out">' + nf(derive(p).run) + "</span> mm. " +
      "The corridor is " + c("corridor", p.corridor, 700, 1800, 5, " mm") + " clear, " +
      "the doors inside are " + c("door", p.door, 700, 1200, 5, " mm") + ", " +
      "the front door is " + c("frontDoor", p.frontDoor, 800, 1400, 5, " mm") + ", " +
      "the turning circle is " + c("turn", p.turn, 1200, 2100, 5, " mm") + ", " +
      "the WC room is " + c("wcLong", p.wcLong, 1500, 3000, 5, "") + " by " +
      c("wcShort", p.wcShort, 1200, 2400, 5, " mm") + ", " +
      "and the plot has " + c("plotDepth", p.plotDepth, 4000, 14000, 50, " mm") + " in front of the house.</p>" +
      "</div>"
    );
  }

  function checks(p) {
    var g = geom(p);
    var d = derive(p);
    var list = [
      ["corridor", "corridor clear width", p.corridor + " mm", "at least " + REQ.corridor + " mm", p.corridor >= REQ.corridor],
      ["door", "internal door clear width", p.door + " mm", "at least " + REQ.door + " mm", p.door >= REQ.door],
      ["frontDoor", "front door clear width", p.frontDoor + " mm", "at least " + REQ.frontDoor + " mm", p.frontDoor >= REQ.frontDoor],
      ["turn", "turning circle", p.turn + " mm", "at least " + REQ.turn + " mm", p.turn >= REQ.turn],
      ["circleFits", "the circle inside the bathroom", p.turn + " mm in " + g.bathD + " mm", "it has to fit", p.turn <= g.bathD],
      ["wcLong", "WC room, one side", p.wcLong + " mm", "at least " + REQ.wcLong + " mm", p.wcLong >= REQ.wcLong],
      ["wcShort", "WC room, the other side", p.wcShort + " mm", "at least " + REQ.turn + " mm", p.wcShort >= REQ.turn],
      ["ramp", "ramp, landings and path inside the plot", nf(d.foot + FIXED.path) + " mm of " + nf(p.plotDepth) + " mm", "the plot has to hold it", d.foot + FIXED.path <= p.plotDepth],
    ];
    var fails = list.filter(function (r) {
      return !r[4];
    });
    var rows = list
      .map(function (r) {
        return (
          '<tr class="' + (r[4] ? "pass" : "fail") + '" data-check="' + r[0] + '">' +
          "<td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + esc(r[3]) + "</td>" +
          "<td>" + (r[4] ? "pass" : "fail") + "</td></tr>"
        );
      })
      .join("");
    var summary = fails.length
      ? '<p class="check-summary fail">' + fails.length + (fails.length === 1 ? " check fails" : " checks fail") +
        " at these numbers: " + fails.map(function (r) { return r[1]; }).join(", ") + ".</p>"
      : '<p class="check-summary pass">Every check passes at these numbers.</p>';
    return (
      '<div class="plan-checks">' + summary +
      '<table><thead><tr><th scope="col">The number</th><th scope="col">Here</th><th scope="col">The rule</th><th scope="col">State</th></tr></thead>' +
      "<tbody>" + rows + "</tbody></table></div>"
    );
  }

  function table(p) {
    var d = derive(p);
    var fails = checksFailures(p);
    var meets = [
      "A whole house in plan: living across the front, the kitchen behind it, and off the corridor a bedroom with its own WC and a bathroom with a bath in it.",
      "The front door opens into the living room, and the WC sits inside the bedroom at the back, not facing or beside the front door.",
      "An entrance with a " + p.step + " mm step, climbed by a ramp rather than a path: " + nf(d.run) +
        " mm of run at 1 in " + REQ.slope + ", a " + REQ.landing + " mm landing at each end, " + FIXED.rampW +
        " mm wide with handrails on both sides, drawn inside the plot edge. The 1 in 20 figure is the rule for a path and does not apply to this route: it is a ramp, built to the ramp lines instead (ADA 405.2 for the slope, 405.7 for the landings, 505.4 for the rail heights), so no part of it is a step.",
      "Handrails on both sides of the ramp, drawn at " + FIXED.railHeights.join(", ") + " mm above the surface.",
      "A corridor " + p.corridor + " mm clear, with a " + p.door +
        " mm door from the living room into it.",
      "Every door opening " + p.door + " mm clear, measured with the leaf open, and the front door and the WC door at " +
        REQ.frontDoor + " mm.",
      "A " + p.turn + " mm turning circle drawn at full size in the bathroom, with a " + REQ.clearFloor +
        " by 1220 mm clear floor at the basin, and a " + FIXED.tubL + " by " + FIXED.tubW + " mm bath beside them.",
      "A WC room " + p.wcLong + " by " + p.wcShort + " mm, the Indonesian rule's own two dimensions, with a " +
        REQ.wcDoor + " mm door, reached from inside the bedroom.",
    ];
    var misses = [
      "Nothing structural, no services, no site: this is a plan of the requirements, not a design of a building.",
    ];
    var failRow = fails.length
      ? '<tr><td class="q fail">Not met</td><td><ul class="plain">' +
        fails.map(function (r) {
          return "<li>" + esc(r[1] + ": " + r[2] + ", and the rule asks " + r[3]) + "</li>";
        }).join("") +
        "</ul></td></tr>"
      : "";
    var note =
      '<p class="muted">A 600 mm step at this door would need ' + nf(600 * REQ.slope) + " mm of run at 1 in " +
      REQ.slope + ", plus a " + REQ.landing + " mm landing at each end, and the plot has " + nf(p.plotDepth) +
      " mm in front of the house. That is why the example's step is " + p.step + " mm: " + nf(d.run) +
      " mm of run and two landings take " + nf(d.foot) + " mm of it" +
      (d.spare < FIXED.path
        ? ", which is " + nf(FIXED.path - d.spare) + " mm more than the plot has, so at this step the ramp runs past the plot edge"
        : "") +
      ". The step is the first number to fix on a plot, because it decides how much of the garden the ramp will take.</p>";
    return (
      '<table class="plan-table"><thead><tr><th scope="col">The example</th><th scope="col">What it draws</th></tr></thead><tbody>' +
      failRow +
      '<tr><td class="q">Draws</td><td><ul class="plain">' +
      meets.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") +
      "</ul></td></tr>" +
      '<tr><td class="q">Does not draw</td><td><ul class="plain">' +
      misses.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") +
      "</ul></td></tr></tbody></table>" +
      note
    );
  }

  function checksFailures(p) {
    var g = geom(p);
    var d = derive(p);
    var rows = [
      ["corridor", "corridor clear width", p.corridor + " mm", "at least " + REQ.corridor + " mm", p.corridor >= REQ.corridor],
      ["door", "internal door clear width", p.door + " mm", "at least " + REQ.door + " mm", p.door >= REQ.door],
      ["frontDoor", "front door clear width", p.frontDoor + " mm", "at least " + REQ.frontDoor + " mm", p.frontDoor >= REQ.frontDoor],
      ["turn", "turning circle", p.turn + " mm", "at least " + REQ.turn + " mm", p.turn >= REQ.turn],
      ["circleFits", "the circle inside the bathroom", p.turn + " mm in " + g.bathD + " mm", "it has to fit", p.turn <= g.bathD],
      ["wcLong", "WC room, one side", p.wcLong + " mm", "at least " + REQ.wcLong + " mm", p.wcLong >= REQ.wcLong],
      ["wcShort", "WC room, the other side", p.wcShort + " mm", "at least " + REQ.turn + " mm", p.wcShort >= REQ.turn],
      ["ramp", "ramp, landings and path inside the plot", nf(d.foot + FIXED.path) + " mm of " + nf(p.plotDepth) + " mm", "the plot has to hold it", d.foot + FIXED.path <= p.plotDepth],
    ];
    return rows.filter(function (r) { return !r[4]; });
  }

  function elevation(p) {
    var E = root.AMBANG_PLAN3D;
    if (!E) throw new Error("assets/plan-3d.js has to be loaded before the example can be drawn in cutaway");
    return E.elevation(p);
  }

  function figure(p) {
    var g = geom(p);
    return (
      '<figure class="plan">' + plan(p) +
      "<figcaption>The worked example, drawn from the requirements in the list below, with the plot, the ramp and the house at one scale. A single-storey plan of " +
      g.houseW + " by " + g.houseD + " mm on a plot " + (g.plotR - g.plotL) + " by " + (g.plotFront - g.plotBack) +
      " mm: the corridor is drawn at exactly the clear width the requirement asks, the turning circle at its real diameter, and the ramp at the length its own rule asks for: it is a ramp, not a path, so the 1 in 20 path figure does not apply to it and the ramp lines do. It is a plan of the requirements, not a design of a building.</figcaption></figure>" +
      '<figure class="rail-detail">' + section() +
      "<figcaption>The ramp seen end on. The annex asks for two rails, at 650 mm for children and 800 mm for adults; the ADA asks for one between 865 and 965 mm. Both go on, on both sides, so one ramp carries three.</figcaption></figure>" +
      '<figure class="illustration">' + elevation(p) +
      "<figcaption><b>The same house, seen from the front corner.</b> Not an artist's impression: every wall, every opening and every fitting here is the plan's own geometry, projected into a cutaway view, so a wall that moves in the plan moves here too. The two walls nearest you are cut to a plinth so you can see in, and the ramp and its three rails are at their real length and heights. It carries no numbers: the plan above is the one to measure from.</figcaption></figure>"
    );
  }

  function block(p) {
    return figure(p) + table(p) + checks(p);
  }

  root.AMBANG_PLAN = {
    REQ: REQ,
    FIXED: FIXED,
    defaults: defaults,
    derive: derive,
    geom: geom,
    walls: walls,
    rooms: rooms,
    fittings: fittings,
    plan: plan,
    controls: controls,
    figure: figure,
    table: table,
    checks: checks,
    block: block,
  };
})(typeof window !== "undefined" ? window : globalThis);

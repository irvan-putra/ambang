/* plan-3d.js — the same house as the plan, seen from the front corner.
 *
 * Nothing here is drawn by hand and nothing is an illustration: every wall,
 * opening, floor and fitting comes from the lists in plan.js (walls(), rooms(),
 * fittings()) and from geom(), which is the same geometry the plan is drawn
 * from. If a wall moves in the plan it moves here, because it is the same wall.
 *
 * The view is a plain axonometric cutaway: walls cut at waist height so the
 * rooms read from above, the two walls nearest the camera cut lower still, and
 * the ramp and its three rails at their real length and heights. Flat colours,
 * no shading tricks, no texture: it is meant to be read, not to look lived in.
 *
 *   AMBANG_PLAN3D.elevation(p)   the SVG, as a string
 */
(function (root) {
  "use strict";

  var P = root.AMBANG_PLAN;

  /* ---- the camera: 45 degrees round, 30 degrees up ---- */
  var A = Math.SQRT1_2; /* cos 45 */
  var B = Math.SQRT1_2; /* sin 45 */
  var E = (52 * Math.PI) / 180;
  var sinE = Math.sin(E);
  var cosE = Math.cos(E);

  function project(x, y, z) {
    return {
      x: (x - y) * A,
      y: (x + y) * B * sinE - z * cosE,
      d: (x + y) * B * cosE + z * sinE,
    };
  }

  /* ---- colour, shaded by which way a face looks ---- */
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.round(((n >> 16) & 255) * f));
    var g = Math.min(255, Math.round(((n >> 8) & 255) * f));
    var b = Math.min(255, Math.round((n & 255) * f));
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  var WALL = { top: 0.98, south: 0.86, east: 0.68 };
  var WALL_IN = { top: 1.02, south: 0.9, east: 0.72 };

  function elevation(p) {
    var g = P.geom(p);
    var faces = []; /* solids, painted far to near */
    var surfaces = []; /* the ground and the floors, painted before anything stands on them */
    var labels = [];
    var to = surfaces;

    var bx0 = Infinity,
      bx1 = -Infinity,
      by0 = Infinity,
      by1 = -Infinity;

    function face(pts, fill, offFrame) {
      var d = 0;
      var proj = pts.map(function (q) {
        var s = project(q[0], q[1], q[2]);
        d += s.d;
        if (!offFrame) {
          if (s.x < bx0) bx0 = s.x;
          if (s.x > bx1) bx1 = s.x;
          if (s.y < by0) by0 = s.y;
          if (s.y > by1) by1 = s.y;
        }
        return s;
      });
      to.push({ proj: proj, fill: fill, d: d / pts.length });
    }

    /* a box standing on the ground: only the three faces the camera can see */
    function box(x, y, w, h, z0, z1, fill) {
      var was = to;
      to = faces;
      var x1 = x + w,
        y1 = y + h;
      face([[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]], shade(fill, WALL.top));
      face([[x, y1, z0], [x1, y1, z0], [x1, y1, z1], [x, y1, z1]], shade(fill, WALL.south));
      face([[x1, y, z0], [x1, y1, z0], [x1, y1, z1], [x1, y, z1]], shade(fill, WALL.east));
      to = was;
    }

    /* a wall, split along its length so the painter's order stays honest */
    function wall(w) {
      var long = Math.max(w.w, w.h);
      var n = Math.max(1, Math.ceil(long / 900));
      var heights = w.ext
        ? w.side === "south" || w.side === "east"
          ? 260 /* nearest the camera: cut to a plinth so the rooms read */
          : 1500
        : 700;
      var fill = w.ext ? "#4d5855" : "#7f8b86";
      for (var i = 0; i < n; i++) {
        var t0 = i / n,
          t1 = (i + 1) / n;
        var pad = 2;
        if (w.w >= w.h) {
          box(w.x + w.w * t0 - pad, w.y, w.w * (t1 - t0) + pad * 2, w.h, 0, heights, fill);
        } else {
          box(w.x, w.y + w.h * t0 - pad, w.w, w.h * (t1 - t0) + pad * 2, 0, heights, fill);
        }
      }
    }

    /* ---- the ground, then the floors, before anything stands on them ---- */
    face(
      [
        [g.plotL, g.plotBack, 0],
        [g.plotR, g.plotBack, 0],
        [g.plotR, g.plotFront, 0],
        [g.plotL, g.plotFront, 0],
      ],
      "#eef0e6",
      true /* the ground runs off the frame: the house and the ramp set it */
    );
    var order = ["living", "kitchen", "bedroom", "bathroom", "corridor", "wc"];
    var rooms = P.rooms(p);
    order.forEach(function (id) {
      var r = rooms.filter(function (q) {
        return q.id === id;
      })[0];
      if (!r) return;
      face(
        [
          [r.x, r.y, 0],
          [r.x + r.w, r.y, 0],
          [r.x + r.w, r.y + r.h, 0],
          [r.x, r.y + r.h, 0],
        ],
        r.tint || "#f4f1eb"
      );
      /* the label sits in the middle of the room here, not where the plan puts
       * it: the plan's own anchor is chosen to clear its dimensions */
      labels.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, z: 0, text: r.label, size: r.size });
    });

    /* ---- the ramp, its landings and the path, all from geom() ---- */
    var step = p.step;
    var run = g.run;
    var surface = function (y) {
      var t = Math.min(1, Math.max(0, (y - g.rampY0) / run));
      return step * (1 - t);
    };

    /* top landing, at the step height */
    box(g.landingL, g.houseD, g.landingR - g.landingL, REQ(g).landing, 0, step, "#ded9cb");
    /* the ramp itself: a sloped slab */
    face(
      [
        [g.rampL, g.rampY0, step],
        [g.rampR, g.rampY0, step],
        [g.rampR, g.rampY1, 0],
        [g.rampL, g.rampY1, 0],
      ],
      "#e4dfd1"
    );
    face(
      [
        [g.rampL, g.rampY0, 0],
        [g.rampL, g.rampY0, step],
        [g.rampL, g.rampY1, 0],
      ],
      "#cdc9bd"
    );
    face(
      [
        [g.rampR, g.rampY0, 0],
        [g.rampR, g.rampY0, step],
        [g.rampR, g.rampY1, 0],
      ],
      "#c2beb2"
    );
    /* bottom landing and the path to the plot edge */
    face(
      [
        [g.landingL, g.rampY1, 0],
        [g.landingR, g.rampY1, 0],
        [g.landingR, g.rampY1 + REQ(g).landing, 0],
        [g.landingL, g.rampY1 + REQ(g).landing, 0],
      ],
      "#e2ded2"
    );
    if (g.pathH > 0) {
      face(
        [
          [g.rampL, g.pathY, 0],
          [g.rampR, g.pathY, 0],
          [g.rampR, g.pathY + g.pathH, 0],
          [g.rampL, g.pathY + g.pathH, 0],
        ],
        "#e2ded2"
      );
    }

    /* three rails a side, at their real heights above the sloped surface */
    var railHeights = P.FIXED.railHeights;
    to = faces;
    [g.rampL + 40, g.rampR - 100].forEach(function (x) {
      /* the posts, so the rails sit on something and read as a railing */
      [g.rampY0 + 40, g.rampY1 - 60].forEach(function (y) {
        box(x, y, 60, 60, surface(y), surface(y) + 930, "#5a6663");
      });
      railHeights.forEach(function (h) {
        var z0 = surface(g.rampY0) + h;
        var z1 = surface(g.rampY1) + h;
        var top = 28;
        face(
          [
            [x, g.rampY0, z0 + top],
            [x + 60, g.rampY0, z0 + top],
            [x + 60, g.rampY1, z1 + top],
            [x, g.rampY1, z1 + top],
          ],
          "#6d7874"
        );
        face(
          [
            [x, g.rampY0, z0 - top],
            [x + 60, g.rampY0, z0 - top],
            [x + 60, g.rampY0, z0 + top],
            [x, g.rampY0, z0 + top],
          ],
          "#55605c"
        );
        face(
          [
            [x + 60, g.rampY0, z0 - top],
            [x + 60, g.rampY1, z1 - top],
            [x + 60, g.rampY1, z1 + top],
            [x + 60, g.rampY0, z0 + top],
          ],
          "#495450"
        );
      });
    });

    /* ---- the walls and the fittings ---- */
    to = faces;
    P.walls(p).forEach(wall);
    P.fittings(p).forEach(function (f) {
      box(f.x, f.y, f.w, f.h, f.z0, f.z1, f.fill);
    });

    /* ---- paint the surfaces in their own order, then the solids far to near ---- */
    faces.sort(function (a, b) {
      return b.d - a.d;
    });
    faces = surfaces.concat(faces);

    /* ---- fit the drawing: the house and the ramp, with a margin ---- */
    var pad = 420;
    var minX = bx0 - pad,
      maxX = bx1 + pad;
    var minY = by0 - pad,
      maxY = by1 + pad;

    var body = faces
      .map(function (f) {
        return (
          '<polygon points="' +
          f.proj
            .map(function (s) {
              return s.x.toFixed(1) + "," + s.y.toFixed(1);
            })
            .join(" ") +
          '" fill="' +
          f.fill +
          '"/>'
        );
      })
      .join("");

    var text = labels
      .map(function (l) {
        var s = project(l.x, l.y, l.z);
        return (
          '<text x="' + s.x.toFixed(1) + '" y="' + s.y.toFixed(1) + '" text-anchor="middle" font-size="' +
          Math.max(360, l.size * 1.05).toFixed(0) +
          '" fill="#202b29" stroke="#f4f1eb" stroke-width="120" stroke-linejoin="round" paint-order="stroke" font-weight="600">' +
          l.text +
          "</text>"
        );
      })
      .join("");

    var aria =
      "The same house seen from the front corner, cut away at waist height so every room shows: " +
      "the living room across the front with the front door and the ramp, the corridor up the middle, " +
      "the kitchen on one side, the bedroom at the back with its own WC in the far corner, and the bathroom " +
      "off the corridor with the bath, the basin and the turning circle. Every wall, opening and fitting is " +
      "the plan's own geometry, drawn from the same numbers, so the two pictures cannot disagree.";

    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + minX.toFixed(0) + " " + minY.toFixed(0) + " " + (maxX - minX).toFixed(0) + " " +
      (maxY - minY).toFixed(0) + '" role="img" aria-label="' + aria +
      '" font-family="system-ui, sans-serif">' + body + text + "</svg>"
    );
  }

  /* the landing length lives in plan.js's REQ, reached through the plan */
  function REQ(g) {
    return P.REQ;
  }

  root.AMBANG_PLAN3D = { elevation: elevation };
})(typeof window !== "undefined" ? window : globalThis);

/* twin.js — the twin house, drawn from the numbers its own repository writes down.
 *
 * The twin house is a real building from recipe-for-buildings: two plots of 6 by
 * 15 m, one house today, two homes after a split. Its own design recipe has a
 * gate, and the house passed it (47 checks, result/reports/checks-of-the-saved-
 * SketchUp-file.txt). This file draws the parts of it that decide whether a
 * person can live in it as they age, and measures them against the same list the
 * rest of this page is built from.
 *
 * Every number of the house comes from data/twin-house.json, which says for each
 * one the file and line in that repository it was read from. Every rule comes
 * from assets/spec.js, by requirement id, so a rule number exists once on this
 * page and the table cannot drift from the list above it.
 *
 *   AMBANG_TWIN.set(data, spec)   the house's facts, and the list to measure by
 *   AMBANG_TWIN.defaults()        the numbers the house is drawn at
 *   AMBANG_TWIN.derive(p)         what follows from them
 *   AMBANG_TWIN.figure(p)         the section: stair, entrance, doors, ramps
 *   AMBANG_TWIN.checks(p)         every line the house's data answers, pass or fail
 *   AMBANG_TWIN.block(p)          the figure and the table
 *   AMBANG_TWIN.dims(p)           the numbers on the drawing that can be dragged
 */
(function (root) {
  "use strict";

  var DATA = null;
  var SPEC = null;
  var BYID = {};

  function set(data, spec) {
    DATA = data;
    SPEC = spec;
    BYID = {};
    (spec.groups || []).forEach(function (g) {
      (g.items || []).forEach(function (it) {
        BYID[it.id] = it;
      });
    });
  }

  function f(key) {
    var fact = DATA.facts[key];
    if (!fact) throw new Error("no fact " + key + " in data/twin-house.json");
    return fact.value;
  }

  function rule(id) {
    var it = BYID[id];
    if (!it) throw new Error("no requirement " + id + " in assets/spec.js");
    return it;
  }

  function rv(id) {
    return rule(id).value;
  }

  /* a rule as the reader of the table meets it */
  function say(id) {
    var it = rule(id);
    if (it.kind === "min") return "at least " + it.value + " " + (it.unit || "");
    if (it.kind === "max") return it.value + " " + (it.unit || "") + " or less";
    if (it.kind === "ratio") return "1 in " + it.value + " or flatter";
    if (it.kind === "bool") return "a yes";
    return String(it.value);
  }

  var esc = function (s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  };
  var nf = function (n) {
    return new Intl.NumberFormat("en-GB").format(Math.round(n));
  };
  var deg = function (rise, going) {
    return (Math.atan(rise / going) * 180) / Math.PI;
  };

  function defaults() {
    return {
      riser: f("riser"),
      tread: f("tread"),
      entry: f("floorOverCarport"),
      frontDoor: f("frontDoorClear"),
      innerDoor: f("innerDoorClear"),
    };
  }

  function derive(p) {
    var carport = f("floorOverRoad") - f("floorOverCarport");
    var floor = carport + p.entry;
    var landing = rv("ramp-landing");
    return {
      carport: carport,
      floor: floor,
      run: (f("risers") - 1) * p.tread,
      top: f("risers") * p.riser,
      angle: deg(p.riser, p.tread),
      ramp12: p.entry * rv("ramp-slope"),
      ramp10: p.entry * rv("id-ramp-inside"),
      route12: p.entry * rv("ramp-slope") + 2 * landing,
      route10: p.entry * rv("id-ramp-inside") + 2 * landing,
      landing: landing,
    };
  }

  /* ---- the drawing ---- */
  var INK = "#202b29";
  var MU = "#6b6a5e";
  var RED = "#9c1c1c";
  var GREEN = "#156c60";
  var FLOOR_FILL = "#dfe4d8";

  function line(x1, y1, x2, y2, w, colour, dash) {
    return (
      '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + colour + '" stroke-width="' + w + '"' +
      (dash ? ' stroke-dasharray="' + dash + '"' : "") + " />"
    );
  }

  function rect(x, y, w, h, fill, stroke, sw) {
    return (
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
      '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 2) + '"' : "") + " />"
    );
  }

  function text(x, y, size, colour, body, anchor, weight) {
    return (
      '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + colour +
      '" text-anchor="' + (anchor || "start") + '"' + (weight ? ' font-weight="' + weight + '"' : "") +
      ">" + esc(body) + "</text>"
    );
  }

  /* a number the drawing shows and a reader can drag */
  function dim(p, d) {
    return (
      '<text class="dim" data-dim="' + d.name + '" x="' + d.x + '" y="' + d.y +
      '" font-size="' + d.size + '" fill="' + d.fill + '" text-anchor="' + (d.anchor || "start") + '"' +
      (d.rotate ? ' transform="rotate(-90 ' + d.x + " " + d.y + ')"' : "") +
      ">" + esc(d.parts.map(function (q) {
        return q.text !== undefined ? q.text : (q.format === "thousands" ? nf(q.value) : q.value);
      }).join("")) + "</text>"
    );
  }

  function dims(p) {
    var g = derive(p);
    var doorTop = -(g.floor + 2400);
    return [
      { name: "riser", x: -300, y: -p.riser / 2, size: 240, fill: RED, anchor: "end",
        parts: [{ var: "riser", value: p.riser, min: 100, max: 250, step: 1 }] },
      { name: "tread", x: p.tread / 2, y: 300, size: 240, fill: RED, anchor: "middle",
        parts: [{ var: "tread", value: p.tread, min: 200, max: 350, step: 5 }] },
      { name: "entry", x: 940, y: -300, size: 240, fill: RED, anchor: "end",
        parts: [{ var: "entry", value: p.entry, min: 0, max: 400, step: 1 }] },
      { name: "frontDoor", x: p.frontDoor / 2, y: doorTop, size: 240, fill: GREEN, anchor: "middle",
        parts: [{ var: "frontDoor", value: p.frontDoor, min: 700, max: 1100, step: 5 }] },
      { name: "innerDoor", x: 300 + p.frontDoor + p.innerDoor / 2, y: doorTop, size: 240, fill: GREEN, anchor: "middle",
        parts: [{ var: "innerDoor", value: p.innerDoor, min: 700, max: 1100, step: 5 }] },
    ];
  }

  /* the stair, in section: 17 risers and their goings, at the house's own numbers */
  function stairSection(p) {
    var g = derive(p);
    var t = p.tread;
    var r = p.riser;
    var n = f("risers");
    var out = "";
    var pts = [[0, 0]];
    for (var i = 0; i < n - 1; i++) {
      pts.push([i * t, -(i + 1) * r]);
      pts.push([(i + 1) * t, -(i + 1) * r]);
    }
    pts.push([(n - 1) * t, -n * r]);
    out += '<polyline points="' + pts.map(function (q) { return q[0] + "," + q[1]; }).join(" ") +
      '" fill="none" stroke="' + INK + '" stroke-width="24" stroke-linejoin="round" />';
    out += rect(-500, -g.top - 150, (n - 1) * t + 1000, 150, FLOOR_FILL, INK, 3);
    out += line(-500, 0, (n - 1) * t + 500, 0, 8, MU, "40 24");
    out += line(-140, 0, -140, -r, 3, RED);
    out += line(-200, 0, -80, 0, 3, RED);
    out += line(-200, -r, -80, -r, 3, RED);
    out += dim(p, dims(p)[0]);
    out += line(0, 220, t, 220, 3, RED);
    out += line(0, 140, 0, 300, 3, RED);
    out += line(t, 140, t, 300, 3, RED);
    out += dim(p, dims(p)[1]);
    out += text(0, -g.top - 900, 260, INK, "The stair, in section", "start", "600");
    out += text(0, -g.top - 560, 230, MU,
      n + " risers of " + p.riser + " mm, " + nf(g.top) + " mm floor to floor", "start");
    return out;
  }

  /* the two door openings, in elevation, at their clear widths */
  function doorSection(p) {
    var g = derive(p);
    var h = 2100;
    var out = "";
    out += rect(0, -(g.floor + h), p.frontDoor, h, "#f3f0e8", INK, 10);
    out += rect(300 + p.frontDoor, -(g.floor + h), p.innerDoor, h, "#f3f0e8", INK, 10);
    out += line(-300, -g.floor, 900 + p.frontDoor + p.innerDoor, -g.floor, 8, INK);
    var top = -(g.floor + h) - 300;
    var x2 = 300 + p.frontDoor;
    out += line(0, top, p.frontDoor, top, 3, GREEN);
    out += line(0, top - 90, 0, top + 90, 3, GREEN);
    out += line(p.frontDoor, top - 90, p.frontDoor, top + 90, 3, GREEN);
    out += line(x2, top, x2 + p.innerDoor, top, 3, GREEN);
    out += line(x2, top - 90, x2, top + 90, 3, GREEN);
    out += line(x2 + p.innerDoor, top - 90, x2 + p.innerDoor, top + 90, 3, GREEN);
    var d = dims(p);
    out += dim(p, d[3]);
    out += dim(p, d[4]);
    out += text(0, -(g.floor + h) - 900, 260, INK, "The two doors, in elevation", "start", "600");
    out += text(0, -(g.floor + h) - 560, 230, MU, "clear width, with the leaf open", "start");
    return out;
  }

  /* the entrance, in section: ground, carport, and the step up to the floor */
  function entranceSection(p) {
    var g = derive(p);
    var out = "";
    out += line(-300, 0, 3100, 0, 10, INK);
    out += text(-1300, 320, 230, MU, "ground", "start");
    out += rect(0, -g.carport, 1500, 120, FLOOR_FILL, INK, 3);
    out += text(-1300, -120, 230, MU, "carport", "start");
    out += line(1500, -g.carport, 1500, -g.floor, 26, INK);
    out += rect(1500, -g.floor, 1500, 150, FLOOR_FILL, INK, 3);
    out += text(1600, -g.floor - 200, 230, MU, "floor", "start");
    /* the door leaf, standing on the floor, and its lintel */
    out += line(2000, -g.floor, 2000, -(g.floor + 2100), 10, INK);
    out += line(2000, -(g.floor + 2100), 2900, -(g.floor + 2100), 10, INK);
    out += line(2900, -g.floor, 2900, -(g.floor + 2400), 10, INK);
    /* the step, dimensioned beside it */
    out += line(1440, -g.carport, 1440, -g.floor, 3, RED);
    out += line(1380, -g.carport, 1560, -g.carport, 3, RED);
    out += line(1380, -g.floor, 1560, -g.floor, 3, RED);
    out += line(940, -300, 1440, -300, 2, RED);
    out += dim(p, dims(p)[2]);
    out += text(-260, -(g.floor + 2900), 260, INK, "The entrance, in section", "start", "600");
    out += text(-260, -(g.floor + 2560), 230, MU,
      p.entry === 0 ? "no step: the floor is level with the carport" : "a " + p.entry + " mm step at the front door", "start");
    if (p.entry !== 0) {
      out += text(-260, -(g.floor + 2300), 230, MU, "and no ramp", "start");
    }
    return out;
  }

  /* what the step would need if it were ramped instead */
  function rampSection(p) {
    var g = derive(p);
    var out = "";
    var L = g.landing;
    var bars = [
      { y: 1000, run: g.ramp12, total: g.route12, name: "1 in " + rv("ramp-slope") },
      { y: 1700, run: g.ramp10, total: g.route10, name: "1 in " + rv("id-ramp-inside") },
    ];
    out += text(-260, 480, 260, INK, "What the " + p.entry + " mm step would need instead", "start", "600");
    bars.forEach(function (b) {
      out += text(-260, b.y - 120, 230, INK, b.name + ": " + nf(b.total) + " mm along the front", "start");
      out += rect(0, b.y, L, 260, "#e8e4d6", MU, 2);
      out += rect(L, b.y, b.run, 260, "#cfd9cf", MU, 2);
      out += rect(L + b.run, b.y, L, 260, "#e8e4d6", MU, 2);
      out += text(L / 2, b.y + 180, 210, MU, nf(L), "middle");
      out += text(L + b.run / 2, b.y + 180, 210, INK, nf(b.run), "middle");
      out += text(L + b.run + L / 2, b.y + 180, 210, MU, nf(L), "middle");
    });
    var base = 2140;
    out += line(0, base, 0, base + 90, 3, MU);
    out += line(f("setback"), base, f("setback"), base + 90, 3, MU);
    out += line(0, base + 45, f("setback"), base + 45, 3, MU);
    out += text(f("setback") + 140, base + 90, 220, MU, "the setback is " + nf(f("setback")) + " mm deep", "start");
    return out;
  }

  function figure(p) {
    var g = derive(p);
    var w1 = p.frontDoor;
    var w2 = p.innerDoor;
    var stairW = (f("risers") - 1) * p.tread + 2400;
    var stairTop = -(g.top + 1300);
    var doorTop = -(g.floor + 2100 + 1400);
    var rampW = g.route12 + 2600;
    return (
      '<div class="twin-figs">' +
      '<figure class="twin twin-a">' +
      '<svg viewBox="-700 ' + stairTop + " " + stairW + " " + (g.top + 2200) + '" role="img" aria-label="The twin house stair in section: ' +
      f("risers") + " risers of " + p.riser + " mm with " + p.tread + " mm goings." + '">' +
      stairSection(p) + "</svg></figure>" +
      '<figure class="twin twin-b">' +
      '<svg viewBox="-700 ' + doorTop + " " + (w1 + w2 + 3600) + " " + (g.floor + 2100 + 2100) + '" role="img" aria-label="The twin house doors in elevation: ' +
      w1 + " mm clear at the front door and " + w2 + " mm clear at the inner door." + '">' +
      doorSection(p) + "</svg></figure>" +
      '<figure class="twin twin-c">' +
      '<svg viewBox="-1400 -3900 5400 4800" role="img" aria-label="The twin house entrance in section: a ' + p.entry +
      " mm step at the front door and no ramp." + '">' +
      entranceSection(p) + "</svg></figure>" +
      '<figure class="twin twin-d">' +
      '<svg viewBox="-700 300 ' + rampW + ' 2400" role="img" aria-label="The route a ramp would need for the ' + p.entry +
      " mm step: at 1 in 12 " + g.route12 + " mm along the front, at 1 in 10 " + g.route10 + " mm." + '">' +
      rampSection(p) + "</svg></figure>" +
      "</div>"
    );
  }

  /* ---- the table ---- */
  function checks(p) {
    var g = derive(p);
    var narrow = Math.min(p.frontDoor, p.innerDoor);
    return [
      { id: "route-width", got: f("routeWidth"), rule: rv("route-width"), ok: f("routeWidth") >= rv("route-width"), unit: "mm" },
      { id: "id-corridor-1", got: f("routeWidth"), rule: rv("id-corridor-1"), ok: f("routeWidth") >= rv("id-corridor-1"), unit: "mm" },
      { id: "level-vertical", got: p.entry, rule: rv("level-vertical"), ok: p.entry <= rv("level-vertical"), unit: "mm" },
      { id: "entry-step", got: p.entry, rule: 0, ok: p.entry === 0, unit: "mm", bool: true },
      { id: "door-clear", got: narrow, rule: rv("door-clear"), ok: narrow >= rv("door-clear"), unit: "mm" },
      { id: "id-door-other", got: p.innerDoor, rule: rv("id-door-other"), ok: p.innerDoor >= rv("id-door-other"), unit: "mm" },
      { id: "id-door-main", got: p.frontDoor, rule: rv("id-door-main"), ok: p.frontDoor >= rv("id-door-main"), unit: "mm" },
      { id: "stair-riser", got: p.riser, rule: rv("stair-riser"), ok: p.riser <= rv("stair-riser"), unit: "mm" },
      { id: "id-stair-riser", got: p.riser, rule: rv("id-stair-riser"), ok: p.riser >= rv("id-stair-riser") && p.riser <= rv("stair-riser"), unit: "mm" },
      { id: "stair-tread", got: p.tread, rule: rv("stair-tread"), ok: p.tread >= rv("stair-tread"), unit: "mm" },
      { id: "id-stair-tread", got: p.tread, rule: rv("id-stair-tread"), ok: p.tread >= rv("id-stair-tread"), unit: "mm" },
      { id: "id-stair-angle", got: Math.round(g.angle * 10) / 10, rule: rv("id-stair-angle"), ok: g.angle <= rv("id-stair-angle"), unit: "deg" },
      { id: "handrail-height", got: f("handrailHeight"), rule: rv("handrail-height"), ok: f("handrailHeight") >= rv("handrail-height") && f("handrailHeight") <= 965, unit: "mm" },
      { id: "id-stair-handrail", got: f("handrails"), rule: 2, ok: f("handrails") >= 2, unit: "rails" },
      { id: "wc-entrance-storey", got: f("wcOnEntranceStorey") ? 1 : 0, rule: 1, ok: f("wcOnEntranceStorey") === true, unit: "" },
      { id: "ramp-slope", got: p.entry, rule: rv("ramp-slope"), ok: p.entry === 0, unit: "mm", ramp: true },
    ];
  }

  function gotText(r) {
    if (r.bool) return r.got === 0 ? "no step" : "a " + r.got + " mm step";
    if (r.ramp) return r.got === 0 ? "no step to ramp" : "no ramp: a " + r.got + " mm step";
    if (r.id === "id-stair-angle") return r.got + "°";
    if (r.id === "id-stair-handrail") return r.got + " rail" + (r.got === 1 ? "" : "s");
    if (r.id === "wc-entrance-storey") return r.ok ? "a bathroom downstairs" : "none downstairs";
    return nf(r.got) + " " + r.unit;
  }

  function ruleText(r) {
    var it = rule(r.id);
    if (r.id === "id-stair-riser") return "between " + it.value + " and " + rv("stair-riser") + " mm";
    if (r.id === "handrail-height") return "between " + it.value + " and 965 mm";
    if (r.id === "id-stair-handrail") return "two continuous rails, at 650 and 800 mm";
    if (r.id === "entry-step") return "a yes";
    if (r.id === "ramp-slope") return "1 in " + it.value + " or flatter, and a ramp to measure";
    if (r.id === "wc-entrance-storey") return "a yes";
    return say(r.id);
  }

  function table(p) {
    var g = derive(p);
    var rows = checks(p);
    var fails = rows.filter(function (r) { return !r.ok; });
    var body = rows
      .map(function (r) {
        return (
          '<tr class="' + (r.ok ? "pass" : "fail") + '" data-twin-check="' + r.id + '">' +
          "<td>" + esc(rule(r.id).label) + ' <span class="std">' + esc(rule(r.id).source.std) + "</span></td>" +
          '<td data-label="The house">' + esc(gotText(r)) + "</td>" +
          '<td data-label="The rule">' + esc(ruleText(r)) + "</td>" +
          '<td data-label="State">' + (r.ok ? "pass" : "fail") + "</td></tr>"
        );
      })
      .join("");
    var summary =
      '<p class="check-summary fail">' + fails.length + " of these " + rows.length +
      " lines fail at the numbers the house is drawn at. Each row below says which.</p>";
    var ramp =
      '<p class="muted">The step is what decides the rest. At 1 in ' + rv("ramp-slope") + " a rise of " + p.entry +
      " mm needs " + nf(g.ramp12) + " mm of run, and with the " + nf(g.landing) + " mm landing the list asks for at each end, " +
      nf(g.route12) + " mm of route along the front; at 1 in " + rv("id-ramp-inside") + " it is " + nf(g.route10) +
      " mm. The plot is " + nf(f("plotWidth")) + " mm wide and the carport takes the middle of that frontage, so the ramp is a change to the plan, not an addition to it.</p>";
    return (
      '<div class="twin-table">' + summary +
      '<table><thead><tr><th scope="col">The line</th><th scope="col">The house</th><th scope="col">The rule</th><th scope="col">State</th></tr></thead>' +
      "<tbody>" + body + "</tbody></table>" + ramp +
      '<p class="muted">The house answers these ' + rows.length + " lines from its own data. It answers no line about turning circles, clear floor space or reaching, because its drawings do not state them; this page says what the house states and nothing more. Its own README lists six of the fourteen as what an accessible route would need, which is its summary, not this count.</p></div>"
    );
  }

  function block(p) {
    return figure(p) + table(p);
  }

  root.AMBANG_TWIN = {
    set: set,
    defaults: defaults,
    derive: derive,
    figure: figure,
    table: table,
    checks: checks,
    block: block,
    dims: dims,
    facts: function () { return DATA; },
  };
})(typeof window !== "undefined" ? window : this);

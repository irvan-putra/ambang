/* plan-live.js — drag the numbers on the drawing itself.
 *
 * assets/plan.js draws every number that can be dragged as text in the plan, so
 * the page with JavaScript off carries the drawing and its numbers unchanged.
 * With the scripts on, this file lays a Tangle handle over each of those texts,
 * in the same place and at the same size, and hides the text underneath: the
 * number in the drawing is the control, and there is no second copy of it in a
 * paragraph above.
 *
 * The drawing, the cutaway, the table and the checks all come from
 * assets/plan.js, the same file the build uses to write the static page, so
 * nothing here is a second version of the geometry: this only feeds Tangle's
 * numbers into it and puts the result back on the page.
 */
(function () {
  "use strict";

  var P = window.AMBANG_PLAN;
  var box = document.getElementById("plan-box");
  var out = document.getElementById("plan-out");
  if (!P || !box || !out || typeof window.Tangle !== "function") return;

  /* the run is drawn with a thousands separator, as the rest of the page is */
  window.Tangle.formats.thousands = function (value) {
    return new Intl.NumberFormat("en-GB").format(Math.round(value));
  };

  box.className += " plan-live";

  var layer = document.createElement("div");
  layer.className = "plan-dims";
  box.appendChild(layer);

  var units = {};
  var last = null;

  function build(p) {
    layer.innerHTML = "";
    units = {};
    P.dims(p).forEach(function (d) {
      var unit = document.createElement("div");
      unit.className = "plan-dim" + (d.rotate ? " plan-dim-rot" : "");
      d.parts.forEach(function (part) {
        if (part.text !== undefined) {
          var fixed = document.createElement("span");
          fixed.className = "plan-dim-fixed";
          fixed.textContent = part.text;
          unit.appendChild(fixed);
          return;
        }
        var handle = document.createElement("span");
        handle.className = "TKAdjustableNumber";
        handle.setAttribute("data-var", part.var);
        handle.setAttribute("data-min", part.min);
        handle.setAttribute("data-max", part.max);
        handle.setAttribute("data-step", part.step);
        if (part.format) handle.setAttribute("data-format", part.format);
        /* Tangle writes the number into the handle itself, in front of whatever
         * is already there, so the handle starts empty rather than saying it twice */
        unit.appendChild(handle);
      });
      layer.appendChild(unit);
      units[d.name] = unit;
    });
  }

  /* put each handle where the drawing puts that number, at the drawing's size */
  function place(p) {
    var svg = out.querySelector("svg");
    if (!svg) return;
    var fig = svg.parentNode.closest("figure") || box;
    /* the layer has to sit inside the same scroller as the drawing, and paint()
     * rebuilds the drawing, so it is re-attached here each time */
    if (fig !== box && layer.parentNode !== fig) fig.appendChild(layer);
    var boxRect = fig.getBoundingClientRect();
    var scrollLeft = fig.scrollLeft || 0;
    var svgRect = svg.getBoundingClientRect();
    var scale = svgRect.width / svg.viewBox.baseVal.width;
    P.dims(p).forEach(function (d) {
      var unit = units[d.name];
      var text = out.querySelector('text[data-dim="' + d.name + '"]');
      if (!unit || !text) return;
      var r = text.getBoundingClientRect();
      unit.style.left = r.left - boxRect.left + scrollLeft + r.width / 2 + "px";
      unit.style.top = r.top - boxRect.top + r.height / 2 + "px";
      unit.style.fontSize = d.size * scale + "px";
      unit.style.color = d.fill;
    });
  }

  function paint(p) {
    last = p;
    out.innerHTML = P.block(p);
    place(p);
  }

  var model = {
    initialize: function () {
      var d = P.defaults();
      this.step = d.step;
      this.corridor = d.corridor;
      this.door = d.door;
      this.frontDoor = d.frontDoor;
      this.turn = d.turn;
      this.wcLong = d.wcLong;
      this.wcShort = d.wcShort;
      this.plotDepth = d.plotDepth;
      this.run = P.derive(d).run;
    },
    update: function () {
      /* the run follows the step at 1 in 12, and dragging either moves both */
      var want = this.step * P.REQ.slope;
      if (this.run !== want) {
        this.step = Math.round(this.run / P.REQ.slope / 10) * 10;
        this.run = this.step * P.REQ.slope;
      } else {
        this.run = want;
      }
      var p = {
        step: this.step,
        corridor: this.corridor,
        door: this.door,
        frontDoor: this.frontDoor,
        turn: this.turn,
        wcLong: this.wcLong,
        wcShort: this.wcShort,
        plotDepth: this.plotDepth,
      };
      paint(p);
    },
  };

  /* the drawing is measured, not calculated: when the page settles or the
   * column changes width, put every handle back where its number is */
  var queued = false;
  function replace() {
    if (queued || !last) return;
    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      place(last);
    });
  }

  build(P.defaults());
  window.ambangTangle = new window.Tangle(box, model);
  window.addEventListener("load", replace);
  window.addEventListener("resize", replace);
  if (window.ResizeObserver) new window.ResizeObserver(replace).observe(out);
})();

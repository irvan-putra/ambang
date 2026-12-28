/* twin-live.js — the twin house's numbers, draggable where they are drawn.
 *
 * The page with scripts off already carries the figure and the table, written by
 * tools/build-twin.mjs from assets/twin.js. This file adds nothing to the
 * drawing: it lays one Tangle handle over each number the drawing already shows,
 * hides that number's own text, and rebuilds the figure and the table from the
 * same twin.js when one of them moves. So there is one number in one place, and
 * the table cannot disagree with the picture.
 */
(function () {
  "use strict";

  var T = window.AMBANG_TWIN;
  var dataEl = document.getElementById("twin-data");
  var box = document.getElementById("twin-box");
  var out = document.getElementById("twin-out");
  if (!T || !dataEl || !box || !out || typeof window.Tangle !== "function") return;

  var data;
  try {
    data = JSON.parse(dataEl.textContent);
  } catch (e) {
    return;
  }
  if (!window.AMBANG || !window.AMBANG.spec) return;
  T.set(data, window.AMBANG.spec);

  box.className += " twin-live";

  /* the handles are built once, inside the Tangle root, and then moved onto the
   * drawing; paint() replaces the drawing but never these nodes, so the drags
   * keep working after every redraw */
  var host = document.createElement("div");
  host.className = "twin-dims-host";
  box.insertBefore(host, out);

  var units = {};
  var last = null;

  function build(p) {
    units = {};
    T.dims(p).forEach(function (d) {
      var unit = document.createElement("div");
      unit.className = "twin-dim";
      d.parts.forEach(function (part) {
        if (part.text !== undefined) {
          var fixed = document.createElement("span");
          fixed.className = "twin-dim-fixed";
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
        unit.appendChild(handle);
      });
      host.appendChild(unit);
      units[d.name] = unit;
    });
  }

  /* each handle sits exactly over the number the drawing shows, at its size, in
   * whichever of the two figures that number is drawn in */
  function place(p) {
    var svgs = out.querySelectorAll("figure.twin svg");
    T.dims(p).forEach(function (d) {
      var unit = units[d.name];
      if (!unit) return;
      var svg = null;
      var label = null;
      for (var i = 0; i < svgs.length; i++) {
        var t = svgs[i].querySelector('text[data-dim="' + d.name + '"]');
        if (t) {
          svg = svgs[i];
          label = t;
          break;
        }
      }
      if (!label) return;
      var fig = svg.parentNode;
      var layer = fig.querySelector(".twin-dims");
      if (!layer) {
        layer = document.createElement("div");
        layer.className = "twin-dims";
        fig.appendChild(layer);
      }
      if (unit.parentNode !== layer) layer.appendChild(unit);
      var base = fig.getBoundingClientRect();
      var scrollLeft = fig.scrollLeft || 0;
      var scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
      var r = label.getBoundingClientRect();
      var anchor = d.anchor || "start";
      var x = anchor === "end" ? r.right : anchor === "middle" ? r.left + r.width / 2 : r.left;
      unit.style.left = x - base.left + scrollLeft + "px";
      unit.style.top = r.top - base.top + r.height / 2 + "px";
      unit.style.fontSize = d.size * scale + "px";
      unit.style.color = d.fill;
      unit.className = "twin-dim" + (anchor === "end" ? " twin-dim-end" : anchor === "middle" ? " twin-dim-middle" : "");
    });
  }

  function paint(p) {
    last = p;
    out.innerHTML = T.block(p);
    place(p);
  }

  var model = {
    initialize: function () {
      var d = T.defaults();
      this.riser = d.riser;
      this.tread = d.tread;
      this.entry = d.entry;
      this.frontDoor = d.frontDoor;
      this.innerDoor = d.innerDoor;
    },
    update: function () {
      paint({
        riser: this.riser,
        tread: this.tread,
        entry: this.entry,
        frontDoor: this.frontDoor,
        innerDoor: this.innerDoor,
      });
    },
  };

  var queued = false;
  function replace() {
    if (queued || !last) return;
    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      place(last);
    });
  }

  build(T.defaults());
  window.ambangTwinTangle = new window.Tangle(box, model);
  window.addEventListener("load", replace);
  window.addEventListener("resize", replace);
  if (window.ResizeObserver) new window.ResizeObserver(replace).observe(out);
})();

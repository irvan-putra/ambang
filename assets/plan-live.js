/* plan-live.js — drag the numbers in the worked example.
 *
 * The drawing, the table and the checks all come from assets/plan.js, the same
 * file the build uses to write the static page, so nothing here is a second
 * version of the geometry: this only feeds Tangle's numbers into it and puts
 * the result back on the page.
 *
 * With these scripts absent, or with JavaScript off, the page keeps the static
 * example at the same defaults.
 */
(function () {
  "use strict";

  var P = window.AMBANG_PLAN;
  var box = document.getElementById("plan-box");
  var out = document.getElementById("plan-out");
  if (!P || !box || !out || typeof window.Tangle !== "function") return;

  var d = P.defaults();

  var model = {
    initialize: function () {
      this.step = d.step;
      this.corridor = d.corridor;
      this.door = d.door;
      this.frontDoor = d.frontDoor;
      this.turn = d.turn;
      this.wcLong = d.wcLong;
      this.wcShort = d.wcShort;
      this.plotDepth = d.plotDepth;
    },
    update: function () {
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
      var run = document.getElementById("run-out");
      if (run) run.textContent = new Intl.NumberFormat("en-GB").format(P.derive(p).run);
      out.innerHTML = P.block(p);
    },
  };

  window.ambangTangle = new window.Tangle(box, model);
})();

/* The screening form's live half: what is remembered, and what each row says
 * about what you entered.
 *
 * The rows themselves are in the HTML, written at build time by
 * tools/build-screen.mjs, on one page per area. This file is loaded by every
 * one of those pages and by the form's index: on a page with rows it wires the
 * inputs to the browser's storage, and on the index, which has #summary and no
 * rows, it counts the whole list and says where the house stands.
 */
(function () {
  var A = window.AMBANG;
  var state = A.store.get(A.SCREEN_KEY, {});
  var summary = document.getElementById("summary");

  function save() {
    A.store.set(A.SCREEN_KEY, state);
    if (summary) renderSummary();
  }

  function renderSummary() {
    var counts = { pass: 0, fail: 0, unknown: 0, note: 0 };
    A.items().forEach(function (item) {
      var rec = state[item.id] || {};
      counts[A.verdict(item, rec.measured)]++;
    });
    summary.textContent =
      counts.pass +
      " pass, " +
      counts.fail +
      " fail, " +
      counts.unknown +
      " not measured, " +
      counts.note +
      " to record by hand.";
  }

  function paint(wrap, item) {
    var out = wrap.querySelector("[data-verdict]");
    var v = A.verdict(item, (state[item.id] || {}).measured);
    out.textContent =
      v === "pass"
        ? "passes"
        : v === "fail"
          ? "fails"
          : v === "note"
            ? "record by hand"
            : "not measured";
    out.className = v;
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-item]"), function (wrap) {
    var item = A.item(wrap.getAttribute("data-item"));
    var rec = state[item.id] || {};
    var field = document.getElementById("in-" + item.id);

    if (item.kind === "note") {
      field.value = rec.measured || "";
      field.addEventListener("input", function () {
        state[item.id] = { measured: field.value };
        save();
        paint(wrap, item);
      });
    } else if (item.kind === "bool") {
      field.value = rec.measured || "";
      field.addEventListener("change", function () {
        state[item.id] = Object.assign({}, state[item.id], { measured: field.value });
        save();
        paint(wrap, item);
      });
    } else {
      field.value = rec.measured === undefined ? "" : rec.measured;
      field.addEventListener("input", function () {
        state[item.id] = Object.assign({}, state[item.id], {
          measured: field.value === "" ? "" : Number(field.value),
        });
        save();
        paint(wrap, item);
      });
    }

    var fix = document.getElementById("fix-" + item.id);
    if (fix) {
      fix.value = rec.fix || "";
      fix.addEventListener("change", function () {
        state[item.id] = Object.assign({}, state[item.id], { fix: fix.value });
        save();
      });
    }

    paint(wrap, item);
  });


  if (summary) renderSummary();
})();

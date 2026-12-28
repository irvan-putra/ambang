/* Shared helpers: the spec read back, verdicts, and what a browser remembers. */
(function () {
  var A = (window.AMBANG = window.AMBANG || {});

  A.items = function () {
    var out = [];
    A.spec.groups.forEach(function (g) {
      g.items.forEach(function (i) {
        out.push(Object.assign({ group: g.title, groupId: g.id }, i));
      });
    });
    return out;
  };

  A.item = function (id) {
    return A.items().filter(function (i) {
      return i.id === id;
    })[0];
  };

  /* pass, fail, or unknown when nothing has been measured yet */
  A.verdict = function (item, measured) {
    if (item.kind === "note") return "note";
    if (measured === "" || measured === null || measured === undefined)
      return "unknown";
    if (item.kind === "bool") {
      if (measured === "yes") return "pass";
      if (measured === "no") return "fail";
      return "unknown";
    }
    var n = Number(measured);
    if (!isFinite(n)) return "unknown";
    if (item.kind === "min") return n >= item.value ? "pass" : "fail";
    if (item.kind === "max") return n <= item.value ? "pass" : "fail";
    if (item.kind === "ratio") return n >= item.value ? "pass" : "fail";
    return "unknown";
  };

  A.requirement = function (item) {
    if (item.shows) return item.shows;
    if (item.kind === "bool") return "a yes";
    if (item.kind === "note") return "record it";
    if (item.kind === "ratio") return "1 : " + item.value + " or flatter";
    if (item.kind === "min") return item.value + " " + item.unit + " or more";
    if (item.kind === "max") return item.value + " " + item.unit + " or less";
    return String(item.value);
  };

  A.store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        /* a browser with storage off still gets the page, just not the memory */
      }
    },
  };

  A.SCREEN_KEY = "ambang.screen.v1";
  A.JOURNEY_KEY = "ambang.journey.v1";

  A.idr = function (n) {
    if (!isFinite(n)) return "-";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Math.round(n));
  };

  A.num = function (n, digits) {
    if (!isFinite(n)) return "-";
    return new Intl.NumberFormat("en-GB", {
      maximumFractionDigits: digits === undefined ? 2 : digits,
    }).format(n);
  };
})();

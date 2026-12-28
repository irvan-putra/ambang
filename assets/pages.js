/* The shape of the site: three tools, each an index with small pages under it.
 *
 * Every index lists its children with one line each saying what is inside, and
 * that same line opens the child page, so a name is never the only clue and the
 * two can never disagree: both are written from this file by
 * tools/build-index.mjs, and --check fails if a page has drifted from it.
 *
 * A spec page also says which requirements it holds. `take` lists group ids and
 * single item ids from assets/spec.js, in the order they appear on the page, and
 * tools/check.mjs refuses a requirement that lands on no page or on two.
 */
window.AMBANG_PAGES = {
  spec: {
    title: "the spec",
    line: "Every dimension as one line: the requirement, the clause it comes from, and what to measure.",
    children: [
      {
        id: "doors",
        title: "Doors",
        line: "The clear opening of the narrowest door, the force to open an interior door, and whether the doors and halls reach the rooms and the WC.",
        steps: ["door"],
        take: ["doors", "id-door-main", "id-door-other", "id-door-force"],
      },
      {
        id: "ramps",
        title: "Steps, thresholds and ramps",
        line: "The largest step you can take, the ramp its rise needs, and the landing at each end of the run.",
        steps: ["entry-rise"],
        take: ["levels", "id-ramp-inside", "id-ramp-outside", "id-ramp-width", "id-ramp-landing", "id-ramp-handrail"],
      },
      {
        id: "turning",
        title: "Turning and reaching",
        line: "The circle a wheelchair turns in, the clear floor beside a basin or a WC, and the band a switch or a handle has to sit in.",
        steps: ["corridor", "reach-band"],
        take: ["space", "storeys", "id-corridor-1", "id-corridor-2", "id-circulation"],
      },
      {
        id: "stairs",
        title: "The stair",
        line: "The riser, the tread and the handrail, and what to write down about a stair too steep to rebuild.",
        steps: ["stair"],
        take: ["stairs", "stair", "id-stair-riser", "id-stair-handrail", "id-stair-tread", "id-stair-angle"],
      },
      {
        id: "bathroom",
        title: "The bathroom",
        line: "A bathroom on the main floor you can get into, and a WC on the entrance storey.",
        steps: ["turning", "wc-clear"],
        take: ["bathroom", "id-wc-room", "id-wc-door", "id-wc-turn"],
      },
      {
        id: "entrance",
        title: "The entrance",
        line: "The path to the door, how wide it is and how steep, and an entrance with no step at all.",
        steps: ["entry-rise"],
        take: ["approach", "site", "id-selasar"],
      },
      {
        id: "example",
        title: "One house, drawn and checked",
        line: "A house drawn at these numbers, every check shown as a pass or a fail, and every dimension a handle you can drag.",
        steps: [],
        take: [],
      },
      {
        id: "twin",
        title: "The same list on a house that passed its own gate",
        line: "A second building, built to a design recipe that passed its own gate, still failing fourteen of these lines.",
        steps: [],
        take: [],
      },
    ],
  },

  screen: {
    title: "screen a house",
    line: "Take the measurements, then enter them: an empty field stays unknown rather than passing, and every miss gets a fix class.",
    children: [
      {
        id: "steps",
        title: "How to measure, in seven steps",
        line: "Seven drawings for taking the measurements at a viewing, in the order you would do them.",
      },
      {
        id: "tools",
        title: "The tools, and whether you have them",
        line: "What a screening needs: six tools with a retailer's price and a marketplace price, and a box for what you already own.",
      },
      {
        id: "form",
        title: "The form",
        line: "The whole list as a form: enter what you measured, get pass or fail, and give each failure a fix class.",
      },
    ],
  },

  journey: {
    title: "the plan",
    line: "The purchase, the modification and the years after, costed together, with every number yours and the arithmetic shown.",
    children: [
      {
        id: "example",
        title: "A worked example, filled in end to end",
        line: "One house priced all the way through, so you can see the shape of the trade before you type anything.",
      },
      {
        id: "numbers",
        title: "Your own numbers",
        line: "The modification list from the screening, then the purchase, the fees, the upkeep and the rent you no longer pay.",
      },
    ],
  },
};

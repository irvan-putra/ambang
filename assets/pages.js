/* The shape of the site: three tools, each an index with small pages under it,
 * and the form's own index with a page per area under that.
 *
 * Every index lists its children with one line each saying what is inside, and
 * that same line opens the child page, so a name is never the only clue and the
 * two can never disagree: both are written from this file by
 * tools/build-index.mjs, and --check fails if a page has drifted from it.
 *
 * A child may name a `group`, and the index then lists the children under that
 * heading, in the order they appear: the spec's five areas first, then the
 * examples, so a reader does not take a worked example for another area. A child
 * may also set `back`, the words its own page uses for the way up, when the
 * parent's name would be misleading.
 *
 * A page that holds requirements says which ones. `take` lists group ids and
 * single item ids from assets/spec.js, in the order they appear on the page, and
 * tools/check.mjs refuses a requirement that lands on no page or on two. A form
 * area names the spec page it is the form of (`area`), so the form's rows are
 * that page's requirements in that page's order, from the one list.
 */
window.AMBANG_PAGES = {
  spec: {
    title: "the spec",
    line: "Every dimension as one line: the requirement, the clause it comes from, and what to measure.",
    children: [
      {
        id: "doors",
        group: "What you measure, in the order you walk a house",
        title: "Doors",
        line: "The clear opening of the narrowest door, the force to open an interior door, and whether the doors and halls reach the rooms and the WC.",
        steps: ["door"],
        take: ["doors", "id-door-main", "id-door-other", "id-door-force"],
      },
      {
        id: "ramps",
        group: "What you measure, in the order you walk a house",
        title: "Steps, thresholds and ramps",
        line: "The largest step you can take, the ramp its rise needs, and the landing at each end of the run.",
        steps: ["entry-rise"],
        take: ["levels", "id-ramp-inside", "id-ramp-outside", "id-ramp-width", "id-ramp-landing", "id-ramp-handrail"],
      },
      {
        id: "turning",
        group: "What you measure, in the order you walk a house",
        title: "Turning and reaching",
        line: "The circle a wheelchair turns in, the clear floor beside a basin or a WC, and the band a switch or a handle has to sit in.",
        steps: ["corridor", "reach-band"],
        take: ["space", "storeys", "id-corridor-1", "id-corridor-2", "id-circulation"],
      },
      {
        id: "stairs",
        group: "What you measure, in the order you walk a house",
        title: "The stair",
        line: "The riser, the tread and the handrail, and what to write down about a stair too steep to rebuild.",
        steps: ["stair"],
        take: ["stairs", "stair", "id-stair-riser", "id-stair-handrail", "id-stair-tread", "id-stair-angle"],
      },
      {
        id: "bathroom",
        group: "What you measure, in the order you walk a house",
        title: "The bathroom",
        line: "A bathroom on the main floor you can get into, and a WC on the entrance storey.",
        steps: ["turning", "wc-clear"],
        take: ["bathroom", "id-wc-room", "id-wc-door", "id-wc-turn"],
      },
      {
        id: "entrance",
        group: "What you measure, in the order you walk a house",
        title: "The entrance",
        line: "The path to the door, how wide it is and how steep, and an entrance with no step at all.",
        steps: ["entry-rise"],
        take: ["approach", "site", "id-selasar"],
      },
      {
        id: "example",
        group: "Examples",
        back: "the examples",
        title: "One house, drawn and checked",
        line: "One house drawn at these numbers and checked against every requirement, each check shown as a pass or a fail.",
        steps: [],
        take: [],
      },
      {
        id: "twin",
        group: "Examples",
        back: "the examples",
        title: "The same list on a house that passed its own gate",
        line: "The twin house from recipe-for-buildings, which passed its own design check and still fails fourteen of these lines.",
        steps: [],
        take: [],
      },
      {
        id: "gate",
        group: "Examples",
        back: "the examples",
        title: "What that gate could not see",
        line: "Three things that house got wrong after its own checks had passed: the frame after the rooms, the inspectors, and the beds.",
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
        back: "the form",
        line: "The whole list as a form, one page per area, 45 rows: enter what you measured, get pass or fail, and give each failure a fix class.",
        children: [
          {
            id: "entrance",
            title: "The entrance",
            line: "The path to the door, how wide it is and how steep, and an entrance with no step at all: seven rows.",
            area: "entrance",
          },
          {
            id: "doors",
            title: "The doors",
            line: "The clear opening, the force, and whether the doors and halls reach the rooms and the WC: six rows.",
            area: "doors",
          },
          {
            id: "ramps",
            title: "Steps, thresholds and ramps",
            line: "The step, the bevel, the ramp and its landings, and the five Indonesian ramp lines: ten rows.",
            area: "ramps",
          },
          {
            id: "turning",
            title: "Turning and reaching",
            line: "The turning circle, the clear floor, the two reach limits, the carpet, the storeys, and the Indonesian corridor and circulation lines: nine rows.",
            area: "turning",
          },
          {
            id: "stairs",
            title: "The stair",
            line: "The riser, the tread, the handrail, the stair to write down, and the four Indonesian stair lines: eight rows.",
            area: "stairs",
          },
          {
            id: "bathroom",
            title: "The bathroom",
            line: "The bathroom on the main floor, the WC on the entrance storey, and the three Indonesian toilet-room lines: five rows.",
            area: "bathroom",
          },
        ],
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

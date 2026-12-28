/* The specification, as data.
 *
 * Every entry is one measurement a house either passes or does not, with the
 * clause it comes from and the standard it belongs to. The numbers are the
 * standards' own; nothing here is rounded to a nicer figure.
 *
 * Which country's rules these are matters. The dimensional numbers below are
 * the 2010 ADA Standards, a United States standard for public accommodation and
 * commercial facilities; the visitability entries are a policy model, and the
 * entrance-storey entries are England's Approved Document M. No country
 * requires any of this of a single private house, and Indonesia's own
 * dimensional requirements sit in the annexes of Permen PUPR 14/2017, which
 * this version does not carry. A house built to these numbers is built to a
 * stricter spec than any law asks of it, and to a spec written somewhere else.
 */
window.AMBANG = window.AMBANG || {};
window.AMBANG.spec = {
  version: "2026-12-28",
  basis: [
    {
      id: "ada",
      name: "2010 ADA Standards for Accessible Design",
      country: "United States",
      applies:
        "Places of public accommodation and commercial facilities. Not private houses.",
      url: "https://www.access-board.gov/ada/",
    },
    {
      id: "visitability",
      name: "Visitability, the three-feature minimum",
      country: "Policy model, no jurisdiction",
      applies:
        "New build, as a local ordinance. The floor below which a wheelchair visitor cannot enter.",
      url: "https://ncil.org/visitability/about-visitability/",
    },
    {
      id: "adm",
      name: "Approved Document M, volume 1 (dwellings), M4(1)",
      country: "England",
      applies:
        "New dwellings: a WC on the entrance storey, and doors and halls to reach it.",
      url: "https://assets.publishing.service.gov.uk/media/5a7f8a82ed915d74e622b17b/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf",
    },
    {
      id: "iso",
      name: "ISO 21542:2021",
      country: "International",
      applies:
        "The reference standard. Its dimensional clauses are not reproduced here, because this version did not read them.",
      url: "https://www.iso.org/standard/71860.html",
    },
  ],
  groups: [
    {
      id: "approach",
      title: "Getting to the door",
      items: [
        {
          id: "route-width",
          label: "Clear width of the path to the door",
          kind: "min",
          value: 915,
          unit: "mm",
          ask: "The narrowest clear width on the way in, in millimetres. A shoe rack makes a corridor narrower than the corridor.",
          source: {
            std: "ADA 2010",
            clause: "403.5.1",
            url: "https://www.access-board.gov/ada/chapter/ch04/",
          },
        },
        {
          id: "route-slope",
          label: "Running slope of that path",
          kind: "ratio",
          value: 20,
          unit: "1 : N",
          ask: "Enter N: a path that rises 1 unit in 20 is 20. Anything steeper is a ramp.",
          source: {
            std: "ADA 2010",
            clause: "403.3",
            url: "https://www.access-board.gov/ada/chapter/ch04/",
          },
        },
        {
          id: "route-cross",
          label: "Cross slope of that path",
          kind: "ratio",
          value: 48,
          unit: "1 : N",
          ask: "Enter N for the slope across the direction of travel, which is what tips a wheelchair towards the drain.",
          source: {
            std: "ADA 2010",
            clause: "403.3",
            url: "https://www.access-board.gov/ada/chapter/ch04/",
          },
        },
        {
          id: "entry-step",
          label: "An entrance with no step at all",
          kind: "bool",
          ask: "Can someone in a wheelchair get in without a threshold, a step or a lip at any entrance?",
          source: {
            std: "Visitability",
            clause: "Feature 1",
            url: "https://ncil.org/visitability/about-visitability/",
          },
        },
      ],
    },
    {
      id: "doors",
      title: "Doors",
      items: [
        {
          id: "door-clear",
          label: "Clear opening of the narrowest door",
          kind: "min",
          value: 815,
          unit: "mm",
          ask: "Measured with the door open 90 degrees, from the face of the door to the stop. A 900 mm frame is not an 815 mm opening once the leaf is in it.",
          source: {
            std: "ADA 2010",
            clause: "404.2.3",
            url: "https://www.access-board.gov/ada/chapter/ch04/",
          },
        },
        {
          id: "door-hall",
          label: "Doors and halls wide enough to reach the rooms and the WC",
          kind: "bool",
          ask: "Walk the route from the entrance to the main rooms and the WC. Does every door and hall on it take the 815 mm opening without a pinch point?",
          source: {
            std: "Approved Document M",
            clause: "M4(1), 1.15 to 1.17",
            url: "https://assets.publishing.service.gov.uk/media/5a7f8a82ed915d74e622b17b/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf",
          },
        },
      ],
    },
    {
      id: "levels",
      title: "Steps, thresholds and ramps",
      items: [
        {
          id: "level-vertical",
          label: "Largest vertical change in level",
          kind: "max",
          value: 6.4,
          unit: "mm",
          ask: "A lip up to a quarter inch may be vertical. Measure the worst one on the route.",
          source: {
            std: "ADA 2010",
            clause: "303.2",
            url: "https://www.access-board.gov/ada/chapter/ch03/",
          },
        },
        {
          id: "level-bevel",
          label: "Largest change in level that is bevelled",
          kind: "max",
          value: 13,
          unit: "mm",
          ask: "Above a quarter inch, up to half an inch, the edge has to be bevelled no steeper than 1:2. Above 13 mm it needs a ramp.",
          source: {
            std: "ADA 2010",
            clause: "303.3",
            url: "https://www.access-board.gov/ada/chapter/ch03/",
          },
        },
        {
          id: "ramp-slope",
          label: "Steepest ramp on the route",
          kind: "ratio",
          value: 12,
          unit: "1 : N",
          ask: "Enter N. A 1:12 ramp needs 7.2 m of run for a 600 mm step, which is why the ramp is usually the expensive part.",
          source: {
            std: "ADA 2010",
            clause: "405.2",
            url: "https://www.access-board.gov/ada/chapter/ch04/",
          },
        },
        {
          id: "ramp-rise",
          label: "Rise of a single ramp run",
          kind: "max",
          value: 760,
          unit: "mm",
          ask: "A run may not rise more than 760 mm without a landing.",
          source: {
            std: "ADA 2010",
            clause: "405.6",
            url: "https://www.access-board.gov/ada/chapter/ch04/",
          },
        },
        {
          id: "ramp-landing",
          label: "Landing at the top and bottom of a ramp",
          kind: "min",
          value: 1525,
          unit: "mm",
          ask: "Level landing length in the direction of travel.",
          source: {
            std: "ADA 2010",
            clause: "405.7",
            url: "https://www.access-board.gov/ada/chapter/ch04/",
          },
        },
      ],
    },
    {
      id: "space",
      title: "Turning, standing and reaching",
      items: [
        {
          id: "turning-space",
          label: "Turning circle",
          kind: "min",
          value: 1525,
          unit: "mm",
          ask: "The diameter of clear floor you can turn a wheelchair in. In practice the bathroom floor in front of the basin is where a house fails this.",
          source: {
            std: "ADA 2010",
            clause: "304.3.1",
            url: "https://www.access-board.gov/ada/chapter/ch03/",
          },
        },
        {
          id: "clear-floor",
          label: "Clear floor space at the basin, WC, counter or wardrobe",
          kind: "min",
          value: 760,
          unit: "mm",
          ask: "The short side of the clear rectangle, 760 by 1220 mm. Enter the short side, and note the long side if it is tight.",
          source: {
            std: "ADA 2010",
            clause: "305.3",
            url: "https://www.access-board.gov/ada/chapter/ch03/",
          },
        },
        {
          id: "reach-high",
          label: "Highest switch, socket or handle that matters",
          kind: "max",
          value: 1220,
          unit: "mm",
          ask: "Height above the floor of the highest control you would need daily.",
          source: {
            std: "ADA 2010",
            clause: "308.2.1",
            url: "https://www.access-board.gov/ada/chapter/ch03/",
          },
        },
        {
          id: "reach-low",
          label: "Lowest switch, socket or handle that matters",
          kind: "min",
          value: 380,
          unit: "mm",
          ask: "Height above the floor of the lowest one.",
          source: {
            std: "ADA 2010",
            clause: "308.2.1",
            url: "https://www.access-board.gov/ada/chapter/ch03/",
          },
        },
        {
          id: "carpet",
          label: "Carpet pile height",
          kind: "max",
          value: 13,
          unit: "mm",
          ask: "Measured to the backing. Soft padding under it is what raises the force needed to roll.",
          source: {
            std: "ADA 2010",
            clause: "302.2",
            url: "https://www.access-board.gov/ada/chapter/ch03/",
          },
        },
      ],
    },
    {
      id: "bathroom",
      title: "The bathroom",
      items: [
        {
          id: "wc-main-floor",
          label: "A bathroom on the main floor you can get into in a wheelchair",
          kind: "bool",
          ask: "Not a powder room you cannot turn in: a WC you can enter, close the door behind you and turn in.",
          source: {
            std: "Visitability",
            clause: "Feature 3",
            url: "https://ncil.org/visitability/about-visitability/",
          },
        },
        {
          id: "wc-entrance-storey",
          label: "A WC on the entrance storey",
          kind: "bool",
          ask: "England's M4(1) asks for a room containing a WC on the storey you enter on, with clear space to reach it.",
          source: {
            std: "Approved Document M",
            clause: "M4(1), 1.17",
            url: "https://assets.publishing.service.gov.uk/media/5a7f8a82ed915d74e622b17b/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf",
          },
        },
      ],
    },
    {
      id: "record",
      title: "Things to write down, not score",
      items: [
        {
          id: "storeys",
          label: "Storeys, and whether a lift could go in later",
          kind: "note",
          ask: "Where a shaft would go, and what it would cost in floor area.",
        },
        {
          id: "stair",
          label: "Riser and tread of the main stair",
          kind: "note",
          ask: "A stair too steep to rebuild is a house you cannot adapt. Note the riser and tread, and whether it could be replaced.",
        },
        {
          id: "site",
          label: "Slope, access from the road, plot width, flood level",
          kind: "note",
          ask: "The four things a modification cannot change. Record them first: they eliminate most candidates.",
        },
      ],
    },
  ],
};

/* The seven step drawings, in one place.
 *
 * They are on the screening pages, where a reader takes the measurements, and
 * the same drawing stands beside the requirements it measures on its own spec
 * page: two placements, one drawing, so the picture and the page cannot say
 * different things. Each entry carries the drawing itself, its caption and the
 * spec page it belongs to.
 *
 * assets/steps.js is data, not script: the two builders (tools/build-steps.mjs
 * for the seven in order, tools/build-spec.mjs for the one on each page) read it
 * and write the figures into the HTML, so they read with JavaScript off.
 */
window.AMBANG_STEPS = [
  {
    id: "door",
    n: 1,
    page: "doors",
    aria: "Step one: a door in plan, its leaf open at ninety degrees, with a dimension across the clear opening.",
    caption: "<b>Step 1.</b> Open the door 90 degrees and measure from the face of the leaf to the stop, not the frame. This is the number that fails first in most houses.",
    svg: "<svg viewBox=\"0 0 240 150\" role=\"img\" aria-label=\"Step one: a door in plan, its leaf open at ninety degrees, with a dimension across the clear opening.\" font-family=\"system-ui, sans-serif\">\n            <rect x=\"0\" y=\"0\" width=\"240\" height=\"150\" fill=\"#fffdf8\" />\n            <rect x=\"30\" y=\"30\" width=\"40\" height=\"14\" fill=\"#202b29\" />\n            <rect x=\"170\" y=\"30\" width=\"40\" height=\"14\" fill=\"#202b29\" />\n            <line x1=\"70\" y1=\"37\" x2=\"70\" y2=\"120\" stroke=\"#156c60\" stroke-width=\"7.5\" />\n            <path d=\"M70,120 A50,50 0 0 1 120,70\" stroke=\"#156c60\" stroke-width=\"3.0\" fill=\"none\" stroke-dasharray=\"6 4\" />\n            <line x1=\"70\" y1=\"128\" x2=\"170\" y2=\"128\" stroke=\"#9c1c1c\" stroke-width=\"3.0\" marker-start=\"url(#a1)\" marker-end=\"url(#a1)\" />\n            <text x=\"120\" y=\"144\" text-anchor=\"middle\" font-size=\"11\" fill=\"#9c1c1c\">the clear opening</text>\n          </svg>",
  },
  {
    id: "corridor",
    n: 2,
    page: "route",
    aria: "Step two: a corridor in plan with two walls and a dimension across its narrowest point.",
    caption: "<b>Step 2.</b> Walk the route and measure where it is tightest, furniture included. A corridor is as wide as the thing standing in it.",
    svg: "<svg viewBox=\"0 0 240 150\" role=\"img\" aria-label=\"Step two: a corridor in plan with two walls and a dimension across its narrowest point.\" font-family=\"system-ui, sans-serif\">\n            <rect x=\"0\" y=\"0\" width=\"240\" height=\"150\" fill=\"#fffdf8\" />\n            <rect x=\"0\" y=\"40\" width=\"240\" height=\"14\" fill=\"#202b29\" />\n            <rect x=\"0\" y=\"110\" width=\"240\" height=\"14\" fill=\"#202b29\" />\n            <rect x=\"150\" y=\"54\" width=\"26\" height=\"20\" fill=\"#9db5a9\" />\n            <line x1=\"120\" y1=\"54\" x2=\"120\" y2=\"110\" stroke=\"#9c1c1c\" stroke-width=\"3.0\" marker-start=\"url(#a1)\" marker-end=\"url(#a1)\" />\n            <text x=\"120\" y=\"90\" text-anchor=\"middle\" font-size=\"11\" fill=\"#9c1c1c\">narrowest point</text>\n            <text x=\"163\" y=\"70\" font-size=\"10\" fill=\"#47605a\">shoe rack</text>\n          </svg>",
  },
  {
    id: "entry-rise",
    n: 3,
    page: "entrance",
    aria: "Step three: a section through a step and a ramp, with the rise and the run marked.",
    caption: "<b>Step 3.</b> Measure the rise at every entrance. A 1 in 12 ramp needs twelve times the rise in length, which is the number that decides whether the house can be adapted at all.",
    svg: "<svg viewBox=\"0 0 240 150\" role=\"img\" aria-label=\"Step three: a section through a step and a ramp, with the rise and the run marked.\" font-family=\"system-ui, sans-serif\">\n            <rect x=\"0\" y=\"0\" width=\"240\" height=\"150\" fill=\"#fffdf8\" />\n            <rect x=\"0\" y=\"110\" width=\"240\" height=\"40\" fill=\"#f4f1eb\" />\n            <rect x=\"120\" y=\"70\" width=\"120\" height=\"40\" fill=\"#f4f1eb\" />\n            <line x1=\"0\" y1=\"110\" x2=\"120\" y2=\"110\" stroke=\"#202b29\" stroke-width=\"3.0\" />\n            <line x1=\"120\" y1=\"70\" x2=\"240\" y2=\"70\" stroke=\"#202b29\" stroke-width=\"3.0\" />\n            <line x1=\"120\" y1=\"70\" x2=\"120\" y2=\"110\" stroke=\"#9c1c1c\" stroke-width=\"3.0\" marker-start=\"url(#a1)\" marker-end=\"url(#a1)\" />\n            <text x=\"126\" y=\"94\" font-size=\"10\" fill=\"#9c1c1c\">rise</text>\n            <line x1=\"20\" y1=\"122\" x2=\"120\" y2=\"122\" stroke=\"#156c60\" stroke-width=\"3.0\" marker-start=\"url(#a1)\" marker-end=\"url(#a1)\" />\n            <text x=\"70\" y=\"136\" text-anchor=\"middle\" font-size=\"10\" fill=\"#156c60\">run = 12 × rise</text>\n          </svg>",
  },
  {
    id: "turning",
    n: 4,
    page: "bathroom",
    aria: "Step four: a bathroom in plan with a dashed circle of the required turning diameter inside it.",
    caption: "<b>Step 4.</b> In the bathroom, clear the floor in your head and see whether the turning circle fits. This is where a house usually fails, and where the fix is most expensive.",
    svg: "<svg viewBox=\"0 0 240 150\" role=\"img\" aria-label=\"Step four: a bathroom in plan with a dashed circle of the required turning diameter inside it.\" font-family=\"system-ui, sans-serif\">\n            <rect x=\"0\" y=\"0\" width=\"240\" height=\"150\" fill=\"#fffdf8\" />\n            <rect x=\"30\" y=\"20\" width=\"180\" height=\"110\" fill=\"#f4f1eb\" stroke=\"#202b29\" stroke-width=\"3.0\" />\n            <circle cx=\"120\" cy=\"75\" r=\"50\" fill=\"none\" stroke=\"#156c60\" stroke-width=\"3.0\" stroke-dasharray=\"6 4\" />\n            <text x=\"120\" y=\"70\" text-anchor=\"middle\" font-size=\"11\" fill=\"#156c60\">turning circle</text>\n            <text x=\"120\" y=\"86\" text-anchor=\"middle\" font-size=\"10\" fill=\"#5c6b66\">1525 mm across</text>\n          </svg>",
  },
  {
    id: "wc-clear",
    n: 5,
    page: "bathroom",
    aria: "Step five: a bathroom in plan with the WC, the clear floor beside it and the grab bar on the wall behind.",
    caption: "<b>Step 5.</b> In the bathroom, look for the clear floor beside the WC and the wall a grab bar would go on. A bar on the wrong wall is money spent on nothing.",
    svg: "<svg viewBox=\"0 0 240 150\" role=\"img\" aria-label=\"Step five: a bathroom in plan with the WC, the clear floor beside it and the grab bar on the wall behind.\" font-family=\"system-ui, sans-serif\">\n            <rect x=\"0\" y=\"0\" width=\"240\" height=\"150\" fill=\"#fffdf8\" />\n            <rect x=\"20\" y=\"14\" width=\"200\" height=\"122\" fill=\"#f4f1eb\" stroke=\"#202b29\" stroke-width=\"3.0\" />\n            <rect x=\"150\" y=\"30\" width=\"46\" height=\"30\" fill=\"#9db5a9\" />\n            <text x=\"173\" y=\"50\" text-anchor=\"middle\" font-size=\"10\" fill=\"#202b29\">WC</text>\n            <rect x=\"70\" y=\"30\" width=\"60\" height=\"95\" fill=\"none\" stroke=\"#8a5a00\" stroke-width=\"2.2\" stroke-dasharray=\"5 3\" />\n            <text x=\"100\" y=\"80\" text-anchor=\"middle\" font-size=\"10\" fill=\"#8a5a00\">760 × 1220</text>\n            <line x1=\"150\" y1=\"72\" x2=\"196\" y2=\"72\" stroke=\"#156c60\" stroke-width=\"9.0\" />\n            <text x=\"173\" y=\"88\" text-anchor=\"middle\" font-size=\"10\" fill=\"#156c60\">grab bar</text>\n          </svg>",
  },
  {
    id: "reach-band",
    n: 6,
    page: "route",
    aria: "Step six: a wall elevation with a switch and a socket, and a band from 380 to 1220 millimetres marked as the reach range.",
    caption: "<b>Step 6.</b> Measure the highest switch you would use daily and the lowest socket. Both have to sit inside the reach band, which is the same 380 to 1220 mm for everyone who is not standing.",
    svg: "<svg viewBox=\"0 0 240 150\" role=\"img\" aria-label=\"Step six: a wall elevation with a switch and a socket, and a band from 380 to 1220 millimetres marked as the reach range.\" font-family=\"system-ui, sans-serif\">\n            <rect x=\"0\" y=\"0\" width=\"240\" height=\"150\" fill=\"#fffdf8\" />\n            <rect x=\"40\" y=\"10\" width=\"160\" height=\"130\" fill=\"#f4f1eb\" stroke=\"#202b29\" stroke-width=\"3.0\" />\n            <rect x=\"90\" y=\"58\" width=\"14\" height=\"14\" fill=\"#202b29\" />\n            <rect x=\"140\" y=\"92\" width=\"14\" height=\"14\" fill=\"#202b29\" />\n            <line x1=\"60\" y1=\"28\" x2=\"60\" y2=\"118\" stroke=\"#156c60\" stroke-width=\"3.0\" marker-start=\"url(#a1)\" marker-end=\"url(#a1)\" />\n            <text x=\"66\" y=\"30\" font-size=\"10\" fill=\"#156c60\">1220</text>\n            <text x=\"66\" y=\"118\" font-size=\"10\" fill=\"#156c60\">380</text>\n          </svg>",
  },
  {
    id: "stair",
    n: 7,
    page: "stairs",
    aria: "Step seven: a stair in section, with the riser and the tread marked.",
    caption: "<b>Step 7.</b> Measure one riser and one tread on the main stair. A stair too steep to rebuild is a house you cannot adapt, and this is the cheapest number to take that tells you.",
    svg: "<svg viewBox=\"0 0 240 150\" role=\"img\" aria-label=\"Step seven: a stair in section, with the riser and the tread marked.\" font-family=\"system-ui, sans-serif\">\n            <rect x=\"0\" y=\"0\" width=\"240\" height=\"150\" fill=\"#fffdf8\" />\n            <path d=\"M20,130 L20,105 L70,105 L70,80 L120,80 L120,55 L170,55 L170,30 L220,30\" fill=\"none\" stroke=\"#202b29\" stroke-width=\"4.5\" />\n            <line x1=\"70\" y1=\"80\" x2=\"70\" y2=\"105\" stroke=\"#9c1c1c\" stroke-width=\"3.0\" marker-start=\"url(#a1)\" marker-end=\"url(#a1)\" />\n            <text x=\"76\" y=\"98\" font-size=\"10\" fill=\"#9c1c1c\">riser</text>\n            <line x1=\"70\" y1=\"112\" x2=\"120\" y2=\"112\" stroke=\"#156c60\" stroke-width=\"3.0\" marker-start=\"url(#a1)\" marker-end=\"url(#a1)\" />\n            <text x=\"95\" y=\"126\" text-anchor=\"middle\" font-size=\"10\" fill=\"#156c60\">tread</text>\n          </svg>",
  },
];

/* the arrowheads the drawings use, once per page */
window.AMBANG_STEPS_DEFS = "<svg width=\"0\" height=\"0\" aria-hidden=\"true\" focusable=\"false\"><defs><marker id=\"a1\" viewBox=\"0 0 8 8\" refX=\"4\" refY=\"4\" markerWidth=\"6\" markerHeight=\"6\" orient=\"auto\"><path d=\"M4,0 L4,8 M0,4 L8,4\" stroke=\"#9c1c1c\" stroke-width=\"1.2\" fill=\"none\" /></marker></defs></svg>";

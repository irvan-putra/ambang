# ambang

*Ambang* means a threshold: the beam across a doorway, the sill you step over. The
name is about the step across, not the house.

This project starts from a question about a house you can still live in when you
are old. The three parts of it, in the order they came up:

- **Universal design is the thing you have to specify.** Not a wish for a
  friendly builder later, and not a grab bar bolted on at the end: the widths,
  the thresholds, the turning circles, the reach ranges, the door and shower and
  kitchen and stair dimensions that decide whether a person can keep living in a
  place as they age. Specified up front, they cost a plan. Added afterwards, they
  cost a renovation, or the house.
- **The houses on the market have to be screened against it.** Most of what is
  for sale was not built to that spec and cannot be made to meet it at any sane
  price. Some of it can be modified into it. Telling those apart, before the
  purchase rather than after, is the practical work.
- **There has to be a financial plan that gets you there.** The purchase, the
  modification, and the years of living in it, costed together, because a house
  that needs a renovation you cannot afford is not a house you can grow old in.

## What is here

Three static pages, no build step and no backend. Open `index.html` in a
browser, or read it on GitHub Pages.

- **`spec/`** - the specification as data, one line per measurement, each with
  the clause it comes from and a link to it. The source is `assets/spec.js`.
  Above the list is a worked example: a plan generated from the same data, with
  the corridor drawn at exactly the required clear width, the turning circle at
  its real diameter, a bathroom off the corridor with a bath and a clear floor at
  the basin, a WC inside the bedroom, and the entrance ramp drawn at the length
  its rise needs at 1 in 12, with a landing at each end, inside a plot drawn to
  the same scale. It says what the example draws; the checks under it say whether
  each number passes at the numbers on screen. Beside the plan is the same house
  in cutaway, projected from the plan's own geometry by `assets/plan-3d.js`: not
  a drawing of a house but the plan seen from the front corner, so the walls,
  the openings, the WC, the bathroom, the bath and the ramp are the plan's, not
  a second version of them.
- **`screen/`** - four step-by-step drawings for taking the measurements, then
  the same list as a form: enter what you measured, get pass or fail, and give
  each failure a fix class (cheap, expensive, cannot be fixed). Below that is
  the tool list with a box for what you already own. It is saved in the
  browser's local storage and sent nowhere.
- **`journey/`** - the failures become a modification list you price, then the
  purchase, the fees, the upkeep and the rent you no longer pay are compared at
  today's prices, with the arithmetic shown and drawn as three bars to scale.

`spec/index.html` carries its list as static HTML, generated from the data by
`node tools/build-spec.mjs`; the same script with `--check` fails when the page
has gone stale against the data, and that is what CI runs.

`tools/flow.html` is a manual flow test: opened from a local server it seeds one
screened house into the browser and opens the plan, so you can see the failures
carried through to the money.

`node tools/build-figures.mjs` generates the worked example from the data, and
`--check` fails when the page has gone stale, the same way `build-spec.mjs` does.
`tools/build-basis.mjs` writes the home page's standards table into the HTML from
the same data, and the screening page's tools and form come from
`tools/build-screen.mjs`: every table on the site is static HTML with a
`--check`, so none of them depends on a script to appear.

**The numbers in the plan are the controls.** `assets/plan.js` is the only place
the plan's geometry lives: the build writes the static block from it, and the
page draws the same block from it again, so the drawing and the generated HTML
cannot drift apart. `assets/plan-live.js` lays a handle over every dimension the
plan labels and wires it to the same data with
[Tangle](https://github.com/worrydream/Tangle) (Bret Victor, MIT), vendored from
masak's copy in `assets/tangle/` rather than pulled in as a dependency. Drag the
step and the ramp run, both landings and the plot-depth check move with it; drag
a width and every label that carries it, and the pass or fail state of each check
that depends on it, changes with it, so a number that breaks a rule shows the
rule broken instead of leaving the page claiming a pass. With JavaScript off the
page draws the same plan at the same numbers, because the labels are part of the
drawing rather than a panel beside it.

**A second building, and a different one.** `data/twin-house.json` holds the twin
house from recipe-for-buildings, every number with the file and line it was read
from there; `assets/twin.js` draws its section and measures it against the same
list, taking each rule by id from `assets/spec.js` so no rule number is typed
twice; `tools/build-twin.mjs` writes the figure and the table into the page as
static HTML, with `--check`. It is not the house above: two plots of 6 by 15 m,
two storeys and a stair, where the plan is one storey with no stair at all. The
house passed its own design recipe's gate and still fails fourteen of the lines
here, which is the point of showing it.

**Prices.** Every price carries the listing it came from and the day it was read,
or it stays empty and the page says "not sourced yet". `tools/check.mjs` refuses
a price with no https source, no date, no seller or no model, and it holds a
marketplace price to the same rule: marketplace, seller, listing title and the
day it was read. Each of the six tools carries a retailer's price and a
marketplace price. None of the six is repaired at retail, so the page says once
that a broken one is replaced by buying another and the replacement price is the
price shown.

`node tools/check.mjs` checks the specification data: every scored requirement
needs a number, a unit, and a source with a clause and an https link, and the
ids have to be unique. `node tools/test.mjs` pins the pass-or-fail rule at each
boundary and the journey's arithmetic. A wrong dimension is the one failure this
project cannot afford.

## Which rules, and which country

Two sets, and the order between them is settled: **international as the minimum
quality, Indonesia wherever it adds a check**.

- The international set is the 2010 ADA Standards (a United States standard for
  public accommodation), plus the visitability minimum, England's Approved
  Document M entrance-storey requirement, and the ADA's stair and handrail
  clauses. None of them binds a private house anywhere.
- The Indonesian set is the annexes of Permen PUPR 14/2017: Lampiran I for the
  universal design principles and the basic space dimensions, Lampiran II for
  the accessibility requirements, Lampiran III for the facilities. It is added
  beside the international set, never in place of it.

Every Indonesian line says what to build next to the international requirement
it touches, and none of them is a clash:

- **stricter**: the Indonesian number is the one to build to, and meeting it
  meets both. A main door at 900 mm, a selasar at 1400 mm, a tread at 300 mm.
- **looser**: the international number is the one to build to, and meeting it
  meets both. Indonesia permits a 1:10 indoor ramp and an 800 mm ordinary door,
  the ADA wants 1:12 and 815 mm; build the ADA's numbers and the Indonesian rule
  is satisfied too.
- **two elements**: the two rules want different heights on the same thing, so
  you fit both. The handrail is the case: Indonesia requires two continuous
  rails, at 650 mm for children and 800 mm for adults (Lampiran II B.2 butir 7
  for ramps, B.1 butir 11 for stairs against a wall), and the ADA requires one
  between 865 and 965 mm, so the same run carries three.
- **adds**: a check the international set does not make at all, such as stair
  angle, the distance from the WC door to the pan, or circulation at 30 per cent
  of the space need.

One line repeats an international number exactly, the outdoor ramp at 1:12.

Two international requirements were added after the Indonesian annexes exposed
that the list was missing them: opening force on an interior door (ADA 404.2.9,
5 lbf) and a passing space on a narrow route (ADA 403.5.3, 1525 mm). The
Indonesian force limit of 5 kg is therefore a **looser** line, and the 1840 mm
corridor for two wheelchair users is **stricter** than the ADA's passing space.
The list is 42 scored requirements and 3 to record by hand.
`tools/check.mjs` tests each stricter, looser and same label against the two
numbers, so a line cannot claim a relation its numbers do not bear out.

## What this is not yet

No ISO 21542 clause numbers, and no cost data of its own: every cost in
`journey/` is a number you enter, apart from the five tool prices. No mortgage, no inflation, no
compounding. The research behind it is at
[vanipy.com/kaji/house-you-can-age-in](https://vanipy.com/kaji/house-you-can-age-in/).

The open questions live in the issues, not in prose here.

## Contributing

Open an issue with one of the templates:

- **Open question** - something the project has to answer before it can be built.
- **A house to screen** - a listing that should be measured against the spec, and
  what it would take to get it there.
- **Correction** - something here or on the Kaji page that is wrong.

---

Built with AI assistance (Instinct). Not everything has been reviewed by Irvan.
See [AI-DECLARATION.md](AI-DECLARATION.md).

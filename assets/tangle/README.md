# Tangle, vendored

Bret Victor's Tangle (MIT), copied file for file from masak's copy at
`masak/indomie/tangle/lib/`, which is itself the upstream 0.1.0 release:

- `Tangle.js` — the model, the variables and the views
- `TangleKit.js`, `TangleKit.css` — the draggable-number controls
- `BVTouchable.js` — touch dragging
- `sprintf.js` — number formatting, used by TangleKit
- `mootools.js` — TangleKit 0.1 is written against MooTools' element methods

Upstream: https://github.com/worrydream/Tangle (MIT).

The page uses it only to drag the numbers in `assets/plan.js`; the geometry
itself is not Tangle's and does not depend on it. With the scripts absent the
page shows the static example, drawn from the same file at the same defaults.

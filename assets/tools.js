/* The tools a screening needs, and what they cost.
 *
 * Every price carries the listing it came from and the day it was read. A price
 * with no source and no date is not a price, so this file leaves those empty and
 * the page says "not sourced yet" rather than printing a number nobody can
 * check. Prices are the fastest thing on any page to go stale and the thing a
 * reader acts on with money, which is why the rule is in tools/check.mjs.
 */
window.AMBANG = window.AMBANG || {};
window.AMBANG.tools = [
  {
    id: "tape",
    name: "Tape measure, 5 m or longer",
    for: "Every width in the list. A 3 m tape will not span a room or a ramp run.",
    price: { amount: null, currency: "IDR", source: null, read_on: null },
  },
  {
    id: "level",
    name: "Spirit level, or the level in a phone",
    for: "Ramp and floor slopes, where a tape alone cannot tell you the rise.",
    price: { amount: null, currency: "IDR", source: null, read_on: null },
  },
  {
    id: "square",
    name: "Something with a right angle, or a carpenter's square",
    for: "Judging a door at 90 degrees, which is how the clear opening is measured.",
    price: { amount: null, currency: "IDR", source: null, read_on: null },
  },
  {
    id: "camera",
    name: "Phone camera",
    for: "Photographing every measurement with the tape in frame, so the number can be checked later.",
    price: { amount: null, currency: "IDR", source: null, read_on: null },
  },
  {
    id: "ladder",
    name: "Step ladder",
    for: "The highest switch and the top of a door frame.",
    price: { amount: null, currency: "IDR", source: null, read_on: null },
  },
];

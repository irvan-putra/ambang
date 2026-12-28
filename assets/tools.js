/* The tools a screening needs, and what they cost.
 *
 * Every price carries the listing it came from, the seller, the exact model or
 * size, and the day it was read. A price with no source and no date is not a
 * price, so this file leaves those empty and the page says "not sourced yet"
 * rather than printing a number nobody can check. tools/check.mjs refuses a
 * price without all four.
 *
 * Where the tool is sold by the retailer itself rather than by a third-party
 * marketplace seller, `kind` says "official store". All five prices below were
 * read on 28 December 2026 from ACE Hardware Indonesia's own online catalogue,
 * which is the retailer, not a marketplace stall.
 */
window.AMBANG = window.AMBANG || {};
window.AMBANG.tools = [
  {
    id: "tape",
    name: "Tape measure, 5 m",
    model: "Tekiro Meteran Transparan 5M",
    for: "Every width in the list. A 3 m tape will not span a room or a ramp run.",
    seller: { name: "ACE Hardware Indonesia", kind: "official store" },
    price: {
      amount: 51900,
      currency: "IDR",
      source: "https://acehardware.co.id/products/tekiro-meteran-transparan-5m",
      read_on: "2026-12-28",
      kind: "purchase",
    },
    market: {
      marketplace: "Tokopedia",
      seller: "tariganzele",
      model: "Tekiro Meteran 5 Meter Transparan",
      amount: 54000,
      currency: "IDR",
      source: "https://www.tokopedia.com/tariganzele/tekiro-meteran-5-meter-transparan-meteran-tukang-alat-ukur-manual-1730867141258676084",
      read_on: "2026-12-28",
    },
    repair: null,
  },
  {
    id: "level",
    name: "Spirit level, 600 mm",
    model: "ACE I Beam Level Aluminum 600MM",
    for: "Ramp and floor slopes, where a tape alone cannot tell you the rise. A phone's level does the same job for nothing.",
    seller: { name: "ACE Hardware Indonesia", kind: "official store" },
    price: {
      amount: 139900,
      currency: "IDR",
      source: "https://acehardware.co.id/products/ace-i-beam-level-aluminum-600mm",
      read_on: "2026-12-28",
      kind: "purchase",
    },
    market: {
      marketplace: "Tokopedia",
      seller: "mamiitoko",
      model: "Orange Waterpas Alumunium Magnet 60cm",
      amount: 98325,
      currency: "IDR",
      source: "https://www.tokopedia.com/mamiitoko/orange-waterpas-alumunium-magnet-60cm-waterpass-24-inch-60-cm-24-besi-1731817303161079544",
      read_on: "2026-12-28",
    },
    repair: null,
  },
  {
    id: "ladder",
    name: "Step ladder, 4 steps",
    model: "Alexander Tangga Alum ASL-H 4Step (110 cm)",
    for: "The highest switch and the top of a door frame.",
    seller: { name: "ACE Hardware Indonesia", kind: "official store" },
    price: {
      amount: 859900,
      currency: "IDR",
      source: "https://acehardware.co.id/products/alexander-tangga-alum-asl-h-4step110cm",
      read_on: "2026-12-28",
      kind: "purchase",
    },
    market: {
      marketplace: "Tokopedia",
      seller: "dkyproject",
      model: "Tangga Lipat Aluminium 4 Wide Step 150 Kg",
      amount: 1189100,
      currency: "IDR",
      source: "https://www.tokopedia.com/dkyproject/tangga-lipat-aluminium-4-wide-step-150-kg-heavy-duty",
      read_on: "2026-12-28",
    },
    repair: null,
  },
  {
    id: "grab-bar",
    name: "Grab bar, 36 inch",
    model: "ACE White Coated Grab Bar 36IN",
    for: "Not for measuring: the cheapest thing that makes a bathroom usable now, and the thing a screening tells you to buy.",
    seller: { name: "ACE Hardware Indonesia", kind: "official store" },
    price: {
      amount: 429900,
      currency: "IDR",
      source: "https://acehardware.co.id/products/ace-white-coated-grab-bar-36in",
      read_on: "2026-12-28",
      kind: "purchase",
    },
    market: {
      marketplace: "Tokopedia",
      seller: "sinarsuryasanitari",
      model: "Grab Bar Stainless 100 Cm",
      amount: 230000,
      currency: "IDR",
      source: "https://www.tokopedia.com/sinarsuryasanitari/grab-bar-stainless-100-cm-pegangan-kamar-mandi-stainless-100-cm",
      read_on: "2026-12-28",
    },
    repair: null,
  },
  {
    id: "masonry-bits",
    name: "Masonry drill bit set",
    model: "ACE Masonry Concrete Drill Bits Set 5S",
    for: "Fixing a grab bar into a tiled masonry wall. The bits are what a household never has; the drill it goes in usually already exists.",
    seller: { name: "ACE Hardware Indonesia", kind: "official store" },
    price: {
      amount: 79900,
      currency: "IDR",
      source: "https://acehardware.co.id/products/ace-masonry-concrete-drill-bits-set-5s-1",
      read_on: "2026-12-28",
      kind: "purchase",
    },
    market: {
      marketplace: "Tokopedia",
      seller: "autoperkakas",
      model: "Mata Bor Beton Masonry Drill Set 5pcs",
      amount: 79600,
      currency: "IDR",
      source: "https://www.tokopedia.com/autoperkakas/mata-bor-masonry-mansory-drill-set-5pcs",
      read_on: "2026-12-28",
    },
    repair: null,
  },
  {
    id: "square",
    name: "Something with a right angle",
    model: "Try Square 30cm (Penggaris Siku) 45 & 90 Derajat",
    for: "Judging a door at 90 degrees, which is how the clear opening is measured. A sheet of A4 paper has four right angles and costs nothing.",
    seller: { name: "Techies ID", kind: "marketplace" },
    price: {
      amount: 24000,
      currency: "IDR",
      source: "https://www.tokopedia.com/techies-id/try-square-30cm-penggaris-siku-45-90-derajat",
      read_on: "2026-12-28",
      kind: "purchase",
    },
    repair: null,
  },
];

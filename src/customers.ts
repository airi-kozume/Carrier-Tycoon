import type { State, Market, Rival } from "./types.js";

export interface Device {
  id: string;
  name: string;
  form: string;
  year: number;
  life: number;
  cost: number;
  popularity: number;
  techs: string[];
  bands: string[];
}

function model(
  id: string,
  name: string,
  form: string,
  year: number,
  life: number,
  cost: number,
  popularity: number,
  techs: string,
  bands: string,
): Device {
  return {
    id,
    name,
    form,
    year,
    life,
    cost,
    popularity,
    techs: techs.split(" "),
    bands: bands.split(" "),
  };
}
const low = "850 1900";
const cdma = "a b x do revA";
const broadband = "850 1900 aws 700 2500";
const nr = broadband + " 3500";
const lte = "lte ltea volte";
export const devices: Device[] = [
  model("trail", "Birch Trail 80", "Brick", 1994, 6, 260, 64, "amps", "850"),
  model("peak", "Granite Peak", "Brick", 1995, 7, 410, 82, "amps", "850"),
  model("wave", "Coda Wave", "Candybar", 1996, 6, 345, 77, "amps a", low),
  model("tidal", "Tidal Mini", "Flip", 1997, 5, 420, 91, "amps a", low),
  model("orbit", "Birch Orbit", "Candybar", 1999, 7, 180, 74, "amps a b", low),
  model("jade", "Coda Jade", "Flip", 2001, 6, 295, 87, "amps a b x", low),
  model("snap", "Tidal Snap", "Camera", 2003, 6, 370, 95, "a b x do", low),
  model("palmlet", "Granite Key", "QWERTY", 2005, 7, 340, 90, cdma, low),
  model("relay", "Coda Relay", "Flip", 2006, 9, 95, 69, cdma, low + " aws"),
  model(
    "plume",
    "Plume One",
    "Touchscreen",
    2007,
    5,
    490,
    96,
    cdma,
    low + " aws",
  ),
  model(
    "jet",
    "Tidal Jet",
    "Touchscreen",
    2008,
    7,
    465,
    92,
    cdma + " wimax",
    low + " 2500",
  ),
  model(
    "push",
    "Birch Push",
    "QWERTY",
    2010,
    7,
    210,
    81,
    cdma + " adv revB",
    low + " aws",
  ),
  model(
    "plume4",
    "Plume Air",
    "Touchscreen",
    2010,
    6,
    565,
    98,
    cdma + " lte",
    broadband,
  ),
  model(
    "wing",
    "Tidal Wing",
    "Touchscreen",
    2012,
    7,
    345,
    84,
    "x do revA revB adv wimax lte",
    broadband,
  ),
  model(
    "slate",
    "Slate Mini",
    "Budget smartphone",
    2014,
    8,
    180,
    76,
    "x revA lte volte",
    broadband,
  ),
  model(
    "ridge",
    "Granite Ridge",
    "Flagship smartphone",
    2015,
    8,
    660,
    97,
    "x revA " + lte,
    broadband,
  ),
  model(
    "mist",
    "Plume Mist",
    "Flagship smartphone",
    2019,
    7,
    720,
    98,
    lte + " nsa",
    nr,
  ),
  model("dew", "Coda Dew", "Budget smartphone", 2020, 8, 175, 79, lte, nr),
  model(
    "peak5",
    "Granite Peak V",
    "Flagship smartphone",
    2021,
    8,
    790,
    99,
    lte + " nsa sa",
    nr,
  ),
  model(
    "petal",
    "Birch Petal",
    "Budget smartphone",
    2024,
    8,
    240,
    86,
    lte + " nsa sa",
    nr,
  ),
  model(
    "nova",
    "Plume Nova",
    "Flagship smartphone",
    2026,
    8,
    725,
    98,
    lte + " nsa sa",
    nr,
  ),
];
import { news, total, year } from "./util.js";
import { effect } from "./util.js";

export function initCustomers(s: State) {
  Object.assign(s, {
    price: 55,
    marketing: 0,
    roaming: "Local",
    security: 0,
    subsidy: 50,
    prepaid: false,
    phones: ["trail"],
    customPhones: [],
    exclusive: {},
  });
}
export function compatible(m: Market, d: Device) {
  return m.layers.some(
    (l) => d.techs.includes(l.tech) && d.bands.includes(l.band),
  );
}
export function inStock(s: State, d: Device) {
  return (
    year(s) >= d.year &&
    (year(s) < d.year + d.life || s.researched.includes("handsets"))
  );
}
export function owner(s: State, d: Device) {
  if (d.id.startsWith("own-")) return s.name;
  const deal = s.exclusive[d.id];
  return deal?.until > s.month ? deal.owner : "";
}
export function available(s: State, d: Device) {
  return inStock(s, d) && (!owner(s, d) || owner(s, d) === s.name);
}

// Store the selected radio mask in the model code so later upgrades cannot
// silently add new radios to handsets already manufactured.
const radioOrder = [
  "amps",
  "a",
  "b",
  "x",
  "do",
  "revA",
  "revB",
  "adv",
  "wimax",
  "lte",
  "ltea",
  "volte",
  "nsa",
  "sa",
];
function decode(id: string): Device {
  const [, y, mask, tier] = id.split("-");
  const techs = radioOrder.filter((_, i) => Number(mask) & (1 << i));
  const pro = tier === "1";
  return model(
    id,
    "House " + (pro ? "Pro" : "Lite") + " " + Number(y),
    Number(y) >= 2007
      ? pro
        ? "Flagship smartphone"
        : "Budget smartphone"
      : Number(y) > 1996
        ? "Flip"
        : "Brick",
    Number(y),
    8,
    (pro ? 350 : 95) + 20 * techs.length,
    pro ? 98 : 77,
    techs.join(" "),
    nr,
  );
}
export function prototype(s: State, pro: boolean) {
  const mask = radioOrder.reduce(
    (n, t, i) =>
      n +
      (s.markets.some((m) => m.layers.some((l) => l.tech === t)) ? 1 << i : 0),
    0,
  );
  const fee =
    (pro ? 1400000 : 520000) * (s.researched.includes("handsets") ? 0.35 : 1);
  return {
    device: decode("own-" + year(s) + "-" + mask + "-" + Number(pro)),
    fee: Math.round(fee),
  };
}
export function catalog(s: State): Device[] {
  const models = devices.filter((d) => d.year <= year(s));
  if (year(s) >= 2028) {
    const current = year(s) - ((year(s) - 2028) % 4);
    const releases = new Set([
      current,
      current - 4,
      ...s.phones
        .filter((id) => /^line[0-9]+$/.test(id))
        .map((id) => Number(id.slice(4))),
    ]);
    for (const y of releases)
      if (y >= 2028 && y <= current)
        models.push(
          model(
            "line" + y,
            "Slate " + y,
            "Budget smartphone",
            y,
            8,
            285,
            87,
            lte + " nsa sa",
            nr,
          ),
        );
  }
  return models.concat((s.customPhones ?? []).map(decode));
}

export function lifecycleTick(s: State) {
  if (s.month % 12 !== 0) return;
  for (const d of catalog(s)) {
    if (d.year === year(s) && !d.id.startsWith("own-"))
      news(
        s,
        d.name + " arrives",
        d.form +
          " · Popularity " +
          d.popularity +
          "/100. Check the catalog under Customers for compatible markets.",
        "phone",
      );
    if (
      d.year + d.life === year(s) &&
      s.phones.includes(d.id) &&
      !s.researched.includes("handsets")
    )
      news(
        s,
        d.name + " discontinued",
        "Production has stopped. Replace this phone or invest in your own handset line.",
        "alert",
      );
  }
}
export const securityLabels = ["Basic", "Monitored", "Intensive"];
export function fraud(s: State) {
  const base = s.pirate ? 0.36 + Math.min(0.14, s.month / 720) : 0.023;
  const rate =
    (base + effect(s, "fraud")) *
    (s.prepaid ? 0.78 : 1) *
    [1, 0.49, 0.16][s.security];
  return Math.max(0, Math.min(0.8, rate));
}
export function budget(
  s: State,
  n = total(s),
  security = s.security,
  marketing = s.marketing,
  roaming = s.roaming,
) {
  return {
    protection: Math.round([0, 6000 + 1.5 * n, 14000 + 4 * n][security]),
    ads: Math.round(
      [0, 9500 + 0.5 * n, 30000 + 2 * n, 82000 + 5 * n][marketing],
    ),
    travel: roaming === "Nationwide" ? Math.round(5000 + 4 * n) : 0,
  };
}
export function partnerCost(m: Market, r: Rival) {
  const local = r.markets[m.name];
  if (!r.roaming || !local) return 0;
  return Math.round(
    Math.min(
      local.subs * r.price * 0.1,
      m.subs * (m.type === "Rural" ? 10 : 6) * 0.15,
    ),
  );
}
export function costs(s: State) {
  const n = total(s);
  const { protection, ads, travel } = budget(s, n);
  const wholesale =
    s.roaming === "Wholesale"
      ? Math.round(
          s.markets.reduce(
            (x, m) =>
              x +
              m.subs * (m.type === "Rural" ? 10 : 6) +
              s.rivals.reduce((sum, r) => sum + partnerCost(m, r), 0),
            0,
          ),
        )
      : 0;
  const overhead =
    32000 + protection + ads + travel + Math.max(0, s.phones.length - 1) * 2400;
  return { overhead, wholesale };
}

export function dataMultiplier(s: State) {
  return s.dataPlan === "Unlimited" ? 1.8 : s.dataPlan === "Metered" ? 0.55 : 1;
}
const packetRadios = ["x", "do", "revA", "revB", "wimax", "lte", "nsa", "sa"];
export function packetMarket(m: Market) {
  return m.layers.some((l) => packetRadios.includes(l.tech));
}
export function offer(s: State, m: Market) {
  const active = catalog(s).filter(
    (d) => s.phones.includes(d.id) && available(s, d) && compatible(m, d),
  );
  const packet = active.some((d) =>
    m.layers.some(
      (l) =>
        packetRadios.includes(l.tech) &&
        d.techs.includes(l.tech) &&
        d.bands.includes(l.band),
    ),
  );
  const adjustment = !packet
    ? 0
    : s.dataPlan === "Unlimited"
      ? 12
      : s.dataPlan === "Metered"
        ? -7
        : 0;
  const arpu = (s.price + adjustment) * (s.prepaid ? 0.84 : 1);
  if (!active.length) return { appeal: 0.27, subsidy: 0, arpu };
  // Shoppers choose the most compelling compatible bundle at their local store.
  const offers = active
    .map((d) => {
      const subsidy = Math.min(s.subsidy, d.cost);
      const upfront = d.cost - subsidy;
      const pricePenalty = Math.min(
        0.38,
        upfront * (s.prepaid ? 0.0011 : 0.00054),
      );
      const age = Math.min(0.25, 0.025 * (year(s) - d.year));
      const match = m.layers.some(
        (l) =>
          packetRadios.includes(l.tech) &&
          d.techs.includes(l.tech) &&
          d.bands.includes(l.band),
      );
      const service = match
        ? s.dataPlan === "Metered"
          ? 0.11
          : s.dataPlan === "Unlimited"
            ? s.prepaid
              ? -0.12
              : 0.05
            : 0
        : packetMarket(m)
          ? -0.14
          : 0;
      const appeal =
        0.67 +
        service +
        d.popularity * 0.0075 -
        pricePenalty -
        age +
        (owner(s, d) === s.name ? 0.13 : 0) +
        subsidy * 0.00045;
      return { appeal, subsidy };
    })
    .sort((a, b) => b.appeal - a.appeal);
  const { appeal, subsidy } = offers[0];
  const variety = Math.min(0.09, 0.045 * (active.length - 1));
  const travel =
    s.roaming === "Nationwide" ? (m.type === "Rural" ? 0.27 : 0.15) : 0;
  const prepaid = s.prepaid ? (s.price <= 45 ? 0.28 : 0.12) : 0;
  return {
    appeal:
      appeal + variety + travel + prepaid + [0, 0.12, 0.27, 0.44][s.marketing],
    subsidy,
    arpu,
  };
}

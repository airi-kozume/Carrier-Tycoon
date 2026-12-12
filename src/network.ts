import type { State, Market } from "./types.js";
import { rivalMHz } from "./competition.js";

// FDD licenses count one side of each pair. TDD licenses count the full channel.
export interface Band {
  name: string;
  year: number;
  lot: number;
  total: number;
  reach: number;
  cost: number;
}
const frequencies: Record<string, Band> = {
  "850": {
    name: "Cellular 850 MHz",
    year: 1995,
    lot: 5,
    total: 25,
    reach: 1,
    cost: 220000,
  },
  "1900": {
    name: "PCS 1900 MHz",
    year: 1995,
    lot: 5,
    total: 60,
    reach: 0.74,
    cost: 128000,
  },
  aws: {
    name: "AWS 1700/2100",
    year: 2006,
    lot: 5,
    total: 45,
    reach: 0.72,
    cost: 162000,
  },
  "700": {
    name: "700 MHz",
    year: 2008,
    lot: 5,
    total: 35,
    reach: 1.15,
    cost: 295000,
  },
  "2500": {
    name: "2.5 GHz TDD",
    year: 2005,
    lot: 10,
    total: 150,
    reach: 0.6,
    cost: 176000,
  },
  "3500": {
    name: "3.5 GHz TDD",
    year: 2020,
    lot: 10,
    total: 200,
    reach: 0.48,
    cost: 250000,
  },
};

const cellular = ["850", "1900"],
  digital = [...cellular, "aws"],
  broadband = [...digital, "700", "2500"];
export interface Technology {
  name: string;
  year: number;
  until: number;
  bands: string[];
  mhz: number;
  voice: number;
  data: number;
  reach: number;
  cost: number;
  power: number;
  maintenance: number;
  level: number;
  requires: string;
  anchor: string;
  description: string;
}
function radio(
  name: string,
  year: number,
  until: number,
  bands: string[],
  mhz: number,
  voice: number,
  data: number,
  reach: number,
  cost: number,
  power: number,
  maintenance: number,
  level: number,
  requires: string,
  anchor: string,
  description: string,
): Technology {
  return {
    name,
    year,
    until,
    bands,
    mhz,
    voice,
    data,
    reach,
    cost,
    power,
    maintenance,
    level,
    requires,
    anchor,
    description,
  };
}
// Capacity units are concurrent subscriber equivalents at the model's baseline load.
import { year, rand, news } from "./util.js";
import { effect } from "./util.js";
import { fraud, dataMultiplier, packetMarket } from "./customers.js";

export const bandList = Object.entries(frequencies).map(([id, b]) => ({
  ...b,
  id,
}));
export const bands: Record<string, Band & { id: string }> = Object.fromEntries(
  bandList.map((b) => [b.id, b]),
);
const definitions: Record<string, Technology> = {
  amps: radio(
    "AMPS",
    1983,
    2008,
    ["850"],
    5,
    500,
    0,
    1,
    17000,
    680,
    1360,
    1,
    "",
    "",
    "Analog voice. Simple to launch but spectrum hungry.",
  ),
  a: radio(
    "IS-95A cdmaOne",
    1995,
    2008,
    cellular,
    1.25,
    1120,
    80,
    1.06,
    34000,
    480,
    1080,
    1,
    "amps",
    "",
    "Digital voice and low-speed circuit data.",
  ),
  b: radio(
    "IS-95B",
    1999,
    2010,
    cellular,
    1.25,
    1210,
    390,
    1.05,
    33000,
    495,
    1110,
    1,
    "a",
    "",
    "Aggregated traffic channels improve data speeds.",
  ),
  x: radio(
    "CDMA2000 1xRTT",
    2001,
    2022,
    digital,
    1.25,
    2100,
    1200,
    1.1,
    58000,
    510,
    1190,
    2,
    "a",
    "",
    "High voice density plus packet data. Enables EV-DO.",
  ),
  do: radio(
    "EV-DO Release 0",
    2003,
    2018,
    digital,
    1.25,
    0,
    4700,
    0.97,
    38000,
    440,
    910,
    2,
    "x",
    "x",
    "Data-only overlay alongside 1x voice.",
  ),
  revA: radio(
    "EV-DO Revision A",
    2006,
    2022,
    digital,
    1.25,
    0,
    7600,
    1,
    46000,
    480,
    980,
    2,
    "do",
    "x",
    "Faster uplink and lower latency for smartphones.",
  ),
  wimax: radio(
    "Mobile WiMAX",
    2008,
    2016,
    ["2500"],
    10,
    0,
    31000,
    0.97,
    65000,
    890,
    1540,
    2,
    "",
    "",
    "Independent TDD data layer. Pair with any voice network.",
  ),
  revB: radio(
    "EV-DO Revision B",
    2010,
    2022,
    digital,
    3.75,
    0,
    28700,
    1,
    81000,
    780,
    1320,
    3,
    "revA",
    "x",
    "Three bonded carriers. International standard, optional US rollout.",
  ),
  adv: radio(
    "CDMA2000 1x Advanced",
    2010,
    2023,
    digital,
    0,
    0,
    0,
    1,
    36000,
    160,
    600,
    2,
    "x",
    "x",
    "Software and radios double all 1x voice capacity.",
  ),
  lte: radio(
    "LTE",
    2010,
    2040,
    broadband,
    5,
    0,
    24000,
    1.05,
    98000,
    680,
    1400,
    3,
    "",
    "",
    "Packet broadband. Keep circuit voice until VoLTE.",
  ),
  ltea: radio(
    "LTE-Advanced",
    2013,
    2040,
    broadband,
    0,
    0,
    0,
    1,
    63000,
    230,
    800,
    3,
    "lte",
    "lte",
    "Carrier aggregation adds 25% LTE throughput, 65% with two or more channels.",
  ),
  volte: radio(
    "VoLTE",
    2014,
    2040,
    broadband,
    0,
    0,
    0,
    1,
    34000,
    105,
    540,
    3,
    "lte",
    "lte",
    "IMS calling adds 6,000 voice lines per LTE channel.",
  ),
  nsa: radio(
    "5G NR NSA",
    2019,
    2045,
    [...broadband, "3500"],
    10,
    0,
    86000,
    1.07,
    147000,
    1050,
    1800,
    4,
    "lte",
    "lte",
    "High-speed data on an LTE control plane.",
  ),
  sa: radio(
    "5G NR SA",
    2021,
    2055,
    [...broadband, "3500"],
    10,
    12000,
    106000,
    1.14,
    188000,
    990,
    2200,
    4,
    "nsa",
    "",
    "Independent core with native voice and data.",
  ),
};
export const techs = Object.entries(definitions).map(([id, t]) => ({
  ...t,
  id,
}));
export const radioById = definitions;
export const projects = [
  ...techs
    .filter((t) => t.id !== "amps")
    .map((t) => ({
      id: t.id,
      name: t.name,
      year: t.year,
      requires: t.requires,
      cost: t.cost * 8,
      months: 2 + t.level,
      description: t.description,
      fiction: false,
    })),
  {
    id: "factory",
    name: "Spare parts foundry",
    year: 2005,
    requires: "a",
    cost: 1700000,
    months: 6,
    description:
      "Build discontinued hardware at original prices. Removes end-of-support maintenance premiums.",
    fiction: true,
  },
  {
    id: "core",
    name: "Virtual legacy core",
    year: 2008,
    requires: "factory",
    cost: 2100000,
    months: 8,
    description:
      "Virtualize pre-LTE radios for 60% more capacity and lower energy use.",
    fiction: true,
  },
  {
    id: "handsets",
    name: "Heritage handset line",
    year: 2007,
    requires: "amps",
    cost: 1400000,
    months: 5,
    description: "Keep classic handsets in production after vendors exit.",
    fiction: true,
  },
].sort((a, b) => a.year - b.year);
export function researchTick(s: State) {
  if (!s.project || --s.project.left > 0) return;
  const p = projects.find((p) => p.id === s.project!.id)!;
  s.researched.push(p.id);
  s.project = null;
  news(
    s,
    p.name + " ready",
    p.fiction ? p.description : "Available for deployment under Network.",
    "research",
  );
}

const regions: [string, Market["type"], number][] = [
  ["Twin Rivers", "Suburban", 280000],
  ["Pine County", "Rural", 114000],
  ["Lake District", "Suburban", 460000],
  ["Motor City", "Urban", 970000],
  ["High Plains", "Rural", 186000],
  ["Pacific Bay", "Urban", 1450000],
  ["Gulf Coast", "Suburban", 760000],
  ["Rocky Foothills", "Rural", 260000],
  ["Liberty Metro", "Urban", 2190000],
  ["Atlantic Shore", "Suburban", 535000],
  ["Desert Valley", "Urban", 1120000],
  ["North Woods", "Rural", 147000],
];
export function initialMarkets(
  s: State,
  scenario = { home: "Twin Rivers", sites: 8, lines: 2500 },
): Market[] {
  const ordered = [...regions].sort(
    (a, b) => Number(b[0] === scenario.home) - Number(a[0] === scenario.home),
  );
  return ordered.map(([name, type, p], i) => ({
    name,
    type,
    pop: Math.round(p * (0.9 + 0.2 * rand(s))),
    subs: i ? 0 : scenario.lines,
    sites: i ? 0 : scenario.sites,
    level: 1,
    bands: i ? ({} as Record<string, number>) : { "850": 10 },
    layers: i ? [] : [{ tech: "amps", band: "850", mhz: 5 }],
    profit: 0,
    satisfaction: 78,
    demand: 0.85 + rand(s) * 0.3,
  }));
}
export function available(s: State, m: Market, id: string) {
  return Math.max(0, bands[id].total - (m.bands[id] || 0) - rivalMHz(s, m, id));
}
export function free(m: Market, id: string) {
  return (
    (m.bands[id] || 0) -
    m.layers.reduce((sum, l) => sum + (l.band === id ? l.mhz : 0), 0)
  );
}
export function license(m: Market, id: string) {
  return Math.round(bands[id].cost * (0.35 + m.pop / 430000));
}
export function supported(s: State, id: string) {
  return year(s) < definitions[id].until || s.researched.includes("factory");
}
const has = (m: Market, id: string) => m.layers.some((l) => l.tech === id);
function equipment(s: State, id: string) {
  return definitions[id].cost * (supported(s, id) ? 1 : 1.8);
}
export function compatible(m: Market, id: string, band: string) {
  const t = definitions[id];
  return (
    !!t &&
    t.bands.includes(band) &&
    m.level >= t.level &&
    free(m, band) >= t.mhz &&
    (!t.anchor ||
      m.layers.some(
        (l) => l.tech === t.anchor && (t.mhz > 0 || l.band === band),
      )) &&
    (t.mhz > 0 || !has(m, id))
  );
}
function legacy(s: State, id: string) {
  return (
    s.researched.includes("core") &&
    ["amps", "a", "b", "x", "do", "revA", "revB", "adv", "wimax"].includes(id)
  );
}
const terrain = { Urban: 1.28, Suburban: 1, Rural: 0.72 };
export function footprint(m: Market) {
  return Math.round(
    terrain[m.type] * (10 + m.pop / 28000) + (m.type === "Rural" ? 23 : 0),
  );
}
export function stats(s: State, m: Market) {
  let voice = 0,
    data = 0,
    cost = 0,
    reach = 0,
    dataReach = 0,
    unsupported = 0;
  const lteCount = m.layers.filter((l) => l.tech === "lte").length;
  const vo = has(m, "volte"),
    boost = has(m, "adv"),
    aggregate = has(m, "ltea");
  for (const l of m.layers) {
    const t = definitions[l.tech],
      modern = legacy(s, l.tech),
      late = !supported(s, l.tech);
    const v =
      l.tech === "lte" && vo
        ? 6000
        : l.tech === "x" && boost
          ? t.voice * 2
          : t.voice;
    const d =
      l.tech === "lte" && aggregate
        ? t.data * (lteCount > 1 ? 1.65 : 1.25)
        : t.data;
    const r = t.reach * bands[l.band].reach;
    if (v) reach = Math.max(reach, r);
    if (d) dataReach = Math.max(dataReach, r);
    voice += v * (modern ? 1.6 : 1);
    data +=
      d * (modern ? 1.6 : 1) * Math.min(1, (r * m.sites) / footprint(m) + 0.3);
    cost += t.power * (modern ? 0.55 : 1) + t.maintenance * (late ? 2.5 : 1);
    if (late) unsupported++;
  }
  const coverage = Math.min(1, (reach * m.sites) / footprint(m));
  const multiplier =
    m.sites *
    (1 + (m.level - 1) * 0.16) *
    Math.max(0.1, 1 + effect(s, "capacity"));
  voice = Math.round(voice * multiplier);
  data = Math.round(data * multiplier);
  const calls =
    m.subs * (1 + fraud(s)) * (s.roaming === "Wholesale" ? 1.15 : 1);
  const voiceLoad = calls / Math.max(1, voice);
  const appetite =
    Math.min(9, Math.pow(1.25, year(s) - 2005)) * (1 + effect(s, "demand"));
  const plan = packetMarket(m) ? dataMultiplier(s) : 1;
  const dataLoad = data
    ? (calls *
        plan *
        Math.min(appetite, Math.max(0.02, (data / Math.max(voice, 1)) * 1.4))) /
      data
    : 0;
  const util = Math.max(voiceLoad, dataLoad);
  const reliability = Math.min(
    0.999,
    Math.max(
      0,
      0.977 +
        (m.level - 1) * 0.007 -
        Math.min(0.12, unsupported * 0.03) -
        Math.max(0, util - 0.85) * 0.42,
    ),
  );
  cost = Math.round(
    m.sites * (cost + 3500 * terrain[m.type] + 480 * (m.level - 1)) +
      Object.values(m.bands).reduce((a, b) => a + b, 0) * 90,
  );
  const dataCoverage = Math.min(1, (dataReach * m.sites) / footprint(m));
  const relevance = Math.max(0, Math.min(1, (year(s) - 1998) / 13));
  const experience =
    Math.min(1, data / Math.max(1, calls * appetite * plan)) *
    Math.min(1, dataCoverage / Math.max(0.01, coverage));
  const dataValue = 1 + relevance * (experience * 0.48 - 0.3);
  return {
    coverage,
    util,
    reliability,
    voice,
    data,
    cost,
    voiceLoad,
    dataLoad,
    dataCoverage,
    unsupported,
    dataValue,
  };
}

export type Order =
  | { type: "build"; count: number }
  | { type: "upgrade" }
  | { type: "license"; band: string }
  | { type: "retire"; index: number }
  | { type: "launch" | "deploy"; tech: string; band: string };

export function quote(s: State, m: Market, order: Order) {
  const next: Market = {
    ...m,
    bands: { ...m.bands },
    layers: m.layers.slice(),
  };
  let price = 0,
    title = "";
  if ((order.type === "launch") !== !m.sites) return null;
  if (order.type === "build") {
    if (!Number.isSafeInteger(order.count) || order.count <= 0) return null;
    title = "Add " + order.count + " sites";
    next.sites += order.count;
    price =
      order.count *
      (51000 * terrain[m.type] +
        m.layers.reduce((a, l) => a + equipment(s, l.tech), 0) +
        (m.level - 1) * 23000);
  } else if (order.type === "upgrade") {
    if (m.level >= 4) return null;
    title = "Upgrade to tier " + ++next.level;
    price = m.level * 40000 * m.sites;
  } else if (order.type === "retire") {
    const layer = m.layers[order.index];
    if (!layer) return null;
    next.layers.splice(order.index, 1);
    if (
      next.layers.some((l) => {
        const t = definitions[l.tech];
        return (
          t.anchor &&
          !next.layers.some(
            (a) => a.tech === t.anchor && (t.mhz > 0 || l.band === a.band),
          )
        );
      }) ||
      !stats(s, next).voice
    )
      return null;
    title = "Retire " + definitions[layer.tech].name;
    price = m.sites * 1200;
  } else {
    const id = order.band,
      b = bands[id];
    if (!b || b.year > year(s)) return null;
    if (order.type === "license" || order.type === "launch") {
      const count =
        order.type === "launch"
          ? Math.max(1, Math.ceil((definitions[order.tech]?.mhz || 0) / b.lot))
          : 1;
      if (available(s, m, id) < b.lot * count) return null;
      next.bands[id] = (m.bands[id] || 0) + b.lot * count;
      price = license(m, id) * count;
      title = "License " + b.name;
    }
    if (order.type !== "license") {
      const t = definitions[order.tech];
      if (!t || t.year > year(s) || !s.researched.includes(order.tech))
        return null;
      if (order.type === "launch") {
        if (!t.voice) return null;
        next.level = t.level;
        next.sites = 4;
        price +=
          next.sites * (51000 * terrain[m.type] + 23000 * (next.level - 1));
      }
      if (!compatible(next, order.tech, id)) return null;
      next.layers.push({ tech: order.tech, band: id, mhz: t.mhz });
      price += equipment(s, order.tech) * next.sites;
      title = (order.type === "launch" ? "Launch " : "Deploy ") + t.name;
    }
  }
  return { next, title, price: Math.round(price) };
}

export function invest(s: State, m: Market, order: Order) {
  const q = quote(s, m, order);
  if (!q || q.price > s.cash || !s.markets.includes(m)) return false;
  if (order.type === "retire") (s.streaks ??= {}).retired = 1;
  Object.assign(m, q.next);
  s.cash -= q.price;
  news(
    s,
    m.name + " • " + q.title,
    "Network change commissioned for $" + q.price.toLocaleString("en-US") + ".",
    "tower",
  );
  return true;
}

export function startResearch(s: State, id: string) {
  const p = projects.find((x) => x.id === id);
  if (
    !p ||
    p.year > year(s) ||
    s.project ||
    s.researched.includes(id) ||
    (p.requires && !s.researched.includes(p.requires)) ||
    s.cash < p.cost
  )
    return false;
  s.project = { id, left: p.months };
  s.cash -= p.cost;
  news(
    s,
    p.name + " in development",
    "Engineering expects completion in " + p.months + " months.",
    "research",
  );
  return true;
}

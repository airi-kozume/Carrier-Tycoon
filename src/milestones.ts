// Counters are updated once per billed month, before the calendar rolls over.
import type { State, Report } from "./types.js";
import { techs } from "./network.js";
import { offer } from "./customers.js";
import { year } from "./util.js";
const cdma = ["a", "b", "x", "do", "revA", "revB", "adv"];
export function rivalAir(s: State, radios: string[]) {
  return s.rivals.filter((r) =>
    Object.values(r.markets).some((m) => radios.includes(m.tech)),
  ).length;
}
export function track(s: State, r: Report) {
  const c = (s.streaks ??= {});
  const radios = new Set(s.markets.flatMap((m) => m.layers.map((l) => l.tech)));
  const live = cdma.some((id) => radios.has(id));
  if (rivalAir(s, cdma)) c.rivalCDMA = 1;
  if (year(s) === 2030) c.cdma2030 = live ? (c.cdma2030 || 0) + 1 : 0;
  const unlimited =
    s.dataPlan === "Unlimited" &&
    s.markets.some(
      (m) => m.subs > 0 && offer(s, m).arpu > s.price * (s.prepaid ? 0.84 : 1),
    );
  c.unlimited = unlimited && r.profit > 0 ? (c.unlimited || 0) + 1 : 0;
  for (const t of techs)
    c["eol" + t.id] =
      year(s) >= t.until && radios.has(t.id) ? (c["eol" + t.id] || 0) + 1 : 0;
}
export function eol(s: State) {
  return Math.max(...techs.map((t) => s.streaks?.["eol" + t.id] || 0));
}
export function wimax(s: State) {
  return s.markets.filter(
    (m) =>
      m.profit > 0 && m.subs > 0 && m.layers.some((l) => l.tech === "wimax"),
  ).length;
}
const exhibits: Record<string, string[]> = {
  AMPS: ["amps"],
  cdmaOne: ["a", "b"],
  CDMA2000: ["x", "adv"],
  "EV-DO": ["do", "revA", "revB"],
  WiMAX: ["wimax"],
  LTE: ["lte"],
  "5G": ["nsa", "sa"],
};
export function collection(s: State) {
  return s.markets
    .filter((m) => m.sites > 0)
    .map((m) => {
      const missing = Object.entries(exhibits)
        .filter(([, ids]) => !m.layers.some((l) => ids.includes(l.tech)))
        .map(([name]) => name);
      return {
        name: m.name,
        missing,
        count: Object.keys(exhibits).length - missing.length,
      };
    })
    .sort((a, b) => b.count - a.count)[0];
}
export const specials = [
  {
    id: "unbroken",
    name: "If It Ain't Broke",
    goal: "Reach January 2035 without retiring a single network layer in any market.",
    earned: (s: State) => year(s) >= 2035 && !s.streaks?.retired,
  },
  {
    id: "smithsonian",
    name: "The Smithsonian Has Called",
    goal: "Run AMPS, cdmaOne, CDMA2000, EV-DO, WiMAX, LTE and 5G together in one market at month-end.",
    earned: (s: State) => collection(s).missing.length === 0,
  },
  {
    id: "reports",
    name: "Reports of My Death Were Greatly Exaggerated",
    goal: "Maintain CDMA service throughout 2030.",
    earned: (s: State) => (s.streaks?.cdma2030 || 0) >= 12,
  },
  {
    id: "factory",
    name: "Qualcomm Who?",
    goal: "Establish an independent equipment supply chain.",
    earned: (s: State) => s.researched.includes("factory"),
  },
  {
    id: "last",
    name: "The Last 1x Standing",
    goal: "Outlast every rival CDMA operator in the game world while running CDMA yourself.",
    earned: (s: State) =>
      !!s.streaks?.rivalCDMA &&
      !rivalAir(s, cdma) &&
      s.markets.some((m) => m.layers.some((l) => cdma.includes(l.tech))),
  },
  {
    id: "unlimited",
    name: "Unlimited Means Unlimited",
    goal: "Bill unlimited data and earn a profit for 120 consecutive months.",
    earned: (s: State) => (s.streaks?.unlimited || 0) >= 120,
  },
  {
    id: "revB",
    name: "We Have LTE at Home",
    goal: "Operate EV-DO Revision B while a rival runs LTE.",
    earned: (s: State) =>
      rivalAir(s, ["lte", "ltea", "volte"]) > 0 &&
      s.markets.some((m) => m.layers.some((l) => l.tech === "revB")),
  },
  {
    id: "wimax",
    name: "WiMAXxing",
    goal: "Make a net profit with profitable WiMAX service in nine or more markets.",
    earned: (s: State) => wimax(s) >= 9 && s.history.at(-1)!.profit > 0,
  },
  {
    id: "eol",
    name: "EOL Doesn't Mean Useless",
    goal: "Operate one discontinued technology for 240 consecutive months beyond its original vendor support.",
    earned: (s: State) => eol(s) >= 240,
  },
];
export function progress(s: State, id: string) {
  const c = s.streaks ?? {};
  const goals: Record<string, [number, number, string]> = {
    smithsonian: [
      collection(s).count,
      Object.keys(exhibits).length,
      "families in " + collection(s).name,
    ],
    reports: [c.cdma2030 || 0, 12, "months in 2030"],
    unlimited: [c.unlimited || 0, 120, "months"],
    wimax: [wimax(s), 9, "profitable markets"],
    eol: [eol(s), 240, "months"],
    book: [s.markets.reduce((n, m) => n + m.subs, 0), 10000, "lines"],
    nation: [
      s.markets.filter((m) => m.subs).length,
      s.markets.length,
      "markets",
    ],
  };
  if (!c.retired)
    goals.unbroken = [Math.min(s.month, 480), 480, "months without retirement"];
  if (s.pirate) goals.flag = [s.month, 120, "months"];
  return goals[id];
}

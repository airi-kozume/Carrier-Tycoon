import { scenarios } from "./scenarios.js";
import { track } from "./milestones.js";
import type { State, Report } from "./types.js";
import { rand, news, total, year } from "./util.js";
import { initialMarkets, stats, researchTick } from "./network.js";
import {
  lifecycleTick,
  initCustomers,
  costs,
  offer,
  fraud,
} from "./customers.js";
import { adoption, initRivals, compete, pressure } from "./competition.js";
import { effect, eventsTick } from "./events.js";

const clamp = (x: number, l = 0, h = 1) => Math.min(h, Math.max(l, x));
export function newGame(
  seed = 123,
  name = "Ember Wireless",
  difficulty: State["difficulty"] = "Normal",
  pirate = false,
  tutorial = 0,
  scenario = 0,
): State {
  const s: State = {
    version: 2,
    streaks: { retired: 0 },
    seed,
    month: 0,
    name,
    difficulty,
    pirate,
    tutorial,
    cash: { Easy: 2400000, Normal: 1500000, Hard: 900000 }[difficulty],
    debt: 0,
    markets: [],
    rivals: [],
    researched: ["amps"],
    project: null,
    price: 55,
    marketing: 0,
    roaming: "Local",
    security: 0,
    subsidy: 50,
    prepaid: false,
    phones: [],
    exclusive: {},
    effects: [],
    pending: "",
    achievements: [],
    end: "",
    news: [],
    history: [],
  };
  s.markets = initialMarkets(s, scenarios[scenario]);
  initCustomers(s);
  initRivals(s);
  news(
    s,
    "The analog era",
    "Digital voice is on the horizon. Research new standards, then assign spectrum in Network.",
    "tower",
  );
  news(
    s,
    name + " starts service",
    "Your first AMPS network is live in " +
      s.markets[0].name +
      ". Keep an eye on utilization as subscribers join.",
    "bolt",
  );
  if (pirate)
    news(
      s,
      "One phone, fourteen owners",
      "Clones are already queuing outside your store. Check fraud prevention in Customers.",
      "alert",
    );
  s.history.push(account(s, false));
  return s;
}
export function account(s: State, advance: boolean): Report {
  const { overhead, wholesale } = costs(s),
    f = fraud(s);
  const r: Report = {
    cash: s.cash,
    revenue: Math.round(wholesale),
    wholesale: Math.round(wholesale),
    expenses: 0,
    profit: 0,
    adds: 0,
    lost: 0,
    subs: 0,
    satisfaction: 0,
    interest: Math.ceil(s.debt * 0.0075),
    network: 0,
    devices: 0,
    fraud: 0,
    overhead: Math.round(overhead + effect(s, "expenses")),
  };
  for (const m of s.markets) {
    if (!m.sites) continue;
    const { coverage, util, reliability, cost, dataValue } = stats(s, m);
    const { arpu, appeal, subsidy } = offer(s, m);
    const crowd = clamp((util - 0.82) * 0.88);
    const value = clamp((55 - s.price) / 45, -1.6, 0.85);
    const mood = clamp(
      65 +
        24 * (coverage - 0.45) +
        32 * (reliability - 0.9) +
        22 * (appeal - 1) +
        15 * value -
        48 * crowd -
        65 * f +
        effect(s, "satisfaction"),
      5,
      99,
    );
    m.satisfaction = Math.round(mood);
    const rivals = s.rivals.reduce(
      (a, c) => a + (c.markets[m.name]?.subs || 0),
      0,
    );
    const potential = Math.min(
      m.pop - rivals,
      m.pop * adoption(s) * coverage * m.demand,
    );
    const churn =
      0.008 +
      0.038 * Math.max(0, -value) ** 2 +
      0.032 * (1 - mood / 100) +
      0.072 * crowd +
      0.034 * Math.max(0, 1 - appeal);
    const leads =
      (Math.max(0, potential - m.subs) * 0.012 + Math.sqrt(m.pop) * 0.05) *
      (appeal < 0.35 ? 0.09 : 1) *
      dataValue *
      pressure(s, m) *
      Math.exp(value * (value < 0 ? 1.47 : 0.86)) *
      appeal *
      clamp(1 + effect(s, "growth"), 0, 3) *
      { Easy: 1.25, Normal: 1, Hard: 0.8 }[s.difficulty];
    const lost = advance ? Math.min(m.subs, Math.round(m.subs * churn)) : 0;
    const adds = advance
      ? Math.max(
          0,
          Math.min(
            m.pop - rivals - m.subs + lost,
            Math.floor(leads * (0.88 + 0.24 * rand(s)) * (1 - crowd) ** 2),
            Math.ceil(140 + m.subs * 0.12 + m.sites * 5),
          ),
        )
      : 0;
    m.subs += adds - lost;
    const leak = Math.round(m.subs * arpu * f),
      income = Math.round(m.subs * arpu) - leak;
    const device = Math.round(adds * subsidy),
      opex = Math.round(cost + 6 * m.subs);
    m.profit = income - opex - device;
    r.revenue += income;
    r.fraud += leak;
    r.devices += device;
    r.network += opex;
    r.adds += adds;
    r.lost += lost;
    r.satisfaction += m.satisfaction * m.subs;
  }
  r.subs = total(s);
  r.satisfaction = Math.round(r.satisfaction / Math.max(1, r.subs));
  r.expenses = r.network + r.devices + r.interest + r.overhead;
  r.profit = r.revenue - r.expenses;
  return r;
}
export function tick(s: State) {
  if (s.end) return;
  const r = account(s, true);
  track(s, r);
  s.cash += r.profit;
  s.month++;
  lifecycleTick(s);
  compete(s);
  researchTick(s);
  r.cash = s.cash;
  s.history.push(r);
  if (s.history.length > 121) s.history.shift();
  s.effects = s.effects.filter((e) => e.until > s.month);
  eventsTick(s);
  if (s.cash < -250000) {
    s.end = "Bankruptcy • Creditors have taken control of " + s.name + ".";
    s.pending = "";
  } else if (s.cash < 0)
    news(
      s,
      "Overdraft warning",
      "Borrow from the finance panel before cash falls below −$250,000.",
      "alert",
    );
}

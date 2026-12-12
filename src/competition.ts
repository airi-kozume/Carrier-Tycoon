import type { Market, Rival, State } from "./types.js";
import { available, bands, license, techs } from "./network.js";
import { year, news, rand } from "./util.js";
import { devices, partnerCost } from "./customers.js";

type License = Rival["markets"][string];
const profiles = [
  {
    name: "Kitewire",
    strategy: "Discount",
    rate: 32,
    focus: "Suburban",
    reserve: 0.7,
    lag: 24,
    pitch:
      "Cuts rates to win volume. Tends to reuse equipment until traffic forces an upgrade.",
  },
  {
    name: "Helio Crown",
    strategy: "Premium",
    rate: 66,
    focus: "Urban",
    reserve: 2.1,
    lag: 6,
    pitch:
      "Targets large cities and negotiates exclusive rights to popular handsets.",
  },
  {
    name: "Rangebell",
    strategy: "Regional",
    rate: 51,
    focus: "Rural",
    reserve: 1.2,
    lag: 18,
    pitch:
      "Favors rural licenses, low frequencies and broad roaming partnerships.",
  },
  {
    name: "PixelSpan",
    strategy: "Innovator",
    rate: 54,
    focus: "Urban",
    reserve: 0.9,
    lag: 0,
    pitch:
      "Deploys new radios early. Big bets and small cash reserves make expansion risky.",
  },
] as const;
function profile(r: Rival) {
  return profiles.find((p) => p.strategy === r.strategy) ?? profiles[0];
}
export function pitch(r: Rival) {
  return profile(r).pitch;
}
export function rivalMHz(s: State, m: Market, band: string): number {
  return s.rivals.reduce(
    (sum, r) => sum + (r.markets[m.name]?.bands[band] ?? 0),
    0,
  );
}
export function adoption(s: State) {
  return Math.min(0.97, 0.12 + s.month * 0.005);
}
export function rivalSize(r: Rival) {
  return Object.values(r.markets).reduce((n, x) => n + x.subs, 0);
}
export function exclusive(s: State, r: Rival) {
  return devices.find(
    (d) =>
      s.exclusive[d.id]?.owner === r.name && s.exclusive[d.id].until > s.month,
  );
}

export function initRivals(s: State) {
  s.rivals = profiles.map((p, i): Rival => {
    const preference = s.markets.filter((m, j) => m.type === p.focus && j > 0);
    const m =
      (i === 0
        ? s.markets[0]
        : preference[Math.floor(rand(s) * preference.length)]) ??
      s.markets[i % s.markets.length];
    const subs = Math.min(Math.round(m.pop * (0.022 + 0.012 * rand(s))), 7000);
    return {
      name: p.name,
      strategy: p.strategy,
      cash: Math.round((0.45 + rand(s) * 1.9) * 1e6),
      price: p.rate,
      roaming: p.strategy === "Regional",
      markets: {
        [m.name]: {
          coverage: 0.4 + rand(s) * 0.3,
          tech: "amps",
          subs,
          bands: { 850: 5 },
        },
      },
    };
  });
}

const radio = (x: License) => techs.find((t) => t.id === x.tech)!;
function capacity(m: Market, x: License) {
  const t = radio(x);
  const spectrum = t.bands.reduce((sum, b) => sum + (x.bands[b] ?? 0), 0);
  const efficiency =
    t.id === "amps"
      ? 0.033
      : t.year < 2000
        ? 0.074
        : t.year < 2010
          ? 0.11
          : 0.18;
  return Math.round(
    ((115000 + m.pop) * x.coverage * efficiency * spectrum) / 5,
  );
}

function strength(s: State, r: Rival, m: Market) {
  const x = r.markets[m.name];
  if (!x) return 0;
  const age = Math.min(2026, year(s)) - Math.max(1994, radio(x).year);
  const modern = Math.max(0.48, 1.13 - 0.05 * age);
  const load = Math.max(0.5, Math.min(1, capacity(m, x) / Math.max(1, x.subs)));
  return (
    (x.coverage + (r.roaming ? 0.12 : 0)) *
    modern *
    load *
    (1 + (exclusive(s, r)?.popularity ?? 0) * 0.003) *
    (50 / r.price) ** 0.85 *
    (profile(r).focus === m.type ? 1.15 : 1)
  );
}
export function pressure(s: State, m: Market) {
  return (
    1.45 / (1 + 0.29 * s.rivals.reduce((n, r) => n + strength(s, r, m), 0))
  );
}

// Demand is shared between all carriers. Excess lines churn when a network
// gets crowded. Largest possible pool excludes existing player subscribers.
function settle(s: State, m: Market) {
  const local = s.rivals.filter((r) => r.markets[m.name]);
  const weights = local.map((r) => strength(s, r, m));
  const demand = Math.max(0, Math.floor(m.pop * adoption(s)) - m.subs);
  const sum = 0.45 + weights.reduce((n, w) => n + w, 0);
  const next = local.map((r, i) => {
    const x = r.markets[m.name];
    const desired = Math.min(capacity(m, x), (demand * weights[i]) / sum);
    return Math.round(x.subs + (desired - x.subs) * 0.09);
  });
  const scale = Math.min(
    1,
    (m.pop - m.subs) /
      Math.max(
        1,
        next.reduce((n, a) => n + a, 0),
      ),
  );
  local.forEach((r, i) => {
    const x = r.markets[m.name];
    const subs = Math.max(0, Math.floor(next[i] * scale));
    const acquisition =
      Math.max(0, subs - x.subs) * (r.strategy === "Premium" ? 110 : 45);
    const fixed =
      (24000 + 0.036 * m.pop) * x.coverage +
      Object.values(x.bands).reduce((n, w) => n + w, 0) * 650;
    const partner = s.roaming === "Wholesale" ? partnerCost(m, r) : 0;
    // Higher support, advertising and upgrade commitments for premium
    // and early-adopter brands increase their break-even rates.
    const expense =
      r.strategy === "Premium"
        ? 42
        : r.strategy === "Innovator"
          ? 35
          : r.strategy === "Regional"
            ? 28
            : 19;
    const margin = r.price - expense - (r.roaming ? 4 : 0);
    r.cash += Math.round(margin * subs - acquisition - fixed - partner);
    x.subs = subs;
  });
}

function handset(s: State, r: Rival) {
  if (exclusive(s, r) || year(s) < 1996) return false;
  const phone = devices.find(
    (d) =>
      year(s) === d.year &&
      !s.exclusive[d.id] &&
      !s.phones.includes(d.id) &&
      Object.values(r.markets).some(
        (x) => d.techs.includes(x.tech) && d.bands.some((b) => x.bands[b]),
      ),
  );
  if (!phone || r.cash < phone.popularity * 6000) return false;
  r.cash -= phone.popularity * 4600;
  s.exclusive[phone.id] = { owner: r.name, until: s.month + 9 };
  news(
    s,
    r.name + " wins " + phone.name,
    "A nine-month exclusive boosts demand and blocks rival orders.",
    "phone",
  );
  return true;
}

// Competitors operate a simplified flagship network per market. When
// switching radios they retain their licenses to provide fallback coverage.
function build(s: State, r: Rival, m: Market) {
  const x = r.markets[m.name] as License | undefined;
  const p = profile(r);
  const next = techs
    .filter(
      (t) =>
        (!t.anchor && (t.year - 1995) * 12 + p.lag <= s.month) ||
        t.id === "amps",
    )
    .sort((a, b) => b.year - a.year)[0];
  const upgrade = x && next.year > radio(x).year;
  const crowded = x && x.subs > 0.82 * capacity(m, x);
  if (!x || upgrade || crowded) {
    const t = !x || upgrade ? next : radio(x);
    const quote = t.bands
      .filter((b) => bands[b].year <= year(s))
      .map((b) => {
        const band = bands[b];
        const held = x?.bands[b] ?? 0;
        const lots = Math.max(
          upgrade ? 0 : 1,
          Math.ceil((t.mhz - held) / band.lot),
        );
        const cost = license(m, b) * lots;
        return {
          band: b,
          need: lots * band.lot,
          cost,
          score: cost / band.reach ** (m.type === "Rural" ? 3 : 1),
        };
      })
      .filter((o) => o.need <= available(s, m, o.band))
      .sort((a, b) => a.score - b.score)[0];
    if (!quote) return;
    const amount =
      quote.cost +
      (!x ? 480000 : upgrade ? 340000 : 125000) +
      Math.round(m.pop * 0.35);
    if (r.cash < amount + 200000 * p.reserve) return;
    const site =
      x ?? ({ subs: 0, coverage: 0.32, bands: {}, tech: t.id } as License);
    site.tech = t.id;
    site.bands[quote.band] = (site.bands[quote.band] ?? 0) + quote.need;
    r.markets[m.name] = site;
    // Construction overruns are especially dangerous to undercapitalized
    // bidders. A failed carrier can be rescued in the next consolidation.
    const overrun = rand(s) < 0.14 ? Math.round(amount * rand(s) * 2) : 0;
    r.cash -= amount + overrun;
    if (m.sites > 0 || !x)
      news(
        s,
        r.name +
          (!x ? " enters " : upgrade ? " upgrades " : " buys spectrum in ") +
          m.name,
        t.name +
          " • " +
          (quote.need
            ? quote.need + " MHz added on " + bands[quote.band].name
            : "existing licenses reused") +
          "." +
          (overrun ? " Construction ran over budget." : ""),
        "tower",
      );
  } else if (x.coverage < 0.96 && r.cash > 500000 * p.reserve) {
    x.coverage = Math.min(
      0.97,
      x.coverage + (m.type === "Rural" ? 0.08 : 0.14),
    );
    r.cash -= Math.round(93000 + m.pop * 0.1);
  }
}

function strategy(s: State, r: Rival) {
  const p = profile(r);
  const footprint = Object.keys(r.markets).length;
  if (rand(s) < (p.strategy === "Premium" ? 0.6 : 0.18) && handset(s, r))
    return;
  if (!r.roaming && footprint >= 2 && r.cash > 650000 && rand(s) < 0.22) {
    r.roaming = true;
    r.cash -= 300000;
    news(
      s,
      r.name + " signs a roaming deal",
      "Travelers get wider coverage. The agreement costs $4 per line each month.",
      "globe",
    );
    return;
  }
  const enter =
    footprint <
      Math.ceil(s.markets.length * (p.strategy === "Regional" ? 0.55 : 0.94)) &&
    rand(s) < 0.24;
  const pool = s.markets.filter((m) => !!r.markets[m.name] !== enter);
  const targets = pool.filter((m) => m.type === p.focus);
  const candidates = targets.length && rand(s) < 0.6 ? targets : pool;
  const m = candidates[Math.floor(rand(s) * candidates.length)];
  if (m) build(s, r, m);
}

function consolidate(s: State) {
  const ranked = [...s.rivals].sort((a, b) => a.cash - b.cash);
  const weak = ranked[0],
    buyer = ranked.at(-1);
  if (!weak || !buyer) return;
  const failed = weak.cash < -450000;
  // Solvent firms accept a buyout only if a richer buyer can afford
  // the full subscriber book, reserves and a takeover premium.
  const price = failed ? 450000 : weak.cash * 1.2 + 180 * rivalSize(weak);
  const bid = buyer !== weak && buyer.cash > price * 1.4;
  if (
    !failed &&
    !(
      bid &&
      ranked.length > 2 &&
      s.month >= 120 &&
      s.month % 60 === 0 &&
      rand(s) < 0.37
    )
  )
    return;
  if (bid) {
    buyer.cash -= Math.round(price);
    for (const [name, x] of Object.entries(weak.markets)) {
      const y = buyer.markets[name];
      if (!y) {
        buyer.markets[name] = x;
        continue;
      }
      y.subs += x.subs;
      y.coverage = Math.max(x.coverage, y.coverage);
      if (radio(x).year > radio(y).year) y.tech = x.tech;
      for (const [b, n] of Object.entries(x.bands))
        y.bands[b] = (y.bands[b] ?? 0) + n;
    }
    news(
      s,
      buyer.name + " acquires " + weak.name,
      "All customers and licenses move to the combined carrier.",
      "cash",
    );
  } else
    news(
      s,
      weak.name + " goes under",
      "Its spectrum returns to the market. Subscribers need a new home.",
      "alert",
    );
  for (const [k, e] of Object.entries(s.exclusive))
    if (e.owner === weak.name) {
      if (bid) e.owner = buyer.name;
      else delete s.exclusive[k];
    }
  s.rivals = s.rivals.filter((r) => r !== weak);
}

export function compete(s: State) {
  for (const m of s.markets) settle(s, m);
  s.rivals.forEach((r, i) => {
    const p = profile(r);
    // Capital beyond working reserves pays recurring dividends.
    const dividend = Math.max(0, r.cash - 2500000 - rivalSize(r) * 40) * 0.045;
    r.cash -= 40000 + Math.floor(dividend);
    if ((s.month + i) % 12 === 0) {
      const before = r.price;
      const overlap = s.markets.some((m) => m.sites && r.markets[m.name]);
      const gap = overlap
        ? Math.min(4, Math.max(-6, (s.price - p.rate) * 0.24))
        : 0;
      r.price = Math.round(
        p.rate + gap + (r.cash < 300000 ? 7 : 0) + rand(s) * 8 - 4,
      );
      if (overlap && Math.abs(r.price - before) >= 5)
        news(
          s,
          r.name + " changes rates",
          "Its flagship plan moves from $" +
            before +
            " to $" +
            r.price +
            " per month.",
          "cash",
        );
    }
    if ((s.month + i) % 4 === 0 && r.cash > 0) strategy(s, r);
  });
  consolidate(s);
}

// Host onboarding is paid once. Traffic revenue depends on the smaller
// of local capacity for visiting users and the partner's roaming budget.
export function roamingTerms(s: State, r: Rival) {
  const network = { ...r, roaming: true };
  const payment = s.markets.reduce((n, m) => n + partnerCost(m, network), 0);
  const fee = Math.round(30000 + payment * 6);
  return { payment, fee };
}
export function signPartner(s: State, r: Rival) {
  const { payment, fee } = roamingTerms(s, r);
  if (
    !s.rivals.includes(r) ||
    s.roaming !== "Wholesale" ||
    r.roaming ||
    !payment ||
    s.cash < fee
  )
    return false;
  s.cash -= fee;
  r.roaming = true;
  news(
    s,
    "Partnership with " + r.name,
    "Visiting customers generate extra revenue wherever your networks overlap.",
    "globe",
  );
  return true;
}

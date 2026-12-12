import test from "node:test";
import assert from "node:assert/strict";
import { newGame, tick, account } from "../lib/engine.js";
import { load } from "../lib/save.js";
import { achievements, eventsTick } from "../lib/events.js";
import { track } from "../lib/milestones.js";
import { total } from "../lib/util.js";
import { invest, stats, projects, startResearch } from "../lib/network.js";
import { catalog, available, compatible } from "../lib/customers.js";

test("monthly close reconciles subscriber book, cash, financing and costs", () => {
  const s = newGame();
  s.debt = 250000;
  const cash = s.cash,
    base = total(s);
  tick(s);
  const r = s.history.at(-1);
  assert.equal(r.interest, 1875);
  assert.equal(total(s), base + r.adds - r.lost);
  assert.equal(s.cash, cash + r.revenue - r.expenses);
  assert.equal(r.expenses, r.overhead + r.devices + r.network + r.interest);
  assert.equal(r.revenue, r.subs * s.price - r.fraud);
  assert.ok(r.profit > 0 && r.adds > r.lost);
});
test("price, fraud, handset shortages and capacity change growth", () => {
  const s = newGame(),
    high = newGame(),
    stockout = newGame(),
    pirate = newGame();
  high.price = 95;
  stockout.phones = [];
  pirate.pirate = true;
  for (const c of [s, high, stockout, pirate]) tick(c);
  assert.ok(total(s) > total(high) && total(stockout) < 2500);
  assert.ok(
    pirate.cash < s.cash &&
      pirate.history.at(-1).satisfaction < s.history.at(-1).satisfaction,
  );
  assert.ok(
    stats(pirate, pirate.markets[0]).util > stats(s, s.markets[0]).util,
  );
});
test("save migration, validation and seeded resume for every starting region", () => {
  for (let i = 0; i < 3; i++) {
    let s = newGame(34, "Lake Signal", "Easy", false, 0, i);
    for (let j = 0; j < 38; j++) tick(s);
    const b = load(JSON.stringify(s));
    for (let j = 0; j < 24; j++) {
      tick(s);
      tick(b);
    }
    assert.deepEqual(b, s);
    b.version = 1;
    delete b.effects;
    delete b.achievements;
    delete b.pirate;
    assert.equal(load(JSON.stringify(b)).version, 2);
    b.version = 3;
    assert.throws(() => load(JSON.stringify(b)));
    b.version = 2;
    b.project = { id: "missing", left: 1 };
    assert.throws(() => load(JSON.stringify(b)));
  }
});
test("bankruptcy freezes the business", () => {
  const s = newGame();
  s.cash = -400000;
  tick(s);
  assert.match(s.end, /Bankruptcy/);
  tick(s);
  assert.equal(s.month, 1);
});
test("unlimited must actually be billed, with an unbroken ten-year profit streak", () => {
  let s = newGame();
  s.month = 180;
  s.dataPlan = "Unlimited";
  const m = s.markets[0];
  m.layers.push({ tech: "x", mhz: 1.25, band: "850" });
  const record = () => {
    track(s, account(s, false));
    s.month++;
  };
  record();
  assert.equal(s.streaks.unlimited, 0);
  s.researched.push("handsets");
  s.phones = ["jade"];
  for (let i = 0; i < 12; i++) record();
  assert.equal(s.streaks.unlimited, 12);
  track(s, { profit: -1 });
  assert.equal(s.streaks.unlimited, 0);
  for (let i = 0; i < 119; i++) record();
  eventsTick(s);
  assert.ok(!s.achievements.includes("unlimited"));
  s = load(JSON.stringify(s));
  record();
  eventsTick(s);
  assert.ok(s.achievements.includes("unlimited"));
});
test("vendor dates, survival, rival migration, factory, national WiMAX and 2030 medals", () => {
  const s = newGame(),
    m = s.markets[0],
    x = Object.values(s.rivals[0].markets)[0];
  const has = (id) => achievements.find((a) => a.id === id).earned(s);
  x.tech = "x";
  m.layers.push({ tech: "x", band: "850", mhz: 1.25 });
  s.month = (2008 - 1995) * 12;
  const month = () => {
    track(s, s.history[0]);
    s.month++;
  };
  month();
  assert.ok(!has("last"));
  x.tech = "lte";
  m.layers.push({ tech: "revB", band: "850", mhz: 3.75 });
  assert.ok(has("last") && has("revB"));
  s.researched.push("factory");
  assert.ok(has("factory"));
  for (let i = 1; i < 239; i++) month();
  assert.ok(!has("eol"));
  month();
  assert.ok(has("eol"));
  for (let i = 0; i < 35; i++) month();
  assert.ok(!has("reports"));
  month();
  assert.ok(has("reports"));
  for (const r of s.markets.slice(0, 9)) {
    r.subs = 1;
    r.profit = 1;
    r.layers.push({ tech: "wimax", band: "2500", mhz: 10 });
  }
  assert.ok(has("wimax"));
});
test("nationwide campaign launches standalone 5G and continues past the last vendor dates", () => {
  let s = newGame(101);
  for (let i = 0; i < 840 && !s.end; i++) {
    for (const id of [
      "a",
      "x",
      "lte",
      "volte",
      "nsa",
      "sa",
      "handsets",
      "factory",
    ])
      if (startResearch(s, id)) break;
    if (s.cash > 5e6) {
      const m = s.markets.find((m) => !m.sites);
      if (m)
        for (const tech of ["x", "a", "amps"])
          if (invest(s, m, { type: "launch", tech, band: "850" })) break;
    }
    for (const m of s.markets.filter((m) => m.sites)) {
      const live = (t) => m.layers.some((l) => l.tech === t);
      if (s.cash > 3e6 && m.level < 4 && s.researched.includes("x"))
        invest(s, m, { type: "upgrade" });
      for (const tech of ["a", "x", "lte", "volte", "nsa", "sa"]) {
        if (live(tech) || !s.researched.includes(tech) || s.cash < 1e6)
          continue;
        const band = ["nsa", "sa"].includes(tech)
          ? "3500"
          : ["lte", "volte"].includes(tech)
            ? "1900"
            : "850";
        if (!invest(s, m, { type: "deploy", tech, band }) && m.level === 4)
          invest(s, m, { type: "license", band });
      }
      if (stats(s, m).util > 0.82 && m.sites < 55 && s.cash > 2e6)
        invest(s, m, { type: "build", count: 3 });
    }
    const devices = catalog(s).filter((d) => available(s, d));
    s.phones = [
      ...new Set(
        s.markets
          .filter((m) => m.sites)
          .map((m) => devices.filter((d) => compatible(m, d)).at(-1)?.id)
          .filter(Boolean),
      ),
    ];
    tick(s);
    if (i % 120 === 0) s = load(JSON.stringify(s));
  }
  assert.equal(s.month, 840);
  assert.ok(s.achievements.includes("nation") && s.achievements.includes("5g"));
  assert.ok(s.cash > 0 && total(s) > 100000);
});

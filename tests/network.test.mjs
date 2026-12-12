import { test } from "node:test";
import assert from "node:assert/strict";
import { newGame } from "../lib/engine.js";
import {
  stats,
  quote,
  invest,
  available,
  startResearch,
  researchTick,
  free,
  projects,
  techs,
} from "../lib/network.js";

test("site expansion raises coverage and reduces congestion at a cost", () => {
  const s = newGame(84),
    m = s.markets[0],
    before = stats(s, m),
    cash = s.cash;
  const order = { type: "build", count: 3 };
  const q = quote(s, m, order);
  assert.equal(s.cash, cash);
  assert.equal(m.sites, 8);
  assert.ok(invest(s, m, order));
  const after = stats(s, m);
  assert.equal(s.cash, cash - q.price);
  assert.ok(
    after.voice > before.voice &&
      after.coverage > before.coverage &&
      after.util < before.util &&
      after.cost > before.cost,
  );
  assert.equal(quote(s, m, { type: "build", count: -1 }), null);
});

test("finite 850 airwaves are shared with competitors and radio layers", () => {
  const s = newGame(),
    m = s.markets[0];
  s.cash = 1e8;
  assert.equal(available(s, m, "850"), 10);
  const order = { type: "license", band: "850" };
  assert.ok(invest(s, m, order));
  assert.ok(invest(s, m, order));
  assert.equal(available(s, m, "850"), 0);
  assert.equal(invest(s, m, order), false);
  const radio = { type: "deploy", tech: "amps", band: "850" };
  while (free(m, "850") > 0) assert.ok(invest(s, m, radio));
  assert.equal(invest(s, m, radio), false);
  assert.equal(invest(s, m, { ...order, band: "700" }), false);
  assert.ok(invest(s, m, { ...order, band: "1900" }));
  assert.equal(invest(s, m, { ...radio, band: "1900" }), false);
});

test("lab lead times, multi-standard operation and indefinite legacy support", () => {
  const s = newGame(),
    m = s.markets[0];
  const order = { type: "deploy", tech: "a", band: "850" };
  assert.equal(invest(s, m, order), false);
  assert.equal(startResearch(s, "x"), false);
  assert.ok(startResearch(s, "a"));
  assert.equal(startResearch(s, "a"), false);
  for (let i = 0; i < projects.find((p) => p.id === "a").months; i++)
    researchTick(s);
  assert.ok(invest(s, m, order));
  assert.equal(free(m, "850"), 3.75);
  assert.equal(m.layers.length, 2);
  s.month = 1200;
  const unsupported = stats(s, m);
  assert.equal(unsupported.unsupported, 2);
  s.researched.push("factory", "core");
  const extended = stats(s, m);
  assert.equal(extended.unsupported, 0);
  assert.ok(
    extended.voice > unsupported.voice && extended.cost < unsupported.cost,
  );
});

test("LTE requires modern backhaul, VoLTE shares its channel, anchors are protected", () => {
  const s = newGame(),
    m = s.markets[0];
  s.cash = 1e8;
  s.month = 360;
  s.researched = techs.map((t) => t.id);
  const deploy = (tech) => invest(s, m, { type: "deploy", tech, band: "850" });
  const retire = (index) => invest(s, m, { type: "retire", index });
  assert.equal(deploy("lte"), false);
  assert.equal(retire(0), false);
  assert.ok(invest(s, m, { type: "upgrade" }));
  assert.ok(invest(s, m, { type: "upgrade" }));
  assert.equal(deploy("volte"), false);
  assert.ok(deploy("lte"));
  assert.equal(retire(0), false);
  assert.ok(deploy("volte"));
  assert.equal(free(m, "850"), 0);
  assert.equal(deploy("volte"), false);
  assert.equal(retire(1), false);
  assert.ok(retire(0));
  assert.ok(stats(s, m).voice > 0);
  assert.equal(free(m, "850"), 5);
});

test("expansion launches one network and debits the quoted cost exactly once", () => {
  const s = newGame(),
    m = s.markets[1],
    before = s.cash;
  const order = { type: "launch", tech: "amps", band: "850" };
  const q = quote(s, m, order);
  assert.ok(invest(s, m, order));
  assert.equal(invest(s, m, order), false);
  assert.equal(s.cash, before - q.price);
  assert.equal(m.sites, 4);
  assert.equal(free(m, "850"), 0);
});

import { tick } from "../lib/engine.js";

import { catalog, available as onSale, compatible } from "../lib/customers.js";
import { eventDetails, resolveEvent } from "../lib/events.js";
test("regional CDMA strategy can stay profitable through 2045 without a forced sunset", () => {
  const s = newGame(57),
    m = s.markets[0];
  for (let i = 0; i < 600 && !s.end; i++) {
    if (s.pending) resolveEvent(s, eventDetails(s).choices.length - 1);
    for (const t of [
      "a",
      "x",
      "do",
      "revA",
      "factory",
      "handsets",
      "core",
      "adv",
    ])
      if (startResearch(s, t)) break;
    const launched = (t) => m.layers.some((l) => l.tech === t);
    if (s.researched.includes("x") && m.level === 1)
      invest(s, m, { type: "upgrade" });
    for (const tech of ["a", "x", "do", "revA", "adv"])
      if (!launched(tech)) invest(s, m, { type: "deploy", tech, band: "850" });
    if (launched("x") && launched("amps"))
      invest(s, m, { type: "retire", index: 0 });
    if (stats(s, m).util > 0.9 && m.sites < 30 && s.cash > 900000)
      invest(s, m, { type: "build", count: 3 });
    const device = catalog(s)
      .filter((d) => onSale(s, d) && compatible(m, d))
      .at(-1);
    if (device) s.phones = [device.id];
    tick(s);
  }
  assert.equal(s.month, 600);
  assert.ok(s.researched.includes("handsets") && s.researched.includes("core"));
  assert.ok(m.layers.some((l) => l.tech === "x"));
  assert.ok(s.history.slice(-12).reduce((sum, h) => sum + h.profit, 0) > 0);
});

// SPDX-License-Identifier: LicenseRef-MITNC-1.0
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, tick, account } from "../lib/engine.js";
import {
  eventsTick,
  eventDetails,
  resolveEvent,
  effect,
  stories,
} from "../lib/events.js";
import { load } from "../lib/save.js";
import { catalog, compatible, available as onSale } from "../lib/customers.js";
import {
  stats,
  bands,
  available,
  invest,
  startResearch,
} from "../lib/network.js";

test("A decision survives saving, defaults only at its deadline and expires after the stated term", () => {
  const start = newGame();
  start.pending = "outage";
  start.pendingSince = 0;
  const s = load(JSON.stringify(start));
  assert.equal(eventDetails(s).title, "A very quiet morning");
  tick(s);
  tick(s);
  assert.equal(s.pending, "outage");
  tick(s);
  assert.equal(s.pending, "");
  assert.equal(effect(s, "capacity"), -0.35);
  const reduced = stats(s, s.markets[0]).voice;
  tick(s);
  assert.equal(effect(s, "capacity"), -0.35);
  tick(s);
  assert.equal(effect(s, "capacity"), 0);
  assert.ok(stats(s, s.markets[0]).voice > reduced);
});

test("Auction settles once against a finite license pool and enforces affordability", () => {
  const s = newGame();
  s.pending = "auction";
  const m = s.markets[0];
  const lot = eventDetails(s);
  const band = lot.subject.slice(m.name.length);
  const before = available(s, m, band);
  s.cash = 0;
  assert.equal(resolveEvent(s, 0), false);
  assert.equal(available(s, m, band), before);
  s.cash = lot.choices[0].cost;
  assert.equal(resolveEvent(s, 0), true);
  assert.equal(s.cash, 0);
  assert.equal(available(s, m, band), before - bands[band].lot);
  assert.equal(resolveEvent(s, 0), false);
});

test("Pirate Edition can survive a decade with active management, including a mid-run save", () => {
  let s = newGame(7822, "Whalebone", "Normal", true);
  s.security = 2;
  let decisions = 0;
  for (let i = 0; i < 120; i++) {
    assert.equal(s.end, "");
    if (i === 60) s = load(JSON.stringify(s));
    if (s.pending) {
      const fallback = eventDetails(s).choices.length - 1;
      const primary = ["pirate", "clone", "outage"].includes(s.pending);
      assert.ok(resolveEvent(s, primary ? 0 : fallback));
      decisions++;
    }
    const m = s.markets[0];
    if (i === 1) startResearch(s, "a");
    if (s.researched.includes("a") && !m.layers.some((l) => l.tech === "a"))
      invest(s, m, { type: "deploy", tech: "a", band: "850" });
    if (m.sites < 18 && s.cash > 850000 && stats(s, m).util > 0.85)
      invest(s, m, { type: "build", count: 3 });
    const d = catalog(s)
      .filter((d) => onSale(s, d) && compatible(m, d))
      .at(-1);
    if (d) s.phones = [d.id];
    tick(s);
  }
  assert.ok(decisions >= 18);
  assert.ok(s.achievements.includes("flag"));
  assert.ok(s.cash > 0);
});

test("Acquisition is voluntary and final. Ignoring the bid preserves the run", () => {
  const s = newGame();
  s.month = 48;
  s.pending = "acquisition";
  s.pendingSince = 45;
  const accepted = structuredClone(s);
  assert.equal(resolveEvent(accepted, 0), true);
  assert.match(accepted.end, /Acquired/);
  tick(accepted);
  assert.equal(accepted.month, 48);
  eventsTick(s);
  assert.equal(s.end, "");
  assert.equal(s.pending, "");
});

test("Every event has a free, non-terminal fallback and each choice resolves independently", () => {
  for (const [id, factory] of Object.entries(stories)) {
    const s = newGame();
    s.cash = 1e8;
    s.pirate = true;
    s.roaming = "Wholesale";
    s.prepaid = true;
    s.month = id === "handset" ? 0 : id === "sunset" ? 156 : 300;
    s.markets[0].layers.push({ tech: "x", band: "850", mhz: 1.25 });
    if (id === "enterprise")
      s.markets[0].layers.push({ tech: "lte", band: "1900", mhz: 5 });
    s.markets[1].sites = s.markets[3].sites = 2;
    s.pending = id;
    const story = factory(s);
    assert.ok(story, id);
    const fallback = story.choices.at(-1);
    assert.equal(fallback.cost, 0, id);
    assert.ok(!fallback.final, id);
    for (const [i, c] of story.choices.entries()) {
      const branch = structuredClone(s);
      assert.equal(resolveEvent(branch, i), true, id);
      assert.equal(branch.cash, s.cash - c.cost);
      assert.equal(branch.pending, "");
      assert.ok(Number.isFinite(account(branch, false).profit));
    }
  }
});

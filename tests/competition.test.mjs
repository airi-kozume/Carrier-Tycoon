import test from "node:test";
import assert from "node:assert/strict";
import { newGame } from "../lib/engine.js";
import { compete, pressure, rivalMHz, rivalSize } from "../lib/competition.js";
import { bands, techs } from "../lib/network.js";

test("local rates and roaming affect player growth", () => {
  const s = newGame(12),
    m = s.markets[0];
  const incumbent = s.rivals[0];
  const initial = pressure(s, m);
  incumbent.price += 17;
  assert.ok(pressure(s, m) > initial);
  incumbent.price -= 17;
  incumbent.roaming = true;
  assert.ok(pressure(s, m) < initial);
});
test("insolvency transfers customers, licenses and exclusive rights", () => {
  const s = newGame(12),
    m = s.markets[0];
  const target = s.rivals[0],
    buyer = s.rivals[1];
  s.exclusive.peak = { owner: target.name, until: 8 };
  target.cash = -9000000;
  buyer.cash = 10000000;
  s.month = 1;
  compete(s);
  assert.equal(s.rivals.length, 3);
  assert.ok(buyer.markets[m.name].subs > 0);
  assert.equal(buyer.markets[m.name].bands["850"], 5);
  assert.equal(s.exclusive.peak.owner, buyer.name);
});
test("rivals evolve without overselling spectrum or population across four decades", () => {
  const s = newGame(333);
  const sizes = s.rivals.map(rivalSize);
  let exclusive = false;
  for (s.month = 1; s.month <= 480; s.month++) {
    compete(s);
    if (Object.keys(s.exclusive).length) exclusive = true;
    for (const m of s.markets) {
      let lines = m.subs;
      for (const r of s.rivals) {
        const x = r.markets[m.name];
        if (!x) continue;
        lines += x.subs;
        const t = techs.find((t) => t.id === x.tech);
        assert.ok(t.bands.some((b) => x.bands[b] >= t.mhz));
      }
      assert.ok(lines <= m.pop);
      for (const [b, info] of Object.entries(bands))
        assert.ok(rivalMHz(s, m, b) + (m.bands[b] ?? 0) <= info.total);
    }
  }
  assert.ok(exclusive);
  assert.ok(s.rivals.some((r) => Object.keys(r.markets).length >= 4));
  assert.ok(
    s.rivals.some((r) => Object.values(r.markets).some((x) => x.tech === "sa")),
  );
  assert.notDeepEqual(s.rivals.map(rivalSize), sizes);
});

test("wholesale agreements transfer monthly revenue out of a roaming competitor", () => {
  const local = newGame(314);
  local.rivals[0].roaming = true;
  local.month = 1;
  const partner = structuredClone(local);
  partner.roaming = "Wholesale";
  compete(local);
  compete(partner);
  assert.equal(local.rivals[0].cash - partner.rivals[0].cash, 2250);
});

test("an unrescued insolvency releases the license", () => {
  const s = newGame(14);
  s.rivals = [s.rivals[0]];
  const m = s.markets[0];
  s.rivals[0].cash = -3000000;
  assert.equal(rivalMHz(s, m, "850"), 5);
  compete(s);
  assert.equal(rivalMHz(s, m, "850"), 0);
  assert.equal(s.rivals.length, 0);
  assert.ok(Number.isFinite(pressure(s, m)));
});

test("a negotiated roaming deal is quoted, paid once and requires a host network", async () => {
  const { signPartner, roamingTerms } = await import("../lib/competition.js");
  const s = newGame(314),
    r = s.rivals[0];
  const opening = s.cash;
  assert.equal(signPartner(s, r), false);
  s.roaming = "Wholesale";
  const terms = roamingTerms(s, r);
  assert.ok(terms.payment > 0);
  assert.equal(signPartner(s, r), true);
  assert.equal(signPartner(s, r), false);
  assert.equal(s.cash, opening - terms.fee);
  assert.equal(r.roaming, true);
});

import test from "node:test";
import assert from "node:assert/strict";
import { newGame } from "../lib/engine.js";
import {
  offer,
  costs,
  prototype,
  catalog,
  compatible,
  available,
  fraud,
} from "../lib/customers.js";
import { stats } from "../lib/network.js";
import { customerView } from "../lib/customerView.js";

test("Billing, subsidies and campaigns each affect the product economics", () => {
  const s = newGame(),
    m = s.markets[0];
  const plan = offer(s, m),
    overhead = costs(s).overhead;
  assert.equal(plan.arpu, 55);
  assert.equal(plan.subsidy, 50);
  s.subsidy = 100;
  assert.ok(offer(s, m).appeal > plan.appeal);
  s.prepaid = true;
  assert.ok(offer(s, m).arpu < plan.arpu);
  s.marketing = 2;
  assert.ok(costs(s).overhead > overhead);
  s.roaming = "Wholesale";
  assert.ok(costs(s).wholesale > 0);
});

test("Pirate losses include congestion, protection costs money and improves service", () => {
  const s = newGame(2, "Test", "Normal", true),
    m = s.markets[0];
  const initial = fraud(s),
    load = stats(s, m).util,
    overhead = costs(s).overhead;
  assert.ok(initial > 0.3);
  s.security = 2;
  assert.ok(costs(s).overhead > overhead);
  assert.ok(fraud(s) < initial);
  assert.ok(stats(s, m).util < load);
});

test("Devices require matching tech and band, market rights and supply", () => {
  const s = newGame(),
    m = s.markets[0],
    d = catalog(s)[0];
  assert.ok(compatible(m, d));
  assert.ok(
    !compatible({ ...m, layers: [{ tech: "amps", band: "1900", mhz: 5 }] }, d),
  );
  assert.ok(
    !compatible({ ...m, layers: [{ tech: "x", band: "850", mhz: 5 }] }, d),
  );
  s.exclusive[d.id] = { owner: "Another firm", until: 12 };
  assert.ok(!available(s, d));
  s.month = 12;
  assert.ok(available(s, d));
  s.month = 20 * 12;
  assert.ok(!available(s, d));
  assert.ok(offer(s, m).appeal < 0.4);
  s.researched.push("handsets");
  assert.ok(available(s, d));
  assert.ok(offer(s, m).appeal > 0.5);
});

test("A private device keeps the radio set selected at commission", () => {
  const s = newGame(),
    m = s.markets[0];
  const { device, fee } = prototype(s, true);
  s.customPhones.push(device.id);
  m.layers.push({ tech: "x", band: "1900", mhz: 5 });
  assert.deepEqual(catalog(s).at(-1), device);
  s.researched.push("handsets");
  assert.ok(prototype(s, true).fee < fee);
});

test("Catalog-to-purchase flow changes supply and inventory cost", () => {
  const s = newGame(),
    controls = new Map();
  const ui = {
    s,
    tab: "Customers",
    sheet: "",
    btn(label, fn) {
      controls.set(label, fn);
      return label;
    },
    open(sheet) {
      ui.sheet = sheet;
    },
    close() {
      ui.sheet = "";
    },
    confirm(title, body, fn) {
      fn();
    },
  };
  function select(label) {
    controls.clear();
    customerView(ui);
    controls.get(label)();
  }
  const base = costs(s).overhead;
  select("Catalog");
  select("$410");
  select("Stock handset");
  assert.ok(s.phones.includes("peak"));
  assert.equal(costs(s).overhead, base + 2400);
  select("Commission a handset");
  select("Commission · $520,000");
  assert.equal(s.customPhones.length, 1);
});

test("Packet add-ons affect bills only with matching data handsets", () => {
  const s = newGame(),
    m = s.markets[0];
  s.month = 6 * 12;
  m.layers.push({ tech: "x", band: "850", mhz: 1.25 });
  s.dataPlan = "Unlimited";
  assert.equal(offer(s, m).arpu, s.price);
  s.phones = ["jade"];
  assert.equal(offer(s, m).arpu, s.price + 12);
  s.dataPlan = "Metered";
  assert.equal(offer(s, m).arpu, s.price - 7);
});

test("Sandbox keeps modern phone supply while legacy production needs research", () => {
  const s = newGame();
  s.month = 120 * 12;
  const active = catalog(s).filter((d) => available(s, d));
  assert.ok(active.some((d) => d.techs.includes("sa")));
  assert.ok(active.every((d) => !d.techs.includes("amps")));
  s.researched.push("handsets");
  assert.ok(
    catalog(s).some((d) => d.techs.includes("amps") && available(s, d)),
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { newGame, tick } from "../lib/engine.js";
import { invest } from "../lib/network.js";
import { collection } from "../lib/milestones.js";
import { load } from "../lib/save.js";
const restore = (s) => load(JSON.stringify(s));
test("If It Ain't Broke unlocks in January 2035 on an existing save", () => {
  const s = newGame();
  delete s.streaks;
  s.month = 478;
  const upgraded = restore(s);
  assert.equal(
    invest(upgraded, upgraded.markets[0], { type: "retire", index: 0 }),
    false,
  );
  tick(upgraded);
  assert.ok(!upgraded.achievements.includes("unbroken"));
  tick(upgraded);
  assert.ok(upgraded.achievements.includes("unbroken"));
});
test("Retiring and replacing a layer permanently breaks eligibility even after news expires", () => {
  const s = newGame();
  s.month = 479;
  s.cash = 1e9;
  const m = s.markets[0];
  const duplicate = { type: "deploy", tech: "amps", band: "850" };
  assert.ok(invest(s, m, duplicate));
  assert.ok(invest(s, m, { type: "retire", index: 1 }));
  assert.ok(invest(s, m, duplicate));
  const old = structuredClone(s);
  delete old.streaks;
  assert.equal(restore(old).streaks.retired, 1);
  s.news = [];
  const upgraded = restore(s);
  tick(upgraded);
  assert.ok(!upgraded.achievements.includes("unbroken"));
});
test("Smithsonian counts distinct families in one market using legal spectrum and equipment", () => {
  const s = newGame();
  s.month = 360;
  s.cash = 1e9;
  const m = s.markets[0];
  s.researched.push("a", "b", "x", "do", "revA", "wimax", "lte", "nsa", "sa");
  const buy = (o) => assert.ok(invest(s, m, o), JSON.stringify(o));
  for (let i = 0; i < 3; i++) buy({ type: "upgrade" });
  for (const band of ["2500", "1900", "3500"]) buy({ type: "license", band });
  for (const [tech, band] of [
    ["a", "850"],
    ["b", "850"],
    ["x", "850"],
    ["revA", "850"],
    ["lte", "1900"],
    ["wimax", "2500"],
  ])
    buy({ type: "deploy", tech, band });
  assert.ok(
    invest(s, s.markets[1], { type: "launch", tech: "sa", band: "3500" }),
  );
  assert.deepEqual(collection(s).missing, ["5G"]);
  tick(s);
  assert.ok(!s.achievements.includes("smithsonian"));
  buy({ type: "deploy", tech: "nsa", band: "3500" });
  tick(s);
  assert.ok(s.achievements.includes("smithsonian"));
  assert.ok(restore(s).achievements.includes("smithsonian"));
});

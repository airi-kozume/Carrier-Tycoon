import type { State } from "./types.js";
import { newGame } from "./engine.js";
import { stats, bands, radioById, projects } from "./network.js";
import { offer } from "./customers.js";
import { eventDetails } from "./events.js";
export function validName(n: string) {
  return (
    /^[\p{L}\p{N} .'’-]{1,26}$/u.test(n) &&
    !!n.trim() &&
    !["Kitewire", "Helio Crown", "Rangebell", "PixelSpan"].includes(n)
  );
}
function check(x: unknown): asserts x {
  if (!x) throw Error("Invalid or incompatible save");
}
export function load(raw: string): State {
  check(raw.length < 2000000);
  const s: State = JSON.parse(raw, (key, v) => {
    check(!["__proto__", "constructor", "prototype"].includes(key));
    if (typeof v === "string") check(!v.includes("<"));
    if (typeof v === "number") check(Number.isFinite(v));
    return v;
  });
  if (s.version === 1) {
    s.pirate ??= false;
    s.effects ??= [];
    s.achievements ??= [];
    s.version = 2;
  }
  check(
    s.version === 2 &&
      validName(s.name) &&
      ["Easy", "Normal", "Hard"].includes(s.difficulty),
  );
  function shape(a: any, b: any) {
    if (Array.isArray(b)) {
      check(Array.isArray(a));
      if (b.length) for (const item of a) shape(item, b[0]);
    } else if (b && typeof b === "object") {
      check(a && typeof a === "object" && !Array.isArray(a));
      for (const key of Object.keys(b)) shape(a[key], b[key]);
    } else if (b !== null) check(typeof a === typeof b);
  }
  check(
    s.markets.length > 0 &&
      s.markets[0].sites > 0 &&
      s.markets[0].layers.length > 0,
  );
  const model = newGame();
  const ids = new Set(["amps", ...projects.map((p) => p.id)]);
  check(
    s.researched.every((id) => ids.has(id)) &&
      (!s.project || (ids.has(s.project.id) && s.project.id !== "amps")),
  );
  check(!s.streaks || Object.values(s.streaks).every(Number.isFinite));
  check(
    s.effects.every(
      (e) =>
        Number.isFinite(e.value) &&
        Number.isFinite(e.until) &&
        typeof e.label === "string",
    ),
  );
  check(
    Number.isSafeInteger(s.month) &&
      s.month >= 0 &&
      Number.isSafeInteger(s.tutorial) &&
      s.tutorial >= 0 &&
      s.tutorial <= 5,
  );
  check(
    Object.values(s.exclusive).every(
      (d) => Number.isFinite(d.until) && typeof d.owner === "string",
    ),
  );
  check(new Set(s.markets.map((m) => m.name)).size === s.markets.length);
  const holdings = (b: Record<string, number>) =>
    Object.entries(b).every(
      ([k, n]) => Object.hasOwn(bands, k) && Number.isFinite(n) && n >= 0,
    );

  const { markets, rivals, streaks: defaults, ...rest } = model;
  shape(s, rest);
  check(
    s.markets.length === markets.length &&
      s.history.length > 0 &&
      [0, 1, 2].includes(s.security) &&
      [0, 1, 2, 3].includes(s.marketing),
  );
  check(
    !s.project ||
      (typeof s.project.id === "string" && Number.isInteger(s.project.left)),
  );
  for (const [i, m] of s.markets.entries()) {
    shape(m, { ...markets[i], bands: {}, layers: markets[0].layers });
    check(
      markets.some((x) => x.name === m.name && x.type === m.type) &&
        holdings(m.bands) &&
        (!m.sites || m.layers.length > 0) &&
        m.pop > 0 &&
        m.subs >= 0,
    );
    for (const l of m.layers)
      check(Object.hasOwn(radioById, l.tech) && Object.hasOwn(bands, l.band));
    check(
      Number.isFinite(stats(s, m).util) && Number.isFinite(offer(s, m).appeal),
    );
  }
  for (const r of s.rivals) {
    shape(r, { ...rivals[0], markets: {} });
    for (const m of Object.values(r.markets))
      check(
        Object.hasOwn(radioById, m.tech) &&
          Number.isFinite(m.subs) &&
          holdings(m.bands) &&
          Number.isFinite(m.coverage),
      );
  }
  if (s.pending && !eventDetails(s)) {
    s.pending = "";
    delete s.pendingSince;
  }
  // Earlier builds only retained the latest 80 headlines. Preserve eligibility
  // unless an actual retirement or a missing founding AMPS layer proves otherwise.
  const streaks = (s.streaks ??= {});
  streaks.retired ??= Number(
    !s.markets[0].layers.some((l) => l.tech === "amps") ||
      s.news.some((n) => n.icon === "tower" && n.title.includes(" • Retire ")),
  );
  return s;
}

import type { State } from "./types.js";
export function year(s: State) {
  return 1995 + Math.floor(s.month / 12);
}
export function date(month: number) {
  return (
    "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[
      ((month % 12) + 12) % 12
    ] +
    " " +
    (1995 + Math.floor(month / 12))
  );
}
export function money(n: number) {
  return (n < 0 ? "−" : "") + "$" + num(Math.abs(n));
}
export function num(n: number) {
  return Math.round(n).toLocaleString("en-US");
}
export function rand(s: State) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
export function news(s: State, title: string, body: string, icon = "news") {
  s.news.unshift({ month: s.month, title, body, icon });
  s.news.length = Math.min(s.news.length, 80);
}
export function total(s: State) {
  return s.markets.reduce((a, m) => a + m.subs, 0);
}
export function effect(
  s: State,
  kind: import("./types.js").Effect["kind"],
): number {
  return s.effects.reduce(
    (n, e) => n + (e.kind === kind && e.until > s.month ? e.value : 0),
    0,
  );
}

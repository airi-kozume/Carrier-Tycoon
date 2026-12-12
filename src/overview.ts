import { icon, type UI } from "./ui.js";
import { num, date, total, money, news } from "./util.js";
import { stats, radioById } from "./network.js";
import { offer } from "./customers.js";
import { account } from "./engine.js";
import { describe, eventDetails } from "./events.js";
import type { Report, State } from "./types.js";

export function short(n: number, cash = true) {
  let scale =
    Math.abs(n) >= 1e9
      ? 1e9
      : Math.abs(n) >= 1e6
        ? 1e6
        : Math.abs(n) >= 1000
          ? 1000
          : 1;
  return (
    (n < 0 ? "−" : "") +
    (cash ? "$" : "") +
    +(Math.abs(n) / scale).toFixed(scale >= 1e6 ? 2 : scale > 1 ? 1 : 0) +
    (
      { 1: "", 1000: "K", 1000000: "M", 1000000000: "B" } as Record<
        number,
        string
      >
    )[scale]
  );
}
let metric: "subs" | "profit" | "revenue" = "subs",
  forecast = true,
  auto = true;
function chart({ s, btn }: UI) {
  if (auto) forecast = s.month < 4;
  let rows = s.history.slice(-13),
    start = s.month - rows.length + 1;
  if (forecast) {
    const copy = structuredClone(s);
    start = s.month;
    rows = [s.history.at(-1)!];
    for (let i = 0; i < 12; i++) {
      rows.push(account(copy, true));
      copy.month++;
      copy.effects = copy.effects.filter((e) => e.until > copy.month);
    }
  }
  const values = rows.map((r) => r[metric]),
    min = Math.min(...values),
    max = Math.max(...values);
  const step = Math.max(1, Math.ceil((max - min) / 4)),
    lo = min - step * 0.5,
    hi = max + step * 0.5;
  const xs = values.map((_, i) => (i * 400) / Math.max(1, values.length - 1)),
    ys = values.map((v) => ((hi - v) * 128) / (hi - lo));
  const path = xs.map((x, i) => (i ? "L" : "M") + x + " " + ys[i]).join(" ");
  const fmt = (v: number) => (metric === "subs" ? num(v) : short(v));
  const ticks = [0, 1, 2, 3, 4];
  return `<section class="card graph">
 <div class="row"><h2>${metric === "subs" ? "Subscribers" : metric === "profit" ? "Net profit" : "Revenue"}</h2>
 ${btn(
   (forecast ? "Forecast" : "History") + " ▾",
   () => {
     forecast = !forecast;
     auto = false;
   },
   "switch",
 )}</div>
 <div class="row"><div class="legend">${forecast ? "12-month projection" : "Monthly results"}</div>
 ${btn(metric === "subs" ? "Financials " + icon("arrow") : metric === "profit" ? "Revenue " + icon("arrow") : "Subscribers " + icon("arrow"), () => (metric = metric === "subs" ? "profit" : metric === "profit" ? "revenue" : "subs"), "plain small accent")}</div>
 <div class="plot"><svg viewBox="0 0 400 128" preserveAspectRatio="none" role="img" aria-label="${fmt(values[0])} to ${fmt(values.at(-1)!)}">
 <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#fa762d" stop-opacity=".32"/><stop offset="1" stop-color="#fa762d" stop-opacity=".02"/></linearGradient></defs>
 ${ticks.map((i) => `<path d="M0 ${i * 32}h400" stroke="var(--line)" stroke-dasharray="4 4"/>`).join("")}
 <path d="${path} V128H0Z" fill="url(#area)"/><path d="${path}" fill="none" stroke="#f77630" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
 </svg><i style="top:${ys.at(-1)! / 1.28}%;left:${xs.at(-1)! / 4}%"></i>
 ${ticks.map((i) => `<span style="top:${i * 25}%">${fmt(hi - ((hi - lo) * i) / 4)}</span>`).join("")}</div>
 <div class="axis">${Array.from(
   new Set(ticks.map((i) => Math.round((i * (rows.length - 1)) / 4))),
 )
   .map(
     (i) =>
       `<span>${date(start + i).slice(0, 3)} ’${date(start + i).slice(-2)}</span>`,
   )
   .join("")}</div>
 </section>`;
}
export function feed({ s }: UI, limit = 80) {
  return s.news
    .slice(0, limit)
    .map(
      (n) =>
        `<article><em class="tile ${n.icon === "alert" ? "red" : n.icon === "award" ? "gold" : n.icon === "tower" ? "blue" : "lav"}">${icon(n.icon)}</em><div><b>${n.title}</b><p>${n.body}</p></div><small>${date(n.month)}</small></article>`,
    )
    .join("");
}
export function finance({ s, btn, confirm, close }: UI) {
  const r = s.history.at(-1)!;
  const row = (name: string, n: number) =>
    `<div class="row"><span>${name}</span><b>${money(n)}</b></div>`;
  const cap = Math.max(1500000, Math.floor((total(s) * 480) / 250000) * 250000);
  function change(n: number) {
    confirm(
      n > 0 ? "Draw credit" : "Repay loan",
      money(Math.abs(n)) +
        " · Monthly interest changes by " +
        money(n * 0.0075) +
        ".",
      () => {
        s.debt += n;
        s.cash += n;
        news(
          s,
          n > 0 ? "Credit drawn" : "Debt repaid",
          money(Math.abs(n)) + " · Outstanding " + money(s.debt),
          "cash",
        );
        close();
      },
    );
  }
  return `<h2>Finances</h2><p>${date(s.month)} · ${s.month ? "Monthly statement" : "Opening run rate"}</p>
 <section class="card stack">${row("Service billings", r.revenue + r.fraud - r.wholesale)}${row("Lost to fraud", -r.fraud)}${row("Wholesale", r.wholesale)}${row("Revenue", r.revenue)}
 <hr>${row("Network & service", -r.network)}${row("Handset subsidies", -r.devices)}${row("Corporate & sales", -r.overhead)}${row("Interest", -r.interest)}
 <hr>${row("Net profit", r.profit)}</section>
 <section class="card stack">${row("Cash on hand", s.cash)}${row("Debt", s.debt)}${row("Credit limit", cap)}
 <p>Interest costs 0.75% a month. One-time purchases come out of cash immediately. End a month below −$250,000 and creditors take over.</p>
 <div class="grid">${btn("Borrow $250K", () => change(250000), "primary", s.debt + 250000 > cap)}${btn("Repay $250K", () => change(-250000), "", s.cash < 250000 || s.debt < 250000)}</div></section>
 <p>Forecasts hold competition and your current strategy steady. Actual costs include new subscriptions, events and changes in demand.</p>`;
}
export function overview(ui: UI, go: (tab: string) => void) {
  const { s, btn, open } = ui,
    r = s.history.at(-1)!,
    ms = s.markets.filter((m) => m.sites),
    nets = ms.map((m) => stats(s, m));
  const avg = (k: "coverage" | "reliability") =>
    nets.reduce((a, n, i) => a + n[k] * ms[i].pop, 0) /
    ms.reduce((a, m) => a + m.pop, 0);
  const util = Math.max(...nets.map((n) => n.util));
  const line = (name: string, value: number, color: string) =>
    `<div><div class="row"><span>${name}</span><b>${+(value * 100).toFixed(1)}%</b></div><div class="bar"><i style="background:${color};width:${Math.min(value * 100, 100)}%"></i></div></div>`;
  const tile = (
    name: string,
    value: string,
    img: string,
    tint: string,
    cls = "",
    target = "finance",
  ) =>
    btn(
      `<em class="tile ${tint}">${icon(img)}</em><div><span>${name}</span><strong class="${cls}">${value}</strong></div>`,
      () => open(target),
      "card stat",
    );
  const event = eventDetails(s);
  const shortage = ms.find((m) => offer(s, m).appeal < 0.35);
  const stressed = ms[nets.findIndex((n) => n.util > 0.9)];
  const advice = shortage
    ? ["Customers", shortage.name + " needs compatible handsets"]
    : stressed
      ? ["Network", stressed.name + " is above 90% load"]
      : s.pirate && !s.security
        ? ["Customers", "Cloned phones are eating into revenue"]
        : null;
  return `<div class="hero">
 <div class="tier"><i></i>${s.pirate ? "Pirate Edition" : ms.length >= 9 ? "National carrier" : ms.length >= 4 ? "Multi-region carrier" : "Regional carrier"}</div>
 <h1>${s.name}</h1>
 <div class="location">${icon("pin")}${ms.length === 1 ? ms[0].name : ms.length + " markets"} <span>•</span> ${ms.length === 1 ? radioById[ms[0].layers.at(-1)!.tech].name : ms.reduce((a, m) => a + m.sites, 0) + " sites"}</div>
 ${btn(icon("award") + "<span>Achievements</span>", () => open("achievements"), "trophy")}</div>
 ${event ? btn(icon("alert") + event.title + icon("arrow"), () => open("event"), "primary wide notice") : ""}
 ${s.cash < 0 ? btn("Overdraft • Review finances", () => open("finance"), "danger wide notice") : ""}
 ${advice ? btn(icon("alert") + advice[1] + icon("arrow"), () => go(advice[0]), "wide guide accent") : ""}
 <div class="stats">${tile("Revenue", short(r.revenue), "up", "green")}${tile("Expenses", short(r.expenses), "down", "red")}${tile("Net profit", (r.profit > 0 ? "+" : "") + short(r.profit), "dollar", "blue", r.profit >= 0 ? "good" : "bad")}${tile("Satisfaction", r.satisfaction + "%", "smile", "lav", "", "growth")}</div>
 <div class="split">${chart(ui)}
 <section class="card health"><div class="row"><h2>Network health</h2>${btn("Manage " + icon("arrow"), () => go("Network"), "plain accent small")}</div>
 ${line("Coverage", avg("coverage"), "#5584eb")}${line("Peak utilization", util, util > 0.9 ? "#ed5353" : "#f98b3f")}${line("Reliability", avg("reliability"), "#20b384")}
 <div class="row summary"><span>${icon("tower")} ${ms.reduce((a, m) => a + m.sites, 0)} sites</span><span>${icon("globe")} ${ms.length} market${ms.length > 1 ? "s" : ""}</span></div></section></div>
 ${s.effects.length ? '<section class="card"><h3>Active effects</h3>' + s.effects.map((e) => "<p>" + e.label + " · " + describe(e) + " through " + date(e.until - 1) + "</p>").join("") + "</section>" : ""}
 <section class="card"><div class="row"><h2>Industry news</h2>${btn("View all " + icon("arrow"), () => open("news"), "plain small accent")}</div>${feed(ui, 4)}</section>`;
}

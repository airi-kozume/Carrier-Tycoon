import type { UI } from "./ui.js";
import { icon } from "./ui.js";
import type { Market } from "./types.js";
import type { Order } from "./network.js";
import {
  bands,
  bandList,
  techs,
  radioById as radio,
  projects,
  quote,
  stats,
  available,
  free,
  invest,
  startResearch,
  supported,
} from "./network.js";
import { num, money, year } from "./util.js";

const pct = (v: number) => Math.round(v * 100) + "%";
const meter = (v: number, label: string, bad = false) =>
  `<div><div class="row small"><span>${label}</span><b class="${bad ? "bad" : ""}">${pct(v)}</b></div><div class="bar"><i style="width:${pct(Math.min(1, v))}"></i></div></div>`;
const frequencies = (m: Market) =>
  Object.keys(m.bands)
    .map((id) => `${bands[id].name} · ${m.bands[id]} MHz`)
    .join(" / ");
const names = (m: Market) =>
  [...new Set(m.layers.map((l) => radio[l.tech].name))].join(" + ");
const efficiency = (id: string) => {
  const t = radio[id];
  return `<p>${t.description}</p>
 <p class="small muted">Tier ${t.level} • ${t.mhz ? t.mhz + " MHz" : "Shared spectrum"}${t.anchor ? " • Requires active " + radio[t.anchor].name : ""}<br>${t.bands.map((b) => bands[b].name).join(" / ")}</p>
 ${t.mhz ? `<p class="small">Per site · ${num(t.voice)} voice / ${num(t.data)} data units · ${pct(t.reach)} reach</p>` : ""}
 <p class="small muted">${money(t.cost)} per site • ${money(t.power)} power + ${money(t.maintenance)} upkeep per month. Standard support to ${t.until - 1} (estimate).</p>`;
};

function research({ s, btn, open, sheet, close, confirm }: UI) {
  const project = projects.find((p) => p.id === s.project?.id);
  const complete = (id: string) => s.researched.includes(id);
  if (sheet) {
    const p = projects.find((p) => p.id === sheet.split("-")[1])!;
    const done = complete(p.id);
    const blocked = p.requires && !complete(p.requires);
    const label = done
      ? "Researched"
      : year(s) < p.year
        ? "Available in " + p.year
        : blocked
          ? "Research " +
            projects.find((t) => t.id === p.requires)!.name +
            " first"
          : project
            ? "Lab occupied"
            : s.cash < p.cost
              ? "Insufficient cash"
              : "Start research · " + money(p.cost);
    return `<h2>${p.name}</h2><div class="stack"><span class="muted">${p.fiction ? "Alternative history · Fictional" : "Historical standard"} • ${p.year}</span>
   ${p.fiction ? `<p>${p.description}</p>` : efficiency(p.id)}
   <b>${p.months} months • ${money(p.cost)}</b>
   ${btn(
     label,
     () =>
       confirm(
         "Research " + p.name + "?",
         `Pay ${money(p.cost)} now. The lab will be busy for ${p.months} months.`,
         () => {
           startResearch(s, p.id);
           close();
         },
       ),
     "primary wide",
     !!(done || blocked || project || year(s) < p.year || s.cash < p.cost),
   )}
  </div>`;
  }
  const list = (items: typeof projects) =>
    items
      .map(
        (
          p,
        ) => `<div class="card"><div class="row"><div><b>${p.name}</b><div class="muted small">${p.fiction ? "Fictional • " : ""}${p.year} • ${money(p.cost)} • ${p.months} mo</div></div>
 ${btn("View " + icon("arrow"), () => open("lab-" + p.id))}
 </div><p class="small">${p.description}</p>
 ${p.requires && !complete(p.requires) ? `<div class="small accent">Requires ${projects.find((t) => t.id === p.requires)!.name}</div>` : ""}</div>`,
      )
      .join("");
  const ready = projects.filter(
    (p) => !complete(p.id) && p !== project && p.year <= year(s),
  );
  const upcoming = projects.filter((p) => p.year > year(s));
  return `<div class="card stack">
 <div class="row"><b>${icon("research")} ${project ? project.name : "Engineering lab"}</b><span class="pill">${project ? s.project!.left + " mo left" : "Idle"}</span></div>
 ${project ? meter(1 - s.project!.left / project.months, "Progress") : '<div class="muted small">Research a standard here, then deploy it in Network. Existing radios can stay active.</div>'}
 </div>
 ${ready.length ? "<h3>Available now</h3>" + list(ready) : ""}
 ${upcoming.length ? "<h3>Roadmap</h3>" + list(upcoming.slice(0, 2)) + (upcoming.length > 2 ? '<details><summary style="min-height:44px">Later projects (' + (upcoming.length - 2) + ")</summary>" + list(upcoming.slice(2)) + "</details>" : "") : ""}
 <h3>Completed</h3>${list(projects.filter((p) => complete(p.id)))}`;
}

function manager(ui: UI, m: Market) {
  const { s, btn, confirm, close, open } = ui;
  const a = stats(s, m);
  function button(order: Order, label: string, cls = "wide") {
    const q = quote(s, m, order);
    if (!q) return "";
    const b = stats(s, q.next);
    const warning =
      order.type === "retire" &&
      !s.streaks?.retired &&
      !s.achievements.includes("unbroken")
        ? "Retiring this layer ends your chance at If It Ain't Broke for this run. "
        : "";
    const change =
      warning +
      `${money(q.price)} upfront. Network cost ${money(a.cost)} → ${money(b.cost)}/mo. Coverage ${pct(a.coverage)} → ${pct(b.coverage)}. Voice lines ${num(a.voice)} → ${num(b.voice)}. Data units ${num(a.data)} → ${num(b.data)}. Utilization ${pct(a.util)} → ${pct(b.util)}.`;
    return btn(
      label + " · " + money(q.price),
      () =>
        confirm(q.title + " in " + m.name + "?", change, () => {
          invest(s, m, order);
          close();
        }),
      cls,
      s.cash < q.price,
    );
  }
  const section = ui.sheet.split("-")[0];
  const heading = `<h2>${m.name}</h2>`;
  if (!m.sites) {
    const offers = techs
      .filter((t) => t.voice > 0 && s.researched.includes(t.id))
      .map((t) =>
        t.bands
          .map((band) => {
            const order: Order = { type: "launch", tech: t.id, band };
            const q = quote(s, m, order);
            if (!q) return "";
            return `<div class="card stack"><b>${t.name} • ${bands[band].name}</b><div class="small muted">${pct(stats(s, q.next).coverage)} coverage • ${q.next.bands[band]} MHz</div>${button(order, "Launch")}</div>`;
          })
          .join(""),
      )
      .join("");
    return (
      heading +
      "<p>Launch with four sites and a local license. Make sure your phones support the new network.</p>" +
      (offers ||
        "<p>Compatible spectrum sold out. Research another voice standard.</p>")
    );
  }
  const go = (page: string) => () => open(page + "-" + s.markets.indexOf(m));
  const back = btn("‹ " + m.name, go("region"), "plain");
  if (section === "licenses") {
    return (
      back +
      '<h2>Buy spectrum</h2><p class="small muted">Holdings are shared across your sites. Paired licenses show MHz per direction.</p>' +
      bandList
        .filter((b) => b.year <= year(s))
        .map(
          (
            b,
          ) => `<div class="card stack"><div class="row"><b>${b.name}</b><span>${available(s, m, b.id)} MHz left</span></div>
  ${meter(1 - available(s, m, b.id) / b.total, "Licensed by all carriers")}
  <div class="small muted">${free(m, b.id)} of ${m.bands[b.id] || 0} MHz owned free • ${pct(b.reach)} reach<br>${techs
    .filter((t) => t.bands.includes(b.id) && t.year <= year(s) && t.mhz)
    .map((t) => t.name)
    .join(", ")}</div>
  ${button({ type: "license", band: b.id }, "Buy " + b.lot + " MHz") || "Sold out"}</div>`,
        )
        .join("")
    );
  }
  if (section === "radios") {
    const ready = techs.filter((t) => s.researched.includes(t.id));
    return (
      back +
      "<h2>Deploy radios</h2><p>Each channel adds capacity across all sites. Research more standards in the lab.</p>" +
      ready
        .map(
          (t) => `<div class="card stack"><b>${t.name}</b>${efficiency(t.id)}
  ${
    t.bands
      .map((band) =>
        button({ type: "deploy", tech: t.id, band }, bands[band].name),
      )
      .join("") ||
    (m.level < t.level
      ? "Upgrade infrastructure first"
      : !t.mhz && m.layers.some((l) => l.tech === t.id)
        ? "Active"
        : t.anchor && !m.layers.some((l) => l.tech === t.anchor)
          ? "Missing anchor network"
          : "No compatible spectrum free")
  }</div>`,
        )
        .join("") +
      btn("Buy spectrum", go("licenses"), "wide")
    );
  }
  return (
    heading +
    `<div class="stack">
 <div class="grid">${meter(a.coverage, "Coverage")}${meter(a.util, "Load", a.util > 0.85)}</div>
 <div class="small muted">${m.sites} sites • Tier ${m.level} • ${money(a.cost)}/mo<br>Voice ${num(a.voice)} lines • Data ${num(a.data)} units<br>Reliability ${pct(a.reliability)} • Data reach ${pct(a.dataCoverage)}</div>
 <details><summary style="min-height:44px">Traffic breakdown</summary>
 <p class="small">Voice uses ${pct(a.voiceLoad)} of capacity. Data uses ${pct(a.dataLoad)}. The busier service sets load. Fraud and wholesale traffic consume capacity too.</p>
 <p class="small muted">Data units measure how many lines can use a 2005-era data plan. As demand rises you need more units per subscriber. Broadband quality changes signups by ${Math.round((a.dataValue - 1) * 100)}%.</p>
 </details>
 <h3>Expand network</h3>
 ${button({ type: "build", count: 3 }, "Build 3 sites", "primary wide")}
 ${button({ type: "build", count: Math.max(10, Math.round(m.sites * 0.25)) }, "Build " + Math.max(10, Math.round(m.sites * 0.25)) + " sites")}
 ${button({ type: "upgrade" }, "Upgrade to tier " + (m.level + 1))}
 <p class="small muted">Sites increase reach and capacity. Each tier adds 16% of base capacity and supports more radio types.</p>
 <div class="grid">${btn("Buy spectrum", go("licenses"))}${btn("Deploy radios", go("radios"))}</div>
 <h3>Active layers</h3>
 ${m.layers
   .map(
     (
       l,
       index,
     ) => `<div><b>${radio[l.tech].name}</b><p class="small muted">${bands[l.band].name} • ${l.mhz ? l.mhz + " MHz" : "Shared channel"} • ${supported(s, l.tech) ? "Supported" : "Vendor support ended"}</p>
 ${button({ type: "retire", index }, "Retire", "danger wide") || '<span class="small">Required for voice or another layer</span>'}</div>`,
   )
   .join("")}
 </div>`
  );
}

export function networkView(ui: UI) {
  const { s, btn, open, tab, sheet } = ui;
  if ((!sheet && tab === "Research") || sheet.startsWith("lab-"))
    return research(ui);
  if (sheet) return manager(ui, s.markets[Number(sheet.split("-")[1])]);
  function card(m: Market) {
    const a = stats(s, m);
    const rivals = s.rivals
      .filter((r) => r.markets[m.name])
      .map((r) => r.name)
      .join(", ");
    const go = () => open("region-" + s.markets.indexOf(m));
    return `<div class="card stack">
  <div class="row"><div><h3>${m.name}</h3><span class="small muted">${m.type} • ${num(m.pop)} people</span></div>
  ${m.sites ? `<b class="${m.profit >= 0 ? "good" : "bad"}">${money(m.profit)}/mo</b>` : btn("Enter", go)}</div>
  ${
    m.sites
      ? `<div class="row"><b>${num(m.subs)} lines</b><span class="small">${((m.subs / m.pop) * 100).toFixed(1)}% share</span></div>
  <div class="grid">${meter(a.coverage, "Coverage")}${meter(a.util, "Load", a.util > 0.85)}</div>
  <div class="small"><b>${names(m)}</b><div class="muted">${frequencies(m)}</div></div>`
      : ""
  }
  <div class="small muted">${rivals ? "Rivals • " + rivals : "No rivals"} • ${pct(m.demand)} demand</div>
  ${m.sites ? btn("Manage network", go, "primary wide") : ""}
  </div>`;
  }
  return (
    s.markets
      .filter((m) => m.sites)
      .map(card)
      .join("") +
    (s.markets.some((m) => !m.sites)
      ? "<h3>Expansion markets</h3>" +
        s.markets
          .filter((m) => !m.sites)
          .map(card)
          .join("")
      : "")
  );
}

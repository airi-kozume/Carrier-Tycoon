import type { UI } from "./ui.js";
import { icon } from "./ui.js";
import { date, money, num, total } from "./util.js";
import { bands, radioById, stats } from "./network.js";
import {
  adoption,
  exclusive,
  pitch,
  pressure,
  rivalSize,
  roamingTerms,
  signPartner,
} from "./competition.js";

const colors: Record<string, string> = {
  Discount: "#248787",
  Premium: "#7266c4",
  Regional: "#347ac3",
  Innovator: "#bc6075",
};
const glyphs: Record<string, string> = {
  Discount: "M5 6 21 3 18 19 13 11zM11 12 3 21 9 19z",
  Premium: "M2 6 8 11 12 3 16 11 22 6 19 18H5zM6 20H18V22H6z",
  Regional: "M2 19 10 4 18 19H14L10 12 6 19zM14 8 17 4 24 19H20z",
  Innovator: "M3 4H11V12H3zM13 4H21V12H13zM3 14H11V22H3zM15 14H21V20H15z",
  You: "M3 15H7V21H3zM10 9H14V21H10zM17 3H21V21H17z",
};
function mark(id: string) {
  return `<span style="display:grid;place-items:center;background:${colors[id] ?? "#e66a27"};width:34px;height:34px;flex:none;border-radius:10px"><svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><path fill="white" d="${glyphs[id]}"/></svg></span>`;
}
function pct(n: number) {
  return n > 0 && n < 0.001 ? "&lt;0.1%" : (100 * n).toFixed(1) + "%";
}
const quote = (str: string) =>
  str.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function marketView({ s, btn, open, sheet, confirm, close }: UI) {
  const carriers = [
    ...s.rivals.map((r, i) => ({
      r,
      i: String(i),
      name: r.name,
      lines: rivalSize(r),
      price: r.price,
      style: r.strategy,
    })),
    {
      r: null,
      i: "player",
      name: s.name,
      lines: total(s),
      price: s.price,
      style: "You",
    },
  ].sort((a, b) => b.lines - a.lines);
  const count = carriers.reduce((n, c) => n + c.lines, 0) || 1;
  const selected = carriers.find((c) => sheet === "rival-" + c.i);
  if (selected) {
    const { r, name, price, style } = selected;
    const phone = r && exclusive(s, r);
    const roaming = r ? (r.roaming ? "Nationwide" : "Local") : s.roaming;
    let partnership = "";
    if (r) {
      const { payment, fee } = roamingTerms(s, r);
      const price = money(fee);
      const details =
        "Pay " +
        price +
        " for integration. " +
        r.name +
        " gains reach and pays about " +
        money(payment) +
        "/mo while you offer wholesale roaming. Payments vary with local subscribers.";
      if (payment)
        partnership =
          s.roaming !== "Wholesale"
            ? '<span class="small muted">Choose Wholesale under Customers to host visiting subscribers here.</span>'
            : r.roaming
              ? '<b class="good">Roaming partner · +' +
                money(payment) +
                "/mo</b>"
              : '<span class="small">' +
                details +
                "</span>" +
                btn(
                  s.cash < fee ? "Need " + price : "Offer roaming · " + price,
                  () => {
                    confirm("Partner with " + r.name + "?", details, () => {
                      signPartner(s, r);
                      close();
                    });
                  },
                  "primary wide",
                  s.cash < fee,
                );
    }
    return `<h2>${quote(name)}</h2>
      <div class="card stack">
        <div class="row"><b>${style}</b><span class="pill">${money(price)} / mo</span></div>
        ${r ? `<span>${pitch(r)}</span>` : ""}
        <div class="row"><span class="muted">Cash</span><b>${money(r?.cash ?? s.cash)}</b></div>
        <div class="row"><span class="muted">Roaming</span><b>${roaming}</b></div>
        ${partnership}
        ${phone ? `<b>${phone.name} exclusive until ${date(s.exclusive[phone.id].until)}</b>` : ""}
      </div>
      <h3>Network footprint</h3>${s.markets
        .map((m) => {
          const x = r?.markets[m.name];
          if (r ? !x : !m.sites) return "";
          const subs = x?.subs ?? m.subs;
          const coverage = x?.coverage ?? stats(s, m).coverage;
          return `<div class="card stack">
          <div class="row"><b>${m.name}</b><span>${num(subs)} lines</span></div>
          <div class="bar"><i style="width:${coverage * 100}%"></i></div>
          <span class="small">${pct(coverage)} coverage · ${pct(subs / m.pop)} of population</span>
          <span>${x ? radioById[x.tech].name : m.layers.map((l) => radioById[l.tech].name).join(" · ")}</span>
          <span class="muted small">${Object.entries(x?.bands ?? m.bands)
            .map(([id, mhz]) => bands[id].name + " (" + mhz + " MHz)")
            .join(" · ")}</span>
        </div>`;
        })
        .join("")}`;
  }
  return `<div class="card">
    <div class="row"><h3>Subscriber share</h3><b>${num(count)} lines</b></div>
    <div style="display:flex;gap:2px;overflow:hidden;border-radius:6px;margin:14px 0">
      ${carriers.map((c) => `<i style="height:14px;flex:${c.lines};background:${colors[c.style] ?? "#e66a27"}"></i>`).join("")}
    </div>
    ${carriers
      .map((c) =>
        btn(
          `<span class="row" style="width:100%;text-align:left;padding:5px 0">
        ${mark(c.style)}<span style="flex:1;min-width:0;overflow-wrap:anywhere">${quote(c.name)}<br><span class="small ${c.r ? "muted" : "accent"}">${c.style} · ${money(c.price)}/mo</span></span>
        <span style="text-align:right">${pct(c.lines / count)}<br><span class="small muted">${num(c.lines)}</span></span>${icon("arrow")}
      </span>`,
          () => open("rival-" + c.i),
          "wide plain",
        ),
      )
      .join("")}
    </div>
    <div class="card stack">
      <div class="row"><h3>Local competition</h3>${icon("tower")}</div>
      <span class="muted small">Estimated wireless demand is ${pct(adoption(s))} of the population. Local competition changes how many leads reach your stores.</span>
      ${s.markets
        .filter((m) => m.sites)
        .map((m) => {
          const delta = Math.round(100 * (pressure(s, m) - 1));
          const local = s.rivals.filter((r) => r.markets[m.name]);
          return `<div class="row"><b>${m.name}</b><b class="${delta < 0 ? "bad" : "good"}">${delta > 0 ? "+" : ""}${delta}% leads</b></div>
        <span class="small muted">${local.map((r) => r.name + " " + money(r.price)).join(" · ") || "No local rivals"}</span>`;
        })
        .join("")}
    </div>`;
}

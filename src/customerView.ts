// Original miniature handset illustrations. Their small LCDs inherit the brand accent.
function handset(form: string) {
  const brick = form === "Brick";
  const touch = form.includes("smartphone") || form === "Touchscreen";
  const flip = form === "Flip";
  const qwerty = form === "QWERTY";
  const camera = form === "Camera";
  const x = qwerty ? 4 : touch ? 6 : brick ? 10 : 8;
  const y = brick ? 13 : flip ? 5 : 6;
  const keys = (rows: number, cols: number, y: number) =>
    Array.from({ length: rows * cols }, (_, i) => {
      const w = (36 - 2 * x) / cols;
      return `<rect x="${(i % cols) * w + x + 2.5}" y="${Math.floor(i / cols) * 3.4 + y}" width="${w - 1}" height="1.8" rx=".6"/>`;
    }).join("");
  return `<svg viewBox="0 0 40 52" width="40" height="52" aria-hidden="true" style="flex:none" fill="none">
    <g fill="#333c49" stroke="#647283">
    ${brick || flip ? '<rect x="12" y="1" width="3" height="15" rx="1"/>' : ""}
    <rect x="${x}" y="${y}" width="${40 - 2 * x}" height="${47 - y}" rx="${brick ? 2 : 4}"/></g>
    <rect x="${x + 2}" y="${y + 5}" width="${36 - 2 * x}" height="${touch ? 31 : brick ? 6 : qwerty ? 16 : 13}" rx="1.5" fill="${brick ? "#b4c69b" : "#ffa568"}"/>
    <path d="M17 ${y + 2.5}h6" stroke="#bfc8d2" stroke-width="1.5" stroke-linecap="round"/>
    ${camera ? '<circle cx="27" cy="9" r="1.4" fill="#91d8ca"/>' : ""}
    ${flip ? '<path d="M7 25h26" stroke="#647283" stroke-width="3"/>' : ""}
    <g fill="#eceff4">${
      touch
        ? '<rect x="16" y="44" width="8" height="1" rx=".5"/>'
        : keys(4, qwerty ? 8 : 3, 32)
    }</g>
    ${
      touch
        ? '<path d="M10 34l20-16v22H10z" fill="#e8652c"/>'
        : '<circle cx="20" cy="28.5" r="2.2" fill="#e0e4eb"/>'
    }
  </svg>`;
}

import type { UI } from "./ui.js";
import { date, money, news, num, total, year } from "./util.js";
import { techs, bands } from "./network.js";
import {
  costs,
  catalog,
  available,
  compatible,
  owner,
  inStock,
  budget,
  fraud,
  offer,
  prototype,
  securityLabels,
} from "./customers.js";
import type { Device } from "./customers.js";

const campaigns = ["None", "Local radio", "Regional TV", "National media"];
const roaming = ["Local", "Nationwide", "Wholesale"];
const pct = (n: number) => (100 * n).toFixed(1) + "%";
const muted = (text: string) => `<p class="small muted">${text}</p>`;
const row = (left: string, right: string) =>
  `<div class="row"><span>${left}</span><b>${right}</b></div>`;

export function customerView(ui: UI) {
  const { s, sheet, btn, open, close, confirm } = ui;
  const models = catalog(s),
    markets = s.markets.filter((m) => m.sites);
  const stocked = models.filter((d) => s.phones.includes(d.id));
  const stores = (d: Device) => markets.filter((m) => compatible(m, d));
  const n = total(s);
  const bill = markets.reduce((sum, m) => sum + m.subs * offer(s, m).arpu, 0);
  const line = budget(s);
  const last = s.history.at(-1)!;
  function commit(title: string, fn: () => void) {
    fn();
    news(
      s,
      title,
      "The new terms apply to the next monthly statement.",
      "phone",
    );
    close();
  }
  const pick = (label: string, condition: boolean, fn: () => void) =>
    btn(label, fn, condition ? "primary" : "", condition);
  const actions = (label: string, key: string) =>
    btn(label, () => open("customer-" + key));
  function summary(d: Device) {
    const state = !inStock(s, d)
      ? "Discontinued"
      : !available(s, d)
        ? "Rival exclusive"
        : !stores(d).length
          ? "No matching network"
          : s.phones.includes(d.id)
            ? "Stocked"
            : money(d.cost);
    return `<div class="row">${handset(d.form)}<div style="flex:1"><b>${d.name}</b><div class="small muted">${d.form} · ${d.popularity}/100</div></div>${actions(state, d.id)}</div>`;
  }
  const title = (label: string) => `<h2>${label}</h2>`;
  if (sheet === "customer-plan") {
    return (
      title("Monthly plan") +
      muted(
        "Lower bills attract new lines. Higher bills earn more from each customer but increase churn.",
      ) +
      `<div class="grid">${[25, 35, 45, 55, 65, 75, 85, 95].map((p) => pick(money(p), s.price === p, () => commit("Monthly price set to " + money(p), () => (s.price = p)))).join("")}</div>
    ${
      year(s) >= 2001
        ? `<h3>Packet data</h3>
    ${muted("Adjust bills where you offer packet data with compatible phones. Metering saves capacity. Unlimited is popular with contract users but less appealing on prepaid.")}
    <div class="stack">${(["Metered", "Shared", "Unlimited"] as const).map((plan, i) => pick(plan + " · " + ["−$7 / −45% traffic", "base bill / normal traffic", "+$12 / +80% traffic"][i], (s.dataPlan ?? "Shared") === plan, () => commit(plan + " data selected", () => (s.dataPlan = plan)))).join("")}</div>`
        : ""
    }
    <h3>Handset billing</h3>` +
      muted(
        "Prepaid kits attract budget shoppers and cut fraud by 22%. Top-up gaps reduce plan revenue by 16%.",
      ) +
      `<div class="grid">${["Contract", "Prepaid"].map((label, i) => pick(label, s.prepaid === !!i, () => commit(label + " handsets on sale", () => (s.prepaid = !!i)))).join("")}</div>
    <h3>Subsidy per new line</h3>` +
      muted(
        "Cover more of the phone price to improve demand. Spending stops at wholesale cost. Applies to prepaid kits too.",
      ) +
      `<div class="grid">${[0, 25, 50, 100, 150, 250].map((v) => pick(money(v), s.subsidy === v, () => commit("Subsidy set to " + money(v), () => (s.subsidy = v)))).join("")}</div>`
    );
  }
  if (sheet === "customer-ads")
    return (
      title("Marketing") +
      muted(
        "Recurring media buys lift demand and customer sentiment. Spend scales with your subscriber base. Select a campaign to replace your current one.",
      ) +
      `<div class="stack">${campaigns.map((c, i) => pick(c + " · " + money(budget(s, n, s.security, i).ads) + "/mo", s.marketing === i, () => commit("Marketing · " + c, () => (s.marketing = i)))).join("")}</div>`
    );
  if (sheet === "customer-security")
    return (
      title("Fraud prevention") +
      muted(
        "Cloned accounts crowd the network and drive away paying customers. Monitoring lowers both traffic and billing losses. Costs scale with lines.",
      ) +
      securityLabels
        .map((label, i) => {
          const f = fraud({ ...s, security: i });
          return `<div class="card">${row(label, pct(f) + " lost")}${muted(money(bill * f) + " expected monthly revenue loss.")}
      ${pick((i === s.security ? "Active · " : "Select · ") + money(budget(s, n, i).protection) + "/mo", i === s.security, () => commit("Fraud protection · " + label, () => (s.security = i)))}</div>`;
        })
        .join("")
    );
  if (sheet === "customer-roaming")
    return (
      title("Roaming agreements") +
      muted("Choose one arrangement. Terms renew monthly.") +
      roaming
        .map(
          (r, i) =>
            `<div class="card"><b>${r}</b>${muted(
              [
                "Serve only your own footprint. No roaming charges or additional traffic.",
                "Buy access on partner networks to improve demand, especially in rural markets. Pay $5,000 plus $4 per line each month.",
                "Sell roaming to visiting callers for $6 per home line or $10 in rural markets. Local roaming partners pay extra. Budget for 15% more network traffic.",
              ][i],
            )}${pick([r, "Pay " + money(budget(s, n, s.security, s.marketing, r).travel) + "/mo", "Earn " + money(costs({ ...s, roaming: "Wholesale" }).wholesale) + "/mo"][i], s.roaming === r, () => commit("Roaming · " + r, () => (s.roaming = r)))}</div>`,
        )
        .join("")
    );
  if (sheet === "customer-store")
    return (
      title("Handset catalog") +
      muted(
        "Tap the price or status for specs and supply deals. Ratings show popularity. Each extra stocked model costs $2,400 per month.",
      ) +
      `<div class="stack">${
        models
          .filter((d) => !s.phones.includes(d.id) && inStock(s, d))
          .reverse()
          .map(summary)
          .join("") ||
        muted("No other models in production. Commission your own line below.")
      }
    ${actions("Commission a model", "design")}</div>`
    );
  if (sheet === "customer-design")
    return (
      title("Commission a handset") +
      muted(
        "A private label model built for all radios currently on air. The design is exclusive for its eight-year run. Handset research reduces commissioning fees by 65% and sustains production indefinitely.",
      ) +
      [false, true]
        .map((pro) => {
          const { device: d, fee } = prototype(s, pro);
          const made = models.some((x) => x.id === d.id);
          return `<div class="card"><div class="row">${handset(d.form)}<b>${d.name}</b></div>
      ${muted(money(d.cost) + " wholesale · " + d.popularity + "/100 popularity")}
      ${btn(
        made ? "Already built" : "Commission · " + money(fee),
        () =>
          confirm(
            d.name,
            "Spend " +
              money(fee) +
              " on a private production run and stock it immediately?",
            () =>
              commit(d.name + " enters production", () => {
                s.cash -= fee;
                (s.customPhones ??= []).push(d.id);
                s.phones.push(d.id);
              }),
          ),
        "primary wide",
        made || s.cash < fee || !d.techs.length,
      )}</div>`;
        })
        .join("")
    );
  if (sheet.startsWith("customer-")) {
    const d = models.find((x) => x.id === sheet.slice(9));
    if (!d) return title("Handset unavailable");
    const listed = s.phones.includes(d.id);
    const fee = d.popularity * 3000;
    const rights = owner(s, d);
    const supported = stores(d);
    const ok = available(s, d) && supported.length > 0;
    return (
      title(d.name) +
      `<div class="stack">
    <div class="row">${handset(d.form)}<b>${d.form} · ${d.popularity}/100</b></div>
    ${row("Wholesale", money(d.cost))}${row("After subsidy", money(Math.max(0, d.cost - s.subsidy)))}
    ${row("Production", d.year + "–" + (s.researched.includes("handsets") ? "extended" : d.year + d.life - 1))}
    <b>Supported standards</b>${techs
      .filter((t) => d.techs.includes(t.id))
      .map((t) => t.name)
      .join(", ")}
    ${muted(d.bands.map((id) => bands[id].name).join(" · "))}
    <b>Matching markets</b>${supported.map((m) => m.name).join(", ") || "No compatible radios on air"}
    ${rights ? muted("Exclusive to " + rights + (s.exclusive[d.id] ? " until " + date(s.exclusive[d.id].until) : "")) : ""}
    ${
      listed
        ? btn(
            "Remove from stores",
            () =>
              confirm(
                "Withdraw " + d.name + "?",
                "Markets without a compatible phone will struggle to attract new lines.",
                () =>
                  commit(
                    d.name + " leaves stores",
                    () => (s.phones = s.phones.filter((id) => id !== d.id)),
                  ),
              ),
            "danger",
          )
        : btn(
            "Stock handset",
            () =>
              confirm(
                "Stock " + d.name + "?",
                s.phones.length
                  ? "Add $2,400 in monthly inventory costs?"
                  : "New lines will be eligible for your handset subsidy.",
                () =>
                  commit(d.name + " arrives in stores", () =>
                    s.phones.push(d.id),
                  ),
              ),
            "primary",
            !ok,
          )
    }
    ${
      !rights && ok
        ? muted(
            "An exclusive boosts demand and blocks competing offers for 12 months. Includes immediate stocking.",
          ) +
          btn(
            "Secure exclusive · " + money(fee),
            () =>
              confirm(
                "Exclusive supply",
                "Pay " +
                  money(fee) +
                  " upfront for sole distribution rights? Inventory costs still apply.",
                () =>
                  commit("Exclusive · " + d.name, () => {
                    s.cash -= fee;
                    s.exclusive[d.id] = { owner: s.name, until: s.month + 12 };
                    if (!listed) s.phones.push(d.id);
                  }),
              ),
            "",
            s.cash < fee,
          )
        : ""
    }</div>`
    );
  }
  const gaps = markets.filter(
    (m) => !stocked.some((d) => available(s, d) && compatible(m, d)),
  );
  return `<div class="card stack">
    <div class="row"><h3>${s.prepaid ? "Prepaid" : "Contract"} plan</h3>${actions("Edit plan", "plan")}</div>
    ${row("Base bill", money(s.price))}${year(s) >= 2001 ? row("Packet data", s.dataPlan ?? "Shared") : ""}${row("Subsidy per phone", money(s.subsidy))}
    <div class="grid"><div><span class="small muted">New lines</span><br><b class="good">+${num(last.adds)}</b></div><div><span class="small muted">Cancellations</span><br><b class="bad">−${num(last.lost)}</b></div></div>
  </div>
  <div class="card stack">
    <div class="row"><h3>Handset lineup</h3>${actions("Catalog", "store")}</div>
    ${gaps.length ? `<div class="bad small">No compatible stock in ${gaps.map((m) => m.name).join(", ")}. Open the catalog to restore demand.</div>` : ""}
    ${stocked.map(summary).join("")}
    ${actions("Commission a handset", "design")}
  </div>
  <div class="card stack">
    <div class="row"><div><b>Fraud prevention</b><div class="small muted">${pct(fraud(s))} lost · ${money(line.protection)}/mo</div></div>${actions(securityLabels[s.security], "security")}</div>
    <div class="row"><div><b>Marketing</b><div class="small muted">${money(line.ads)}/mo</div></div>${actions(campaigns[s.marketing], "ads")}</div>
    <div class="row"><div><b>Roaming</b><div class="small muted">${s.roaming === "Wholesale" ? "Traffic +15%" : money(line.travel) + "/mo"}</div></div>${actions(s.roaming, "roaming")}</div>
  </div>
  <div class="card stack"><h3>Offer appeal</h3>${markets.map((m) => row(m.name, pct(offer(s, m).appeal))).join("")}
  ${muted("100% is typical. Popular phones, discounts, ads and partner coverage increase demand before plan pricing and competition.")}</div>`;
}

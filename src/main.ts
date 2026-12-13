import { scenarios } from "./scenarios.js";
import { newGame, tick } from "./engine.js";
import { icon, type UI } from "./ui.js";
import { overview, short, finance, feed } from "./overview.js";
import { customerView } from "./customerView.js";
import { marketView } from "./marketView.js";
import { networkView } from "./networkView.js";
import { eventView } from "./eventView.js";
import { date, num, total, money, news } from "./util.js";
import { load, validName } from "./save.js";
import type { State } from "./types.js";
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const modal = document.querySelector("dialog")!,
  key = "carrier-tycoon:" + location.pathname.replace(/index.html$/, "");
const tabs = ["Overview", "Network", "Customers", "Market", "Research"];
let s = newGame(crypto.getRandomValues(new Uint32Array(1))[0]),
  tab = tabs[0],
  sheet = "",
  selectedSpeed = 0,
  speed = 0,
  clock = 0,
  toastTimer = 0,
  protect = false;
let actions: (() => void)[] = [],
  question: { title: string; body: string; fn: () => void } | null = null;
const toast = (message: string) => {
  clearTimeout(toastTimer);
  const box = $("toast");
  (modal.open ? modal : document.body).append(box);
  box.textContent = message;
  toastTimer = window.setTimeout(() => (box.textContent = ""), 3000);
};
try {
  document.documentElement.className = localStorage.getItem("ct-theme") || "";
  const data = localStorage.getItem(key);
  if (data) s = load(data);
} catch {
  protect = true;
  toast(
    "Save unavailable. Export a backup or start a new game to enable saving.",
  );
}
function save() {
  if (protect) return;
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    protect = true;
    toast("Storage unavailable. Use Export save in Settings.");
  }
}
const btn: UI["btn"] = (label, fn, cls = "", disabled = false) =>
  `<button class="${cls}" data-action="${actions.push(fn) - 1}" ${disabled ? "disabled" : ""}>${label}</button>`;
// Dialogs suspend the timer without changing the player's speed selection.
function syncClock() {
  const rate =
    sheet || question || document.hidden || s.end ? 0 : selectedSpeed;
  if (speed === rate) return;
  clearInterval(clock);
  speed = rate;
  if (speed)
    clock = window.setInterval(() => {
      const pending = s.pending,
        medals = s.achievements.length;
      tick(s);
      if (s.end) {
        open("end");
      } else if (s.pending && !pending) {
        open("event");
      } else if (s.cash < 0 || s.tutorial === 1) selectedSpeed = 0;
      else if (s.achievements.length > medals)
        toast(
          s.news.find((n) => n.title.startsWith("Achievement"))?.title ||
            "Achievement earned",
        );
      render();
    }, [0, 3000, 850, 250][speed]);
}
function open(name: string) {
  $("toast").textContent = "";
  sheet = name;
  question = null;
  modal.scrollTop = 0;
}
function close() {
  sheet = "";
  question = null;
}
function go(name: string) {
  $("toast").textContent = "";
  if (s.end) {
    open("end");
    return;
  }
  close();
  tab = name;
  window.scrollTo(0, 0);
}
function confirm(title: string, body: string, fn: () => void) {
  question = { title, body, fn };
  modal.scrollTop = 0;
}
function reset(next: State) {
  selectedSpeed = 0;
  s = next;
  protect = false;
  tab = tabs[0];
  close();
  window.scrollTo(0, 0);
  if (s.end) open("end");
}
const only = (name: string, label: string) =>
  icon(name) + '<span class="sr">' + label + "</span>";
function header() {
  return `<header><div class="head">
 <div class="brand"><img src="./icon.svg" width="35" height="35" alt=""><b>Carrier <span>Tycoon</span></b></div>
 <div class="resources">
 ${btn(icon("cash") + "<span>Cash<b>" + short(s.cash) + "</b></span>", () => open("finance"), "plain")}
 ${btn(icon("users") + "<span>Subscribers<b>" + (total(s) > 999999 ? short(total(s), false) : num(total(s))) + "</b></span>", () => open("growth"), "plain")}
 <div>${icon("calendar")}<span>Date<b>${date(s.month)}</b></span></div></div>
 <div class="time">${["pause", "play", "fast", "max"].map((n, i) => btn(i === 3 ? "12×" : only(n, ["Pause", "Play", "Fast forward"][i]), () => (selectedSpeed = i), "plain " + (speed === i ? "active" : ""), !!s.end)).join("")}</div>
 <div class="settings">${btn(only("bell", "Notifications") + (s.pending ? "<i>1</i>" : ""), () => open(s.pending ? "event" : "news"), "plain")}${btn(only("settings", "Settings"), () => open("settings"), "plain")}</div>
 </div></header>`;
}
function settings() {
  return `<h2>Settings</h2><p>${s.name} · ${s.difficulty}${s.pirate ? " · Pirate Edition" : ""}</p><div class="stack">
 ${btn("New game", () => open("new"), "primary")}
 ${btn(
   icon("moon") +
     (document.documentElement.className ? "Light" : "Dark") +
     " theme",
   () => {
     document.documentElement.classList.toggle("dark");
     try {
       localStorage.setItem("ct-theme", document.documentElement.className);
     } catch {}
   },
 )}
 ${btn(icon("award") + "Achievements", () => open("achievements"))}
 ${btn("How to play", () => open("guide"))}
 <div class="grid">${btn("Export save", () => {
   const a = document.createElement("a");
   a.href = URL.createObjectURL(
     new Blob([JSON.stringify(s)], { type: "application/json" }),
   );
   a.download = "Carrier-" + s.month + ".json";
   a.click();
   setTimeout(() => URL.revokeObjectURL(a.href), 5000);
 })}
 <label class="import">Import save<input id="file" type="file" accept=".json,application/json"></label></div>
 <p>${protect ? "Autosave disabled." : "Progress saves automatically in this browser."} Export before changing devices or clearing site data.</p><small>Carrier Tycoon 1.1.2 · GPL-3.0-or-later</small>${document.getElementById("portable") ? "" : '<a href="./source.tar.gz" download>Download source code</a>'}</div>`;
}
function start() {
  return `<h2>New game</h2><p>January 1995 · AMPS service</p>
 <div class="stack"><label>Carrier name<input id="name" maxlength="26" value="Ember Wireless"></label>
 <label>Home market<select id="origin">${scenarios.map((x, i) => '<option value="' + i + '">' + x.home + " · " + x.label + "</option>").join("")}</select></label>
 <label>Difficulty<select id="difficulty"><option>Easy</option><option selected>Normal</option><option>Hard</option></select></label>
 <label class="row">Guided start<input id="guided" type="checkbox" checked></label>
 <label class="row">Pirate Edition<input id="pirate" type="checkbox"></label>
 <p>In Pirate Edition, cloned accounts crowd your network and drain revenue. Fraud protection can save the business.</p>
 ${btn(
   "Found carrier",
   () => {
     const n = $<HTMLInputElement>("name").value.trim();
     if (!validName(n)) {
       toast("Choose a unique name using letters, numbers, spaces or dashes.");
       return;
     }
     const next = newGame(
       crypto.getRandomValues(new Uint32Array(1))[0],
       n,
       $<HTMLSelectElement>("difficulty").value as State["difficulty"],
       $<HTMLInputElement>("pirate").checked,
       $<HTMLInputElement>("guided").checked ? 1 : 0,
       Number($<HTMLSelectElement>("origin").value),
     );
     confirm(
       "Replace current game?",
       n +
         " will start with " +
         money(next.cash) +
         ". Your current autosave will be overwritten.",
       () => reset(next),
     );
   },
   "primary",
 )}</div>`;
}
function body(ui: UI): string {
  const r = s.history.at(-1)!;
  switch (sheet) {
    case "settings":
      return settings();
    case "new":
      return start();
    case "end":
      return (
        "<h2>" +
        s.end +
        "</h2><p>" +
        date(s.month) +
        " · " +
        num(total(s)) +
        " subscribers · " +
        s.achievements.length +
        " achievements</p>" +
        btn("New game", () => open("new"), "primary wide")
      );
    case "news":
      return "<h2>Industry news</h2>" + feed(ui);
    case "growth":
      return `<h2>Subscribers</h2><div class="card stack"><h3>${num(total(s))} active lines</h3><div class="row">New lines <b class="good">+${num(r.adds)}</b></div><div class="row">Churn <b class="bad">−${num(r.lost)}</b></div><div class="row">Satisfaction <b>${r.satisfaction}%</b></div></div><p>Device choice, price, coverage and service reliability drive retention. Congested sites, fraud and empty shelves cost you customers every month.</p>${btn("Manage customers", () => go("Customers"), "primary wide")}`;
    case "guide":
      return `<h2>How to play</h2><p>Press play to settle one month every three seconds. Double arrows run faster. At 12×, a year lasts about three seconds. Switching game tabs keeps your speed. Panels pause the clock until you close them. A manual pause or leaving the game keeps it paused.</p><h3>Keep calls flowing</h3><p>Build sites before peak utilization reaches 85%. Research digital voice, then deploy a radio in free spectrum. Layer data on top. Check handset compatibility before retiring voice service.</p><h3>Stay profitable</h3><p>Tap cash for loans and expenses. Check your handset shelf each year. Grow in new markets when your core business funds construction. Aim for nationwide service in nine markets or play indefinitely as a specialist.</p>${btn(
        "Start tutorial",
        () => {
          s.tutorial = 1;
          go("Overview");
        },
        "primary wide",
        !!s.end,
      )}`;
    case "finance":
      return finance(ui);
    case "event":
    case "achievements":
      return eventView(ui);
    default:
      return tab === "Customers"
        ? customerView(ui)
        : tab === "Market"
          ? marketView(ui)
          : networkView(ui);
  }
}
function tutorial() {
  if (!s.tutorial || s.end) return "";
  const tasks = [
    "",
    "Press play to close your first month.",
    "In Network, manage " + s.markets[0].name + " and build three sites.",
    "In Customers, change your price or add a second phone.",
    "In Research, fund a digital voice project.",
    "You’re ready. Deploy your research in Network when it finishes.",
  ];
  if (s.tutorial === 1 && s.month) s.tutorial++;
  if (
    s.tutorial === 2 &&
    s.markets[0].sites >
      (scenarios.find((x) => x.home === s.markets[0].name)?.sites ?? 8)
  )
    s.tutorial++;
  if (s.tutorial === 3 && (s.price !== 55 || s.phones.length > 1)) s.tutorial++;
  if (s.tutorial === 4 && (s.project || s.researched.length > 1)) s.tutorial++;
  return (
    '<div class="row guide"><div><b>Guided start · ' +
    Math.min(4, s.tutorial) +
    "/4</b><br>" +
    tasks[s.tutorial] +
    "</div>" +
    btn(only("close", "Dismiss tutorial"), () => (s.tutorial = 0), "plain") +
    "</div>"
  );
}
function render() {
  syncClock();
  if (s.end && sheet === "finance") sheet = "end";
  actions = [];
  const ui: UI = { s, tab, sheet: "", btn, open, close, confirm, toast };
  const view =
    tab === "Customers"
      ? customerView
      : tab === "Market"
        ? marketView
        : networkView;
  $("game").innerHTML =
    header() +
    "<main>" +
    tutorial() +
    (s.end
      ? bodyEnd()
      : tab === "Overview"
        ? overview(ui, go)
        : "<h1>" + tab + "</h1>" + view(ui)) +
    "</main><footer><nav>" +
    tabs
      .map((t, i) =>
        btn(
          icon(["home", "tower", "users", "chart", "research"][i]) + t,
          () => go(t),
          "plain " + (t === tab ? "selected" : ""),
        ),
      )
      .join("") +
    "</nav></footer>";
  const box = $("toast");
  document.body.append(box);
  if (sheet || question) {
    const q = question;
    modal.innerHTML =
      btn(only("close", "Close"), back, "plain x") +
      (q
        ? `<h2>${q.title}</h2><p>${q.body}</p><div class="grid">${btn("Cancel", () => (question = null))}${btn(
            "Confirm",
            () => {
              question = null;
              q.fn();
            },
            "primary",
          )}</div>`
        : body({ ...ui, sheet }));
    modal.append(box);
    if (!modal.open) modal.showModal();
  } else modal.close();
  document.body.classList.toggle("locked", modal.open);
  save();
}
function bodyEnd() {
  return (
    '<section class="card"><h2>' +
    s.end +
    "</h2>" +
    btn("New game", () => open("new"), "primary wide") +
    "</section>"
  );
}
function back() {
  if (question) question = null;
  else close();
}
document.addEventListener("click", (e) => {
  const el = (e.target as Element).closest<HTMLButtonElement>(
    "button[data-action]",
  );
  if (!el || el.disabled) return;
  actions[Number(el.dataset.action)]();
  render();
});
document.addEventListener("change", async (e) => {
  const input = e.target as HTMLInputElement;
  if (input.id !== "file" || !input.files?.length) return;
  try {
    const next = load(await input.files[0].text());
    confirm(
      "Replace current game?",
      next.name + " · " + date(next.month) + " will replace your autosave.",
      () => reset(next),
    );
    render();
  } catch {
    toast("Invalid or incompatible save. Current game preserved.");
  }
});
modal.oncancel = (e) => {
  e.preventDefault();
  back();
  render();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    selectedSpeed = 0;
    if (!modal.open) render();
  }
});
if (s.end) open("end");
render();
if (
  !document.getElementById("portable") &&
  "serviceWorker" in navigator &&
  location.protocol !== "file:"
)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => toast("Offline cache unavailable."));

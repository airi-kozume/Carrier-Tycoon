import { collection, progress } from "./milestones.js";
// SPDX-License-Identifier: LicenseRef-MITNC-1.0
import { icon, type UI } from "./ui.js";
import {
  achievements,
  consequences,
  eventDetails,
  resolveEvent,
} from "./events.js";
import { date } from "./util.js";

export function eventView(ui: UI) {
  const { s, btn, confirm, close, toast } = ui;
  if (ui.sheet === "achievements") {
    const status = (id: string) => Number(s.achievements.includes(id));
    const rows = [...achievements]
      .sort((a, b) => status(b.id) - status(a.id))
      .map((a) => {
        const won = status(a.id);
        const target = progress(s, a.id);
        const out = a.id === "unbroken" && !!s.streaks?.retired;
        const missing = a.id === "smithsonian" ? collection(s).missing : [];
        return `<section class="card">
        <div class="row"><h3>${a.name}</h3><span style="white-space:nowrap" class="${won ? "good" : "muted"}">${won ? "Earned" : out ? "Missed" : "Locked"} ${icon(won ? "check" : "award")}</span></div>
        <p class="muted">${a.goal}</p>
        ${!won && target ? `<div class="small">${target[0]} / ${target[1]} ${target[2]}</div><div class="bar"><i style="width:${Math.min(100, (100 * target[0]) / target[1])}%"></i></div>` : ""}
      ${!won && missing.length ? '<p class="small">Still needed · ' + missing.join(", ") + "</p>" : ""}
      ${!won && out ? '<p class="small">A layer was retired during this run.</p>' : ""}
      </section>`;
      });
    return (
      `<h2>Achievements</h2><p class="muted">${s.achievements.length} of ${achievements.length} earned in this run</p>` +
      rows.join("")
    );
  }
  const event = eventDetails(s);
  if (!event) return "<h2>No pending decisions</h2>";
  const choices = event.choices.map((c, index) => {
    const poor = c.cost > 0 && s.cash < c.cost;
    const apply = () => {
      if (resolveEvent(s, index)) {
        close();
        toast(c.text);
      } else toast("This option is no longer available.");
    };
    return `<div class="card stack"><div class="muted">${consequences(c)}${poor ? " · Insufficient funds" : ""}</div>
      ${btn(c.text, () => confirm(c.text, consequences(c), apply), c.final ? "danger wide" : index ? "wide" : "primary wide", poor)}</div>`;
  });
  const deadline = date((s.pendingSince ?? s.month) + 3);
  return (
    `<h2>${event.title}</h2><p>${event.body}</p>
    <p class="small muted">Decide before ${deadline} or “${event.choices.at(-1)!.text}” applies automatically.</p>` +
    choices.join("")
  );
}

import { specials } from "./milestones.js";
// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Broad industry trends. The calendar never orders a network shutdown.
export const headlines: Record<number, string> = {
  1995: "The airwaves open up. New PCS licenses put digital service within reach of regional carriers.",
  1996: "Tower sharing gains traction as faster rollouts run into local zoning rules.",
  1997: "Smaller handsets and longer battery life are turning car phones into pocket phones.",
  1998: "Travelers want one bill and fewer roaming surprises. National bundles are catching on.",
  1999: "Laptops can dial in from the road. Business users are asking how many minutes a download takes.",
  2000: "Prepaid starter kits arrive at corner stores, opening a market beyond annual contracts.",
  2001: "Packet billing puts a new line on the invoice. Customers would like to know what a kilobyte is.",
  2002: "Text messages begin crossing network boundaries. Teenagers discover a use for the number keys.",
  2003: "US number portability rolls out in major cities. A familiar phone number is less reason to stay.",
  2004: "Camera phones put picture messaging on the agenda. Uplink speed gets a seat at the table.",
  2005: "Mobile broadband cards turn train cars into offices. Commuter corridors see a new kind of rush hour.",
  2006: "The US AWS auction draws fresh capital into the race for urban capacity.",
  2007: "Large touchscreens and full web browsers change what shoppers ask to try in stores.",
  2008: "App stores turn software distribution into a mass market. Downloads are getting larger.",
  2009: "The US digital TV transition clears room for low-band mobile broadband.",
  2010: "The first wave of commercial LTE reaches North America. Early adopters are shopping for modems.",
  2011: "Streaming video is leaving the living room. Backhaul upgrades are becoming as urgent as new radios.",
  2012: "Messaging apps eat into text revenue. Shared family data buckets take off.",
  2013: "Carriers test combining separate spectrum blocks for faster peak speeds.",
  2014: "High-definition voice trials put packet call quality under scrutiny.",
  2015: "Device installment plans shift attention from the sticker price to the monthly bill.",
  2016: "Unlimited plans return as a selling point. Engineers check the evening traffic graphs.",
  2017: "New low-band licenses renew interest in reaching remote communities.",
  2018: "First fixed 5G offers target home internet. Line of sight matters again.",
  2019: "Early mobile 5G launches lean on existing LTE networks for signaling.",
  2020: "Standalone 5G cores arrive in North America. Some operators are keeping a second core for older devices.",
  2021: "Mid-band auction prices make headlines. Site density and capacity are back in the boardroom.",
  2022: "Legacy network retirements leave alarm panels and industrial modems looking for a home.",
  2023: "More phones ship with digital SIMs. Switching service can now take minutes.",
  2024: "Direct satellite messaging trials aim to fill coverage gaps beyond the last tower.",
  2025: "Repairable devices and longer software support put pressure on the annual upgrade cycle.",
};

import type { State, Effect } from "./types.js";
import { year, rand, news, money, total } from "./util.js";
import { available, bands, license, techs } from "./network.js";
import { available as onSale, devices, compatible } from "./customers.js";

export { effect } from "./util.js";
export function describe(e: Pick<Effect, "kind" | "value">) {
  const labels = {
    demand: "traffic",
    satisfaction: "satisfaction",
    fraud: "base fraud",
    capacity: "capacity",
    expenses: "monthly costs",
    growth: "signups",
  };
  const n = Math.abs(e.value);
  const amount =
    e.kind === "expenses"
      ? money(n)
      : e.kind === "satisfaction"
        ? n
        : Math.round(n * 100) + (e.kind === "fraud" ? " pp" : "%");
  return (e.value > 0 ? "+" : "−") + amount + " " + labels[e.kind];
}

type Modifier = [Effect["kind"], number, number];
type Choice = {
  text: string;
  cost: number;
  modifiers: Modifier[];
  apply?: () => void;
  detail?: string;
  final?: boolean;
};
type Story = {
  title: string;
  body: string;
  choices: Choice[];
  subject?: string;
};
const choice = (text: string, cost = 0, ...modifiers: Modifier[]): Choice => ({
  text,
  cost,
  modifiers,
});
const story = (title: string, body: string, ...choices: Choice[]): Story => ({
  title,
  body,
  choices,
});
const pass = () => choice("Pass this time");

export function consequences(c: Choice) {
  return (
    [
      c.cost
        ? (c.cost > 0 ? "Pay " : "Receive ") + money(Math.abs(c.cost))
        : "",
      c.detail,
      ...c.modifiers.map(
        ([kind, value, n]) => describe({ kind, value }) + " for " + n + " mo",
      ),
    ]
      .filter(Boolean)
      .join(" · ") || "No change"
  );
}

function active(s: State, ...ids: string[]) {
  return s.markets.some((m) => m.layers.some((l) => ids.includes(l.tech)));
}

function auction(s: State) {
  const lot = s.markets
    .filter((m) => m.sites > 0)
    .flatMap((m) =>
      Object.keys(bands)
        .filter(
          (k) => bands[k].year <= year(s) && available(s, m, k) >= bands[k].lot,
        )
        .map((k) => ({ m, k })),
    );
  if (!lot.length) return;
  const target =
    s.pending === "auction" && s.eventSubject
      ? lot.find(({ m, k }) => m.name + k === s.eventSubject)
      : lot[(s.pendingSince ?? s.month) % lot.length];
  if (!target) return;
  const { m, k } = target;
  const band = bands[k];
  return {
    ...story(
      "Spectrum auction",
      m.name +
        " has a block of " +
        band.name +
        " left after a bidder withdrew. The regulator offers it for 30% below list.",
      {
        ...choice("Accept reserve price", Math.round(license(m, k) * 0.7)),
        detail: "Add " + band.lot + " MHz in " + m.name,
        apply: () => {
          m.bands[k] = (m.bands[k] ?? 0) + band.lot;
        },
      },
      pass(),
    ),
    subject: m.name + k,
  };
}

function handset(s: State) {
  const phone = devices
    .filter(
      (d) =>
        (s.pending !== "handset" ||
          !s.eventSubject ||
          s.eventSubject === d.id) &&
        onSale(s, d) &&
        !(s.exclusive[d.id]?.until > s.month) &&
        s.markets.some((m) => compatible(m, d)),
    )
    .at(-1);
  if (!phone) return;
  return {
    ...story(
      "A velvet rope for phones",
      "The manufacturer of the " +
        phone.name +
        " offers first rights. A signing fee buys a year without competing offers.",
      {
        ...choice("Sign exclusive deal", 60000 + total(s) * 2),
        detail:
          "Stock " +
          phone.name +
          " exclusively for 12 mo" +
          (!s.phones.includes(phone.id) && s.phones.length
            ? " · +$2,400 monthly inventory costs"
            : ""),
        apply: () => {
          s.exclusive[phone.id] = { owner: s.name, until: s.month + 12 };
          if (!s.phones.includes(phone.id)) s.phones.push(phone.id);
        },
      },
      pass(),
    ),
    subject: phone.id,
  };
}

function acquisition(s: State) {
  if (s.month < 36 || total(s) < 500) return;
  const price = Math.round(
    total(s) * 680 +
      s.cash -
      s.debt +
      s.markets.reduce((sum, m) => sum + m.sites * 30000, 0),
  );
  if (price <= 0) return;
  return story(
    "An offer for the company",
    "Juniper Vale Capital will buy every share and assume all liabilities. The bid reflects your cash, debt, subscribers and sites.",
    {
      ...choice("Sell for " + money(price)),
      detail: "Ends this run with an acquisition",
      final: true,
      apply: () => {
        s.end = "Acquired by Juniper Vale Capital for " + money(price);
      },
    },
    choice("Stay independent"),
  );
}

// Story factories return nothing when the event would not make sense.
// The last option is always free and doubles as the default after three months.
export const stories: Record<string, (s: State) => Story | undefined> = {
  auction,
  handset,
  acquisition,
  clone: (s) => {
    if (!s.pirate && !active(s, "amps", "a", "b", "x")) return;
    return story(
      s.pirate ? "One phone, 83 parrots" : "Duplicate serial numbers",
      s.pirate
        ? "A single subscriber appears to be calling from every port on the coast. The bill is addressed to “The Sea.”"
        : "An ESN cloning ring is driving unpaid minutes. Legitimate subscribers are disputing their bills.",
      choice("Audit affected accounts", 26000 + total(s) * 2, [
        "fraud",
        -0.04,
        6,
      ]),
      choice(
        "Tighten signup checks",
        0,
        ["growth", -0.14, 3],
        ["fraud", -0.02, 3],
      ),
      choice(
        "Write off disputed calls",
        0,
        ["fraud", s.pirate ? 0.12 : 0.06, 4],
        ["satisfaction", -6, 4],
      ),
    );
  },
  outage: (s) =>
    story(
      "A very quiet morning",
      "A cut fiber route has taken switching capacity offline. Emergency crews can reroute service before the morning commute.",
      choice("Rent a backup line", 17000 + total(s) * 2, ["capacity", 0.08, 2]),
      choice(
        "Wait for repairs",
        0,
        ["capacity", -0.35, 2],
        ["satisfaction", -9, 2],
      ),
    ),
  bankrupt: (s) => {
    if (s.researched.includes("factory")) return;
    return story(
      "The vendor folded",
      "A radio supplier has entered bankruptcy. Its warehouse is selling spare parts in bulk.",
      choice(
        "Stock the repair depot",
        57000 + 3 * total(s),
        ["expenses", -6000, 9],
        ["capacity", 0.08, 9],
      ),
      choice("Source parts as needed", 0, ["expenses", 4000 + total(s), 6]),
    );
  },
  dispute: (s) => {
    if (s.roaming === "Local") return;
    return story(
      "Roaming dispute",
      "A partner wants a minimum traffic commitment in exchange for access to its best routes.",
      choice(
        "Guarantee minutes",
        0,
        ["expenses", 5500 + total(s), 6],
        ["satisfaction", 7, 6],
      ),
      choice("Reroute travelers", 0, ["satisfaction", -9, 5]),
    );
  },
  flood: (s) => {
    if (!active(s, "x", "do", "revA", "revB", "lte", "wimax", "nsa", "sa"))
      return;
    return story(
      "The all-night download",
      "A software update sent every compatible device looking for the same file. More customers are asking about mobile data.",
      choice(
        "Rent extra backhaul",
        29000 + total(s) * 2,
        ["growth", 0.25, 4],
        ["capacity", 0.1, 4],
      ),
      choice(
        "Open the floodgates",
        0,
        ["growth", 0.18, 4],
        ["demand", 0.45, 4],
      ),
      choice("Stagger the rollout", 0, ["satisfaction", -4, 3]),
    );
  },
  foundation: (s) =>
    story(
      "Sinking investment",
      "The soil under a switching facility is settling. A contractor suggests solving this with a larger rug.",
      choice("Reinforce the foundation", 27000 + total(s)),
      choice("Lease temporary space", 0, [
        "expenses",
        7500 + Math.round(total(s) / 4),
        6,
      ]),
    ),
  launch: (s) => {
    if (year(s) < 2007) return;
    return story(
      "A line around the block",
      "A new smartphone is drawing a crowd. Rival sales staff are already handing out flyers.",
      choice(
        "Sponsor a midnight demo",
        45000 + total(s),
        ["growth", 0.32, 6],
        ["demand", 0.17, 6],
      ),
      choice("Offer a trade-in weekend", 23000 + total(s), [
        "satisfaction",
        7,
        4,
      ]),
      pass(),
    );
  },
  war: (s) => {
    if (year(s) < 2012) return;
    return story(
      "Unlimited everything",
      "A rival promises endless data. Customers are calling to ask whether that includes the entire internet.",
      choice(
        "Match the promotion",
        0,
        ["growth", 0.3, 6],
        ["demand", 0.38, 6],
        ["expenses", total(s) * 4, 6],
      ),
      choice("Reward loyal accounts", total(s) * 6, ["satisfaction", 6, 5]),
      choice("Hold the line", 0, ["growth", -0.28, 5]),
    );
  },
  shortage: (s) =>
    story(
      "A shipment goes missing",
      "A cargo container full of radios is stranded in customs. The paperwork lists several thousand musical instruments.",
      choice("Airfreight replacement parts", 21000 + total(s)),
      choice("Cannibalize test units", 0, ["capacity", -0.13, 5]),
    ),
  revival: (s) => {
    if (
      year(s) < 2016 ||
      !active(s, "amps", "a", "b", "x", "adv", "revA", "revB")
    )
      return;
    return story(
      "Second life for old radios",
      "A fleet operator has hundreds of terminals with nowhere to connect. A long-term contract could fund your legacy footprint.",
      choice(
        "Host the fleet",
        0,
        ["capacity", -0.22, 12],
        ["expenses", -13000, 12],
      ),
      choice(
        "Run a limited pilot",
        0,
        ["capacity", -0.08, 6],
        ["expenses", -5000, 6],
      ),
      pass(),
    );
  },
  retro: (s) => {
    if (year(s) < 2005) return;
    return story(
      "Flip phones are back",
      "A film star snapped a vintage phone shut on screen. By breakfast every store had a waiting list.",
      choice(
        "Refurbish a batch",
        s.researched.includes("handsets") ? 9000 : 42000,
        ["growth", 0.38, 4],
      ),
      choice("Host a vintage swap", 7000, ["satisfaction", 4, 3]),
      pass(),
    );
  },
  fair: (s) =>
    story(
      "County fair season",
      "The fair board needs a temporary network. The headliner requires perfect reception and a bowl of orange candies.",
      choice(
        "Bring a mobile cell",
        30000,
        ["growth", 0.22, 5],
        ["satisfaction", 4, 3],
      ),
      choice("Use existing sites", -11000, ["capacity", -0.3, 2]),
      pass(),
    ),
  pirate: (s) => {
    if (!s.pirate) return;
    return story(
      "An invoice in doubloons",
      "An entire yacht club has signed up under a single name. All 200 members claim to be the treasurer.",
      choice("Send the auditors", 35000 + total(s), ["fraud", -0.07, 5]),
      choice(
        "Freeze the whole club",
        0,
        ["growth", -0.18, 3],
        ["satisfaction", -4, 3],
      ),
      choice("Accept a treasure map", 0, ["fraud", 0.13, 5]),
    );
  },
  billing: (s) =>
    story(
      "The 900-page bill",
      "A billing error printed one page per call. Customers are reporting trouble opening their mailboxes.",
      choice("Issue account credits", 4 * total(s), ["satisfaction", 6, 3]),
      choice("Staff a hotline", 0, ["expenses", 3500, 3]),
      choice("Send an apology", 0, ["satisfaction", -7, 3]),
    ),
  towers: (s) => {
    if (!s.markets.some((m) => m.type === "Rural" && m.sites)) return;
    return story(
      "Rural access grant",
      "A cooperative will fund maintenance if you reserve airtime for remote users.",
      choice(
        "Reserve airtime",
        -85000,
        ["capacity", -0.16, 12],
        ["satisfaction", 5, 12],
      ),
      pass(),
    );
  },
  venue: (s) => {
    if (!s.markets.some((m) => m.type === "Urban" && m.sites)) return;
    return story(
      "A stadium full of phones",
      "A downtown arena offers naming rights to its concourse. Fans will expect reliable service on game night.",
      choice(
        "Sponsor the arena",
        38000 + total(s),
        ["growth", 0.19, 8],
        ["capacity", -0.13, 8],
      ),
      pass(),
    );
  },
  sunset: (s) => {
    if (s.researched.includes("factory")) return;
    const cutoff = year({ ...s, month: s.pendingSince ?? s.month });
    const retiring = techs.find((t) => active(s, t.id) && t.until === cutoff);
    if (!retiring) return;
    return story(
      "The last production run",
      "Vendor support for " +
        retiring.name +
        " has ended. The factory will take one final order before the line closes. Your existing network can stay in service.",
      choice("Buy spare modules", 71000, ["expenses", -8000, 12]),
      choice("Rely on third-party repair", 0, ["capacity", -0.07, 4]),
    );
  },
  enterprise: (s) => {
    if (!active(s, "wimax", "lte", "sa")) return;
    return story(
      "The last mile",
      "Local offices want a wireless backup when their cable fails. A support contract will keep your engineers busy.",
      choice(
        "Guarantee peak bandwidth",
        -230000,
        ["capacity", -0.28, 12],
        ["expenses", 7000, 12],
      ),
      choice("Offer nights and weekends", -45000, ["capacity", -0.07, 9]),
      pass(),
    );
  },
  prepaid: (s) => {
    if (!s.prepaid) return;
    return story(
      "Corner store distribution",
      "A convenience chain wants prepaid starter packs by the register.",
      choice(
        "Supply the stores",
        16000 + total(s),
        ["growth", 0.23, 7],
        ["fraud", 0.02, 7],
      ),
      pass(),
    );
  },
};

function medal(
  id: string,
  name: string,
  goal: string,
  earned: (s: State) => boolean,
) {
  return { id, name, goal, earned };
}
export const achievements = [
  ...specials,
  medal("digital", "First bits", "Deploy a digital voice layer.", (s) =>
    active(s, "a", "b", "x", "sa", "volte"),
  ),
  medal(
    "positive",
    "In the black",
    "Post twelve profitable months in a row.",
    (s) => s.month >= 12 && s.history.slice(-12).every((r) => r.profit > 0),
  ),
  medal(
    "expansion",
    "Across the county line",
    "Sign up customers in two markets.",
    (s) => s.markets.filter((m) => m.subs > 0).length >= 2,
  ),
  medal(
    "book",
    "Five figures",
    "Serve 10,000 subscribers.",
    (s) => total(s) >= 10000,
  ),
  medal(
    "value",
    "Pocket change",
    "Reach 25,000 subscribers on prepaid at $40 or less.",
    (s) => s.prepaid && s.price <= 40 && total(s) >= 25000,
  ),
  medal(
    "solvent",
    "Deep pockets",
    "Hold $10 million in cash after debt.",
    (s) => s.cash - s.debt >= 1e7,
  ),
  medal(
    "rural",
    "Country roads",
    "Run profitable service in three rural markets.",
    (s) =>
      s.markets.filter((m) => m.type === "Rural" && m.profit > 0).length >= 3,
  ),
  medal("devices", "Made in house", "Stock a custom handset.", (s) =>
    s.phones.some((id) => id.startsWith("own-")),
  ),
  medal(
    "air",
    "Against the tide",
    "Operate Mobile WiMAX in two markets.",
    (s) =>
      s.markets.filter((m) => m.layers.some((l) => l.tech === "wimax"))
        .length >= 2,
  ),
  medal(
    "next",
    "Fast lane",
    "Deploy LTE by the end of 2012.",
    (s) => year(s) <= 2012 && active(s, "lte"),
  ),
  medal(
    "wholesale",
    "The host",
    "Earn $100,000 wholesale in a month.",
    (s) => (s.history.at(-1)?.wholesale ?? 0) >= 100000,
  ),
  medal(
    "legacy",
    "Long live CDMA",
    "Turn a profit with a CDMA layer active in 2025 or later.",
    (s) =>
      year(s) >= 2025 &&
      (s.history.at(-1)?.profit ?? 0) > 0 &&
      active(s, "a", "b", "x"),
  ),
  medal("5g", "On your own", "Launch standalone 5G.", (s) => active(s, "sa")),
  medal("nation", "Coast to coast", "Serve customers in every market.", (s) =>
    s.markets.every((m) => m.subs > 0),
  ),
  medal(
    "profit",
    "Seven zeroes",
    "Earn $10 million profit in one month.",
    (s) => (s.history.at(-1)?.profit ?? 0) >= 1e7,
  ),
  medal(
    "flag",
    "You Wouldn't Download a Carrier",
    "Survive ten years in Pirate Edition.",
    (s) => s.pirate && s.month >= 120 && s.cash >= -250000,
  ),
];

export function eventDetails(s: State): Story | null {
  if (!Object.hasOwn(stories, s.pending)) return null;
  return stories[s.pending](s) ?? null;
}
export function resolveEvent(s: State, index: number, automatic = false) {
  const event = eventDetails(s);
  const c = event?.choices[index];
  if (!event || !c || s.end || (c.cost > 0 && s.cash < c.cost)) return false;
  s.cash -= c.cost;
  for (const [kind, value, duration] of c.modifiers)
    s.effects.push({
      label: event.title,
      kind,
      value,
      until: s.month + duration,
    });
  c.apply?.();
  news(
    s,
    event.title,
    (automatic ? "Deadline passed. " : "") + c.text + " · " + consequences(c),
    c.final ? "award" : "check",
  );
  s.lastEvent = s.pending;
  s.pending = "";
  delete s.pendingSince;
  delete s.eventSubject;
  return true;
}

export function eventsTick(s: State) {
  if (s.month % 12 === 0) {
    const y = year(s);
    if (headlines[y]) news(s, "Industry brief · " + y, headlines[y]);
    for (const t of techs) {
      if (t.year === y)
        news(
          s,
          t.name + " is here",
          "Your engineers can now study " + t.name + ". " + t.description,
          "research",
        );
      if (t.until === y && active(s, t.id))
        news(
          s,
          t.name + " support ends",
          s.researched.includes("factory")
            ? "In-house manufacturing keeps your equipment supplied."
            : "Keep operating at higher costs or research in-house manufacturing. No shutdown is required.",
          "alert",
        );
    }
  }
  for (const a of achievements) {
    if (!s.achievements.includes(a.id) && a.earned(s)) {
      s.achievements.push(a.id);
      news(s, "Achievement · " + a.name, a.goal, "award");
    }
  }
  if (s.pending) {
    s.pendingSince ??= s.month;
    const event = eventDetails(s);
    if (!event) {
      news(
        s,
        "Opportunity closed",
        "The terms changed before a decision was made.",
      );
      s.pending = "";
      delete s.pendingSince;
      delete s.eventSubject;
    } else if (s.month - (s.pendingSince ?? s.month) >= 3)
      resolveEvent(s, event.choices.length - 1, true);
    return;
  }
  // One decision window per cycle. Frequency stays manageable at high speed.
  if (s.month % (s.pirate ? 6 : 9) !== 4) return;
  const eligible = Object.keys(stories).filter(
    (key) => key !== s.lastEvent && stories[key](s),
  );
  if (!eligible.length) return;
  const id = eligible.includes("sunset")
    ? "sunset"
    : eligible[Math.floor(rand(s) * eligible.length)];
  s.pending = s.pirate && s.month === 4 ? "pirate" : id;
  s.pendingSince = s.month;
  delete s.eventSubject;
  const event = eventDetails(s)!;
  if (event.subject) s.eventSubject = event.subject;
  news(
    s,
    event.title,
    "Decision open for three months. " + event.body,
    "alert",
  );
}

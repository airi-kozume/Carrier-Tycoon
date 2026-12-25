# Contributing to Carrier Tycoon

Original contributions to Carrier Tycoon use the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE). Use `LicenseRef-MITNC-1.0` in SPDX headers. When sharing copies or substantial portions of the project, include the full license and preserve the restrictions in Section 2.

Third-party code, fonts and artwork retain their own licenses. For new third-party material, document the source and license in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and include the required notices in both builds.

Keep the game playable without accounts or network requests.

## Simulation

State is plain serializable data in src/types.ts. The engine initializes a seeded carrier. A tick calculates demand and churn, settles the monthly ledger, records achievement streaks, advances the calendar, updates devices and rivals, finishes research, expires effects, rolls industry events and checks insolvency. Month zero is January 1995. Values use dollars, MHz and fractions except satisfaction, which uses points out of 100.

Use rand(s) from src/util.ts for repeatable outcomes. Rendering and price previews must never advance the live random stream. Avoid wall-clock logic in simulation code. Dates in histories mark the closing balance after a tick.

## Extending content

- **Home markets and scenarios** · Add a unique region tuple in src/network.ts. Pick Urban, Suburban or Rural and its base population. Add a scenario in src/scenarios.ts using the exact home name, sites and lines. The first market is the home market. For another historical opening, extend newGame in src/engine.ts with a starting month, equipment, portfolio and rival state. Initialize matching research and use compatible bands. Check date-sensitive achievements against the new start.
- **Radios** · Define frequencies and a radio entry in src/network.ts. The research prerequisite and deployed anchor are separate. Use zero MHz only for an enhancement sharing an anchor. Only voice-capable standards can launch a market independently. Update stats for special behavior. Extend the device radioOrder array at the end so old custom handset bit masks still decode. Check competitor selection in src/competition.ts.
- **Handsets** · Append a model in src/customers.ts. Give it a permanent ID, fictional name, form, release year, lifespan, wholesale price, popularity, then space-separated technology and band IDs. Exercise compatibility, retirement, exclusivity and extended production.
- **Events and news** · Add a year to headlines or a factory to stories in src/events.ts. Return undefined when ineligible. Return a stable subject for limited offers. Choices charge positive costs or pay negative costs and may set timed effects. The last choice must be free and nonterminal because it runs on expiry. Add fixtures to tests/events.test.mjs for new triggers.
- **Medals** · Add a goal with an immutable ID, name, description and predicate to achievements or specials. Store longer streaks in src/milestones.ts, with progress labels for the catalogue. Test exact thresholds and interrupted streaks.
- **Art** · Edit the SVG files in public or regenerate the skyline with Python 3 using `python3 tools/skyline.py`. Keep the tower visible on narrow screens.
- **UI** · Views return markup and register callbacks through UI.btn. Use confirmation for purchases and destructive actions. The shell controls time, dialogs and storage. Do not interpolate unchecked player input. Keep one-thumb controls at least 44 CSS pixels.
- **Saves** · Preserve stable IDs. Update src/save.ts validation and migrate older layouts before validation. Version 1 lacks challenge and effect metadata. Version 2 supports optional fields and counters. Add a round-trip test before changing the schema.

## Before opening a pull request

Run the commands in README, including npm run mobile. Use `npx prettier --write src/*.ts tests/*.mjs` for formatting. Add deterministic tests for new rules. Check 360×640 and 390×844 in portrait, dark mode and static hosting under a subpath. Include the seed, strategy, expected trade-off and observed outcome with balance changes. Do not commit compiled files or private saves.

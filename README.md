# Carrier Tycoon

[Download the latest release](https://github.com/airi-kozume/Carrier-Tycoon/releases/latest) · Choose the HTML file to play offline or the web ZIP to self-host.

![Pixel skyline with a red and white cellular tower](public/skyline.svg)

It’s January 1995. Your first analog customers are on the air. Will you build national coverage, sell roaming on rural routes, or keep a regional CDMA network running long after the last supplier quits?

Carrier Tycoon is a single-player, offline-capable business game for mobile and desktop browsers. No account, ads, tracking, purchases or server simulation. The current source is available under [MITNC-1.0](LICENSE).

## Your first year

Start immediately as Ember Wireless, or open **Settings → New game** to pick a name, home market, difficulty, guided start and optional Pirate Edition. The clock starts paused. Play closes a month every three seconds. The fastest speed closes a year in three seconds. Switching between game tabs preserves your speed and progress through the month. Closing the last dialog restores your previous speed. A manual pause stays in effect. Hiding the game, starting a new carrier or importing a save leaves the clock paused.

1. **Overview** shows your opening monthly run rate, then your latest results. Tap cash to inspect costs and borrow. The chart toggles between recent history and a twelve-month estimate with current rivals and no new events. Tap the trophy for 25 achievements.
2. **Network** lets you add sites for coverage and capacity. Above 85% load, reliability starts to suffer. A license buys finite local spectrum. Each radio uses a compatible channel across all sites. Upgrades unlock equipment tiers.
3. **Customers** sets prices, subsidies, prepaid service, advertising and roaming. Stock phones that match local radios and bands. A shortage damages sales. In Pirate Edition, visit fraud prevention early.
4. **Market** compares the four rival strategies and tracks mergers. Choose Wholesale under Customers, then approach an eligible rival to sell access.
5. **Research** unlocks digital voice and later packet services. Fund IS-95A, then deploy it in Network. Keep a voice layer when adding data-only radios. Alternative-history projects can sustain old hardware and handsets indefinitely.

Cash purchases are immediate. Monthly profit excludes capital purchases. Market profit excludes central expenses. Interest costs 0.75% a month. Finish a month below −$250,000 and creditors take over. You can also sell voluntarily or play without an end date. A national carrier operates in at least nine of twelve markets.

Dates and bands draw on North American history. Regions, carrier economics, devices, capacity units, vendor deadlines and auctions are game abstractions. Rivals maintain one flagship technology per market and keep licenses when migrating. “The Last 1x Standing” counts the simulated roster.

**Preservation challenges in 1.1** · If It Ain't Broke requires zero layer retirements before January 2035, including duplicate channels. Earlier saves qualify unless the founding AMPS layer is gone or the saved news records a retirement. The Smithsonian Has Called checks all seven families in a single market each monthly close. Either cdmaOne revision, any EV-DO revision and either 5G architecture count. Check the trophy panel for missing families.

## Build and run

Use Node.js 24, npm and tar. From the project root run the following.

```sh
npm ci
npm test
npm run build
npm run serve
```

Visit **http://localhost:3000/**. Set PORT to change the port. Rebuild after editing. For browser tests, stop the local server, run `npx playwright install chromium` and then `npm run mobile`. The suite also recognizes system Chromium at /usr/bin/chromium.

**Offline** · The build produces a self-contained Carrier-Tycoon.html. Open it directly in a browser that allows scripts in local files. Browser storage for file URLs varies. The hosted version preloads its offline cache over HTTPS or localhost. Let the first load finish before disconnecting. Save data lives in localStorage per site and path. Use **Settings → Export save** to back up before clearing storage or moving devices. Import asks before replacing progress.

## Publish

Upload the entire **dist/** folder to any static host. Keep filenames and relative paths intact. A subdirectory such as /carrier-tycoon/ works. Retain the applicable license and third-party notices when redistributing the game.

## GitHub releases

Pull requests and pushes to main run the simulation tests, production build and mobile browser suite. To publish a release, update the package version and lockfile, add release notes in `releases/vX.Y.Z.md`, then push a matching `vX.Y.Z` tag. The workflow publishes the tested offline HTML, static web ZIP and SHA-256 checksums on GitHub Releases.

## License

The original project material is source-available under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE). Its SPDX identifier is `LicenseRef-MITNC-1.0`. When redistributing copies or substantial portions, include the license and preserve Section 2, which excludes Anthropic and the other parties defined there.

**[Version 1.1.2](releases/v1.1.2.md) was the final GPL-3.0-or-later release.** Earlier releases and v1.1.2 retain their original terms. See the [license distributed with v1.1.2](https://github.com/airi-kozume/Carrier-Tycoon/blob/v1.1.2/LICENSE).

Bundled fonts and other third-party components remain subject to their respective licenses and are not relicensed under MITNC.

See [CONTRIBUTING.md](CONTRIBUTING.md), [LICENSE](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.md).

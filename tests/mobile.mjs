import { chromium } from "playwright";
import { server } from "../serve.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
});
try {
  // Check that switching screens neither pauses nor resets a partially elapsed month.
  const nav = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await nav.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await nav.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  await nav.goto(
    "http://localhost:" + server.address().port + "/carrier-tycoon/",
  );
  const tap = (name) =>
    nav.getByRole("button", { name, exact: true }).click({ timeout: 2000 });
  const selected = async (name) =>
    assert.equal(
      await nav
        .getByRole("button", { name, exact: true })
        .evaluate((b) => b.classList.contains("active")),
      true,
    );
  await tap("Network");
  await nav.clock.runFor(3100);
  await selected("Pause");
  for (const [speed, ms, month] of [
    ["Play", 3000, "Feb"],
    ["Fast forward", 850, "Mar"],
    ["12×", 250, "Apr"],
  ]) {
    await tap(speed);
    await tap("Manage network");
    await nav.clock.runFor(5000);
    await tap("Close");
    await selected(speed);
    await nav.clock.runFor(ms - 1);
    for (const tab of [
      "Customers",
      "Market",
      "Research",
      "Overview",
      "Network",
    ]) {
      await tap(tab);
      await selected(speed);
    }
    await nav.clock.runFor(1);
    assert.equal(
      await nav.getByText(month + " 1995", { exact: true }).count(),
      1,
    );
  }
  await tap("Manage network");
  await nav.getByRole("button", { name: /Build 3 sites/ }).click();
  await tap("Cancel");
  await nav.clock.runFor(4000);
  await nav.getByRole("button", { name: /Build 3 sites/ }).click();
  await tap("Confirm");
  await selected("12×");
  await nav.clock.runFor(250);
  assert.ok(await nav.getByRole("dialog").isVisible());
  await nav.clock.runFor(4000);
  await nav.keyboard.press("Escape");
  await selected("12×");
  await tap("Pause");
  await tap("Manage network");
  await tap("Close");
  await nav.clock.runFor(4000);
  await selected("Pause");
  assert.equal(await nav.getByText("May 1995", { exact: true }).count(), 1);
  await nav.close();
  console.log(
    "Tab navigation preserves pause, speed and elapsed time. Dialog resume, nested confirmation, event dismissal and manual pause passed.",
  );
  for (const [width, height] of [
    [390, 844],
    [360, 640],
    [1366, 900],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e);
      console.error(e);
    });
    await page.goto(
      "http://localhost:" + server.address().port + "/carrier-tycoon/",
    );
    await page.evaluate(() => document.fonts.ready);
    const capture = async (id) => {
      if (process.env.CAPTURE)
        await page.screenshot({
          path: process.env.CAPTURE + width + id + ".png",
        });
    };
    const check = async () => {
      assert.deepEqual(errors, []);
      assert(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("dialog[open]")].every(
              (d) => d.scrollWidth <= d.clientWidth + 1,
            ),
        ),
      );
    };
    await capture("a");
    await check();
    const click = async (name) => {
      await page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click({ timeout: 2500 });
      await check();
    };
    await click("Network");
    await capture("b");
    await click("Manage network");
    await capture("c");
    await click(/Build 3 sites/);
    await click("Confirm");
    await click("Customers");
    await capture("d");
    await click("Market");
    await capture("e");
    await click("Research");
    await capture("f");
    await click("View");
    await click(/Start research/);
    await click("Confirm");
    await click("Customers");
    await click("Edit plan");
    await click("$65");
    await click("Overview");
    await click("12×");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor({ timeout: 4000 });
    await capture("g");
    await check();
    await dialog.getByRole("button").last().click();
    await click("Confirm");
    await click("Pause");
    await click("Network");
    await click("Manage network");
    await click("Deploy radios");
    await dialog
      .getByRole("button", { name: /Cellular 850/ })
      .last()
      .click();
    await click("Confirm");
    await click("Overview");
    await click("Achievements");
    for (const title of ["If It Ain't Broke", "The Smithsonian Has Called"])
      assert.equal(
        await dialog.getByRole("heading", { name: title }).count(),
        1,
      );
    assert.match(await dialog.innerText(), /Still needed/);
    await capture("h");
    await click("Close");
    await click("Settings");
    await click("Dark theme");
    await click("Close");
    await capture("i");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.context().setOffline(true);
    await page.reload();
    await page
      .getByText("May 1995", { exact: true })
      .first()
      .waitFor({ timeout: 3000 });
    await page
      .getByText(/IS-95A cdmaOne/)
      .first()
      .waitFor({ timeout: 3000 });
    await click("Settings");
    const download = page.waitForEvent("download");
    await click("Export save");
    const file = await (await download).path();
    await click("New game");
    await page.getByLabel("Carrier name").fill("Moonbeam");
    await page.getByLabel("Pirate Edition").check();
    await page.getByLabel("Home market").selectOption("1");
    await capture("j");
    await click("Found carrier");
    await click("Confirm");
    await page
      .getByRole("heading", { name: "Moonbeam" })
      .waitFor({ timeout: 2000 });
    await click("Settings");
    await page.locator("#file").setInputFiles(file);
    await click("Confirm");
    await page
      .getByRole("heading", { name: "Ember Wireless" })
      .waitFor({ timeout: 2000 });
    await check();
    console.log(
      width +
        "×" +
        height +
        " campaign, autosave, offline reload, new game and import passed",
    );
    await page.close();
  }
  const portable = await browser.newPage();
  await portable.context().setOffline(true);
  await portable.setContent(
    await readFile(new URL("../Carrier-Tycoon.html", import.meta.url), "utf8"),
  );
  await portable
    .getByRole("button", { name: "Network", exact: true })
    .click({ timeout: 2000 });
  await portable.getByText("Manage network").waitFor({ timeout: 2000 });
  console.log("Standalone file passed");
} finally {
  await browser.close();
  server.close();
}

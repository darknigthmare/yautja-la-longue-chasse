/** Standalone Chromium check of the actual RTS route component and CSS.
 * No server, network or saved profile. Media is offline, so this measures
 * the selector and paused game state, not the artwork or Next routing. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { loadRtsV243, runRts17NativeV243 } from "./qa-clan-war-rts17-v243.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const { entries } = JSON.parse(await readFile(new URL("../app/game/clanWarBibleV6Source.json", import.meta.url), "utf8"));
const mandates = entries.filter(row => row.sheet === "Scénarios RTS").sort((a, b) => a.id.localeCompare(b.id));
const maps = new Map(entries.filter(row => row.sheet === "Cartes des escarmouches").map(row => [row.id, row.title]));
assert.equal(mandates.length, 24);
assert.equal(new Set(mandates.map(row => row.id)).size, 24);

// Build both receipts from public commands. The browser must restore these
// local reports without writing to the active checkpoint or the campaign.
const api = await loadRtsV243();
const native = runRts17NativeV243(api);
const victory = api.serializeWarRts25dV243(native.state);
const safe = api.restoreWarRts25dV243(native.snapshots["same-patient-returned"], api.DEFAULT_WAR_RULES_V6);
assert.ok(safe);
const withdraw = api.commandWarRts25dV243(safe, { kind: "retreat" });
assert.ok(withdraw.accepted, withdraw.message);
assert.equal(withdraw.state.phase, "retreat");
const retreat = api.serializeWarRts25dV243(withdraw.state);
assert.equal(api.restoreWarRts25dV243(retreat, api.DEFAULT_WAR_RULES_V6)?.phase, "retreat");
const key = "yautja.clan-war.rts25d.v243";

const bundle = await build({
  absWorkingDir: root, bundle: true, write: false, platform: "browser", format: "iife",
  outfile: "mandates.js", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".module.css": "local-css" }, external: ["/game/*"],
  stdin: { resolveDir: root, loader: "tsx", contents: [
    "import { createRoot } from 'react-dom/client';",
    "import RtsPage from './app/clan-war/rts/page.tsx';",
    "createRoot(document.getElementById('root')).render(<RtsPage />);",
  ].join("\n") },
});
const javascript = bundle.outputFiles.find(file => file.path.endsWith(".js"))?.text;
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"))?.text;
assert.ok(javascript && css);
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style>' +
  '<link rel="stylesheet" href="/mandates.css"></head><body><div id="root"></div>' +
  '<script src="/mandates.js"></script></body></html>';
const start = "http://127.0.0.1/clan-war/rts";
const responses = new Map([
  [start, { contentType: "text/html; charset=utf-8", body: html }],
  [new URL("/mandates.js", start).href, { contentType: "text/javascript; charset=utf-8", body: javascript }],
  [new URL("/mandates.css", start).href, { contentType: "text/css; charset=utf-8", body: css }],
]);

async function check(browser, width, height, touch) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, locale: "fr-FR" });
  try {
    await context.route("**/*", route => route.fulfill(responses.get(route.request().url()) ?? { status: 404 }));
    const page = await context.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    const slots = {
      [key]: retreat, [key + ".archive.invalid"]: "{",
      ...(touch ? { [key + ".archive.first"]: victory, [key + ".archive.second"]: victory } : {}),
    };
    await page.addInitScript(records => {
      for (const [name, raw] of Object.entries(records)) localStorage.setItem(name, raw);
    }, slots);
    await page.goto(start);
    const game = page.getByTestId("clan-rts25d-v234");
    const briefing = game.getByRole("dialog", { name: "Briefing de la mission" });
    const pause = game.getByRole("dialog", { name: "Menu de commandement" });
    const select = pause.getByRole("combobox", { name: "Choisir un mandat" });
    const prepare = pause.getByRole("button", { name: "Préparer ce mandat" });
    const activate = button => touch ? button.tap() : button.click();

    async function readCard(dialog, row, activeId) {
      const field = column => row.fields.find(item => item.column === column).value;
      const location = maps.get(field("C"));
      assert.ok(location, row.id);
      const card = dialog.locator('[data-rts-mandate-preview="' + row.id + '"]');
      await card.waitFor({ state: "visible" });
      const result = await card.evaluate(element => {
        const dialog = element.closest('[role="dialog"]'), picker = element.parentElement;
        const input = picker.querySelector("select"), action = picker.querySelector("button");
        const bounds = dialog.getBoundingClientRect();
        const layout = [document.documentElement, dialog, picker, element].map(node => node.scrollWidth - node.clientWidth);
        const controls = [input, element, action].map(node => {
          const box = node.getBoundingClientRect();
          return { left: box.left, right: box.right, height: box.height };
        });
        return {
          text: element.textContent, selection: input.value,
          announced: !!element.id && input.getAttribute("aria-describedby") === element.id &&
            element.getAttribute("role") === "status" && element.getAttribute("aria-atomic") === "true",
          overflow: Math.max(...layout, ...controls.flatMap(box => [bounds.left - box.left, box.right - bounds.right])),
          targetHeight: Math.min(controls[0].height, controls[2].height),
        };
      });
      assert.equal(result.selection, row.id);
      assert.equal(result.announced, true);
      assert.ok(result.overflow <= 1, row.id + " overflow " + result.overflow + "px at " + width + "px");
      assert.ok(result.targetHeight >= 44, row.id + " target " + result.targetHeight);
      for (const value of [row.title, location, "Rang minimal " + field("D"), field("E"),
        field("G") + " PC max.", "Ravitaillement de départ " + field("H")]) {
        assert.ok(result.text.includes(value), row.id + " — " + value);
      }
      assert.equal(result.text.includes("Mandat en cours · " + activeId), row.id !== activeId);
      assert.equal(await game.getAttribute("data-rts-mission"), activeId);
      return result.overflow;
    }

    const first = mandates[0], last = mandates.at(-1);
    await briefing.getByRole("button", { name: "Reprendre la position enregistrée" }).waitFor();
    let overflow = await readCard(briefing, first, first.id);
    await activate(briefing.getByRole("button", { name: "Déployer les détachements" }));
    await page.waitForFunction(() => Number(document.querySelector("[data-rts-time]")?.dataset.rtsTime) > 0);
    await page.keyboard.press("Escape");
    await pause.waitFor({ state: "visible" });
    await page.waitForFunction(() => document.activeElement?.textContent === "Reprendre le commandement");
    const state = () => game.evaluate(node => ({
      id: node.dataset.rtsMission, time: node.dataset.rtsTime,
      selection: node.dataset.rtsSelection, paused: node.dataset.rtsPaused,
    }));
    const paused = await state();
    assert.equal(paused.paused, "true");
    assert.ok(Number(paused.time) > 0);
    assert.deepEqual(await select.locator("option").evaluateAll(options => options.map(o => o.value)), mandates.map(row => row.id));

    const next = pause.getByRole("button", { name: "Voir le suivant sans victoire" });
    const retry = pause.getByRole("button", { name: "Voir un repli ou une défaite" });
    const expectedCount = touch ? "1" : "0";
    assert.equal(await pause.locator("[data-rts-victories]").getAttribute("data-rts-victories"), expectedCount);
    const currentTrace = () => pause.locator("[data-rts-outcomes]").innerText();
    assert.match(await currentTrace(), /Sortie entamée/);
    assert.match(await pause.locator("[data-rts-live-progress]").innerText(), /\d+ \/ \d+ objectifs · \d+:\d+/);
    await select.selectOption("W3-RTS16");
    assert.equal(await pause.locator("[data-rts-live-progress]").count(), 0);
    await activate(next);
    assert.equal(await select.inputValue(), touch ? "W3-RTS18" : "W3-RTS17");
    if (touch) {
      assert.equal(await retry.isDisabled(), true, "A victory supersedes a retreat for recommended retries");
      await select.selectOption("W3-RTS17");
      assert.match(await currentTrace(), /Victoire · Repli/);
    } else {
      await select.selectOption(first.id);
      await activate(retry);
      assert.equal(await select.inputValue(), "W3-RTS17");
      assert.equal(await currentTrace(), "Repli");
    }
    assert.deepEqual(await state(), paused);
    await select.selectOption(last.id);
    await activate(next);
    assert.equal(await select.inputValue(), first.id, "Search wraps around the public roster");
    assert.equal(await select.evaluate(node => node === document.activeElement), true);
    // Begin the ordinary Tab sequence again after using the shortcuts.
    await pause.getByRole("button", { name: "Reprendre le commandement" }).focus();

    // Reach the native selector by Tab, then browse every mandate without preparing one.
    const focused = locator => locator.evaluate(node => node === document.activeElement);
    const controls = await pause.locator("button, select, a, input").count();
    for (let n = 0; n < controls && !await focused(select); n++) await page.keyboard.press("Tab");
    assert.ok(await focused(select), "Selector unreachable by Tab");
    for (const row of mandates) {
      if (row !== first) await page.keyboard.press("ArrowDown");
      overflow = Math.max(overflow, await readCard(pause, row, first.id));
      assert.ok(await focused(select), row.id + " lost focus");
      assert.deepEqual(await state(), paused, row.id + " changed the paused game");
    }
    await page.keyboard.press("Tab");
    assert.ok(await focused(prepare), "Prepare must follow the selector in the tab order");
    if (touch) await prepare.tap();
    else await page.keyboard.press("Enter");
    await briefing.waitFor({ state: "visible" });
    overflow = Math.max(overflow, await readCard(briefing, last, last.id));
    assert.deepEqual(await state(), { id: last.id, time: "0.00", selection: "", paused: "true" });
    assert.ok((await briefing.locator(":scope > p").allTextContents()).includes(last.title));
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), slots, "No checkpoint or archive changed");
    assert.equal(await briefing.locator("[data-rts-victories]").getAttribute("data-rts-victories"), expectedCount);
    assert.deepEqual(errors, []);
    return { width, height, cards: mandates.length, keyboard: true, preparedBy: touch ? "tap" : "Enter",
      localWins: Number(expectedCount), retreatObserved: true, positionsIntact: true, activeBefore: first.id, activeAfter: last.id, pausedTimePreserved: true, overflowPx: overflow };
  } finally {
    await context.close();
  }
}

const executablePath = process.env.AUDIT_CHROME_EXECUTABLE || process.env.CHROMIUM_PATH || process.env.CHROME_BIN ||
  [chromium.executablePath(), "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"].find(existsSync);
const browser = await chromium.launch({ headless: true,
  ...(executablePath ? { executablePath } : { channel: process.env.AUDIT_CHROME_CHANNEL || "chrome" }),
});
try {
  const cases = [await check(browser, 390, 844, true), await check(browser, 1280, 800, false)];
  console.log(JSON.stringify({ chromium: browser.version(), route: "/clan-war/rts", media: "offline", cases }, null, 2));
} finally {
  await browser.close();
}

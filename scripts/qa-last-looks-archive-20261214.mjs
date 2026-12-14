// The prepared ledger measures archive reading, not a playthrough of 40 adventures.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import quests from "../app/game/data/lastLooks.json" with { type: "json" };
import originals from "../app/game/data/lastLooksOriginal.json" with { type: "json" };
import { LOOK_PHASES, advanceLook, lastLooksSuccessor } from "../app/game/systems/lastLooks.ts";

function prepare(rows, finish) {
  let ledger;
  for (const q of rows) {
    for (const to of LOOK_PHASES.slice(0, 8).concat(finish ? [finish] : [])) {
      const after = advanceLook(ledger, { id: q.id, from: ledger?.records[q.id], to });
      assert.ok(after && lastLooksSuccessor(ledger, after));
      ledger = after;
    }
  }
  return ledger;
}

const output = await build({
  bundle: true, external: ["/game/*"], write: false, jsx: "automatic", outdir: "out", platform: "browser",
  define: { "process.env.NODE_ENV": '"production"' },
  stdin: { loader: "tsx", resolveDir: resolve("app/game"), contents: `
    import { createRoot } from "react-dom/client";
    import { LastLooksContext } from "./LastLooksContext";
    import { LastLooksArchive } from "./LastLooksPanel";
    const ledger = JSON.parse(localStorage.getItem("test-ledger"));
    createRoot(document.querySelector("main")).render(
      <LastLooksContext.Provider value={{ ledger, playSound: () => {}, commit() { throw Error("Archive attempted a write"); } }}>
        <LastLooksArchive />
      </LastLooksContext.Provider>);
  ` },
});
const asset = ext => Buffer.from(output.outputFiles.find(f => f.path.endsWith(ext)).contents);
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", async route => {
    const { pathname } = new URL(route.request().url());
    const serve = (body, contentType) => route.fulfill({ status: 200, body, contentType });
    if (pathname === "/") return serve('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/main.css"><main></main><script src="/main.js"></script>', "text/html");
    if (pathname === "/main.js") return serve(asset(".js"), "application/javascript");
    if (pathname === "/main.css") return serve(asset(".css"), "text/css");
    if (/^\/game\/last-looks\/regard-\d\d-[123]\.webp$/.test(pathname)) return serve(await readFile("public" + pathname), "image/webp");
    return route.abort();
  });
  page.setDefaultTimeout(6000);
  await page.goto("http://memorial.test/");
  const archive = page.locator("[data-last-looks-archive]");
  const open = async ledger => {
    await page.evaluate(value => localStorage.setItem("test-ledger", JSON.stringify(value)), ledger);
    await page.reload();
    await archive.locator("summary").tap();
  };
  const entry = id => archive.locator('[data-memory-entry="' + id + '"]');
  const dialog = page.getByRole("dialog");
  const noOverflow = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  const close = async () => {
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  };
  await open(null);
  assert.match(await archive.innerText(), /premier témoin/);
  const partial = prepare([quests[0], quests[5]]);
  Object.assign(partial, advanceLook(partial, { id: quests[0].id, from: "verdict", to: "first-ending" }));
  await open(partial);
  assert.equal(await archive.locator("[data-memory-sector]").count(), 8);
  assert.equal(await archive.locator("[data-memory-entry]").count(), 2);
  assert.equal(await entry("regard-02").count(), 0);
  assert.equal(await archive.locator('[data-mark="sealed"]').count(), 1);
  assert.equal(await archive.locator('[data-mark="found"]').count(), 1);
  await archive.locator("[data-memory-pending]").tap();
  assert.equal(await entry("regard-01").count(), 0);
  await archive.locator('[data-memory-sector="homeworld"]').tap();
  assert.match(await archive.locator("[data-memory-count]").innerText(), /Aucune trace/);
  await archive.locator("[data-memory-reset]").tap();
  await archive.getByRole("searchbox").fill("teir");
  assert.equal(await archive.locator("[data-memory-entry]").count(), 1);
  await entry("regard-01").tap();
  await dialog.getByText("Revoir les fragments disponibles").tap();
  await dialog.locator("img").evaluate(img => img.decode());
  await close();
  await page.waitForFunction(() => document.activeElement?.getAttribute("data-memory-entry") === "regard-01");
  await noOverflow();

  const legacy = { version: 1, records: Object.fromEntries(originals.map(q => [q.id, "first-ending"])) };
  await open(legacy);
  for (const q of originals) {
    assert.ok((await entry(q.id).innerText()).includes(q.title));
    await entry(q.id).tap();
    assert.ok((await dialog.innerText()).includes(q.endings[0].result));
    await close();
  }

  for (const [index, width] of [390, 1280].entries()) {
    await page.setViewportSize({ width, height: 850 });
    const full = prepare(quests, index ? "second-ending" : "first-ending");
    await open(full);
    assert.match(await archive.innerText(), /La veillée des quarante/);
    await noOverflow();
    for (const area of new Set(quests.map(q => q.sector))) {
      const toggle = archive.locator('[data-memory-sector="' + area + '"]');
      await toggle.tap();
      const rows = quests.filter(q => q.sector === area);
      assert.equal(await archive.locator("[data-memory-entry]").count(), rows.length);
      for (const q of rows) {
        await entry(q.id).tap();
        await dialog.waitFor();
        const text = await dialog.innerText();
        for (const key of ["result", "reward"]) assert.ok(text.includes(q.endings[index][key]), q.id + " " + key);
        assert.equal(await dialog.getByRole("button").count(), 2, "Only replay and close may be offered");
        await close();
      }
    }
    assert.equal(await page.evaluate(() => localStorage.getItem("test-ledger")), JSON.stringify(full));
    console.log("READ_ONLY_ARCHIVE", width, quests.length, "endings");
  }
  assert.deepEqual(errors, []);
  console.log("ARCHIVE_OK", JSON.stringify({ current: quests.length * 2, legacy: originals.length, sectors: 8 }));
} finally {
  await browser.close();
}

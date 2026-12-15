/** Mobile and desktop playback in the production reader, with prepared ledgers.
 * CHROMIUM_EXECUTABLE and LAST_LOOK_QA_OUTPUT are optional.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import quests from "../app/game/data/lastLooks.json" with { type: "json" };
import originals from "../app/game/data/lastLooksOriginal.json" with { type: "json" };
import { LOOK_PHASES, advanceLook } from "../app/game/systems/lastLooks.ts";
import { lastLookDetail, lastLookPlate } from "../app/game/systems/lastLooksPlates.ts";

const output = process.env.LAST_LOOK_QA_OUTPUT;
if (output) await mkdir(output, { recursive: true });
const built = await build({
  bundle: true, external: ["/game/*"], write: false, jsx: "automatic", outdir: "out", platform: "browser",
  define: { "process.env.NODE_ENV": '"production"' },
  stdin: { loader: "tsx", resolveDir: resolve("app/game"), contents: `
    import { createRoot } from "react-dom/client";
    import { LastLooksContext } from "./LastLooksContext";
    import { LastLooksArchive, LastLooksPanel } from "./LastLooksPanel";
    const ledger = JSON.parse(localStorage.getItem("ledger"));
    const field = new URLSearchParams(location.search).has("field");
    createRoot(document.querySelector("main")).render(
      <LastLooksContext.Provider value={{ ledger, playSound: () => {}, commit() { throw Error("Unexpected write"); } }}>
        {field ? <LastLooksPanel sector="earth" site="T-CT-02B:1" /> : <LastLooksArchive />}
      </LastLooksContext.Provider>);
  ` },
});
const bundle = ext => Buffer.from(built.outputFiles.find(f => f.path.endsWith(ext)).contents);
const artwork = new Map();
for (const quest of quests) {
  for (let frame = 0; frame < 3; frame++) {
    const { src } = lastLookPlate(quest, frame);
    if (!src || artwork.has(src)) continue;
    try {
      artwork.set(src, await readFile("public" + src));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      artwork.set(src, execFileSync("git", ["show", "HEAD:public" + src], { maxBuffer: 8 * 1024 * 1024 }));
    }
  }
}

let ledger;
for (const q of quests) {
  for (const to of LOOK_PHASES.slice(0, 9)) {
    ledger = advanceLook(ledger, { id: q.id, from: ledger?.records[q.id], to });
    assert.ok(ledger);
  }
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  page.setDefaultTimeout(10_000);
  const errors = [], seen = new Set();
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", async route => {
    const { pathname } = new URL(route.request().url());
    const serve = (body, contentType) => route.fulfill({ status: 200, body, contentType });
    if (pathname === "/") return serve('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><link rel="stylesheet" href="/main.css"><main></main><script src="/main.js"></script>', "text/html");
    if (pathname === "/main.js") return serve(bundle(".js"), "application/javascript");
    if (pathname === "/main.css") return serve(bundle(".css"), "text/css");
    if (artwork.has(pathname)) {
      seen.add(pathname);
      return serve(artwork.get(pathname), pathname.endsWith(".webp") ? "image/webp" : "image/png");
    }
    errors.push("Unexpected request " + pathname);
    return route.abort();
  });
  const url = "http://regards.test/";
  await page.goto(url);
  const dialog = page.getByRole("dialog");
  const open = async (value, field = false) => {
    await page.evaluate(v => localStorage.setItem("ledger", JSON.stringify(v)), value);
    await page.goto(field ? url + "?field" : url);
    await page.locator("main summary").tap();
  };
  const entry = id => page.locator('[data-memory-entry="' + id + '"]');
  const read = () => dialog.getByText("Revoir les fragments disponibles", { exact: true }).tap();
  const close = async () => {
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  };
  const checkFit = async id => assert.ok(await dialog.evaluate(el => {
    const box = el.getBoundingClientRect();
    return box.left >= -1 && box.right <= innerWidth + 1 &&
      [el, ...el.querySelectorAll("figure, figure > *, figcaption")].every(node => node.scrollWidth <= node.clientWidth + 1);
  }), "Horizontal overflow " + id);

  // The field only knows the first fragment. No future witnesses or other pages.
  const partial = { version: 1, records: { "regard-07": "first-frame" } };
  await open(partial, true);
  await page.getByRole("button", { name: /Le batelier sans ombre/ }).tap();
  await read();
  assert.equal(await dialog.locator("[data-memory-cast]").count(), 0);
  assert.equal(await dialog.getByRole("button", { name: /^Fragment \d$/ }).count(), 1);
  await dialog.getByText("Isoler un détail").tap();
  assert.equal(await dialog.locator("mark").textContent(), "Neuf gouttes");
  assert.equal(await page.evaluate(() => localStorage.getItem("ledger")), JSON.stringify(partial));
  await close();

  await open({ version: 1, records: Object.fromEntries(originals.map(q => [q.id, "first-ending"])) });
  for (const q of originals) {
    await entry(q.id).tap();
    assert.equal(await dialog.locator("[data-memory-cast]").count(), 0);
    await read();
    assert.ok((await dialog.locator("figcaption").textContent()).includes(q.memory[0]));
    assert.equal(await dialog.locator("[data-memory-plate], img, mark").count(), 0);
    assert.equal(await dialog.getByText("Isoler un détail").count(), 0);
    await close();
  }

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await open(ledger);
    let fragments = 0, details = 0;
    for (const q of quests) {
      await entry(q.id).tap();
      await dialog.waitFor();
      assert.deepEqual(await dialog.locator("[data-memory-cast] li").allTextContents(), q.cast);
      await read();
      for (let frame = 0; frame < 3; frame++) {
        if (frame) await dialog.getByRole("button", { name: "Fragment " + (frame + 1), exact: true }).tap();
        const plate = lastLookPlate(q, frame);
        const figure = dialog.locator("figure");
        assert.ok((await figure.innerText()).includes(q.owner));
        assert.equal(await figure.locator("[data-memory-text]").textContent(), q.memory[frame]);
        assert.equal(await figure.locator("mark").count(), 0);
        if (plate.src) {
          const image = figure.locator("img");
          assert.equal(await image.getAttribute("src"), plate.src);
          assert.ok(await image.evaluate(async el => {
            await el.decode();
            return el.naturalWidth > 0 && el.getBoundingClientRect().width > 0;
          }));
        }
        if (plate.kind !== "recording") {
          const context = figure.locator("[data-memory-plate]");
          assert.equal(await context.getAttribute("data-memory-plate"), plate.kind);
          assert.ok((await context.textContent()).includes(plate.legend));
          await figure.getByText("Isoler un détail", { exact: true }).tap();
          assert.equal(await figure.locator("mark").textContent(), lastLookDetail(q, frame).cue);
          assert.equal(await figure.locator("[data-memory-text]").textContent(), q.memory[frame]);
          details++;
        }
        await checkFit(q.id + "/" + frame + "@" + width);
        if (output && frame === 0 && ["regard-02", "regard-08", "regard-24", "regard-27", "regard-35"].includes(q.id)) {
          await page.screenshot({ path: resolve(output, q.id + "-" + width + ".png") });
        }
        fragments++;
      }
      await close();
    }
    assert.equal(await page.evaluate(() => localStorage.getItem("ledger")), JSON.stringify(ledger));
    assert.deepEqual([fragments, details], [120, 102]);
    console.log("READ_ONLY_FRAGMENTS", { width, fragments, details, decodedFiles: seen.size });
  }
  assert.equal(seen.size, artwork.size);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "docs/qa/culture-20261205-suite/openworld-return");
const temporary = await mkdtemp(resolve(tmpdir(), "culture-openworld-return-20261205-"));
await mkdir(output, { recursive: true });
const hash = data => createHash("sha256").update(data).digest("hex");
const bundle = await build({external:['/game/*'], entryPoints: [resolve(root, "tests/browser/culture-openworld-return-20261205.fixture.tsx")],
  bundle: true, format: "esm", platform: "browser", target: "es2022", jsx: "automatic",
  outfile: resolve(temporary, "fixture.js"), metafile: true, logLevel: "silent" });
const sourceHashes = {};
for (const path of Object.keys(bundle.metafile.inputs).filter(path => !path.includes("node_modules/"))) {
  sourceHashes[path] = hash(await readFile(resolve(root, path)));
}
await writeFile(resolve(temporary, "index.html"), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><title>Recette du retour durable</title><style>body{margin:0;padding:16px;background:#080d0e;color:#eadfc8;font:16px/1.5 system-ui}*{box-sizing:border-box}#root{max-width:980px;margin:auto}button{background:#243329;color:#f5e8cb;border:1px solid #aa8f53;padding:10px;font:inherit}button:disabled{opacity:.5}pre{white-space:pre-wrap;overflow-wrap:anywhere}[role=alert]{border:1px solid #bca558;padding:12px;margin:12px 0}</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`);
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const name = path === "/" ? "index.html" : path.slice(1);
  if (!["index.html", "fixture.js"].includes(name)) { response.writeHead(404); response.end(); return; }
  try {
    response.setHeader("content-type", name.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8");
    response.end(await readFile(resolve(temporary, name)));
  } catch { response.writeHead(500); response.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`, checks = [], screenshots = {};
const ticks = exit => exit.segments.reduce((sum, segment) => sum + segment[3], 0);
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
  for (const scenario of ["gate-denied", "return-quota", "return-readback", "gate-quota", "gate-readback", "empty-return"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fr-FR" });
    const page = await context.newPage(), errors = [], httpErrors = [];
    let pendingHud = null;
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) httpErrors.push({ url: response.url(), status: response.status() }); });
    page.setDefaultTimeout(15000);
    const read = () => page.evaluate(() => window.__cultureOpenworldReturnRead());
    const screenshot = async suffix => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      const name = `390-${scenario}-${suffix}.png`;
      await page.screenshot({ path: resolve(output, name), fullPage: true });
      screenshots[name] = hash(await readFile(resolve(output, name)));
    };
    await page.clock.install({ time: new Date("2026-12-05T12:00:00.000Z") });
    await page.goto(`${base}/?scenario=${scenario}`);
    await page.locator("[data-homeworld-open-world-v225]").waitFor();
    await page.clock.pauseAt(new Date("2026-12-05T12:01:00.000Z"));
    const before = await read();
    await page.getByRole("button", { name: "Démarrer la scène", exact: true }).click();
    if (scenario === "gate-denied") {
      await page.keyboard.down("e"); await page.clock.runFor(250);
      assert.equal((await read()).calls.length, 1, "holding E requests this gate only once");
      await page.keyboard.up("e"); await page.clock.runFor(50);
      await page.keyboard.down("e"); await page.clock.runFor(50); await page.keyboard.up("e");
      const denied = await read();
      assert.equal(denied.calls.length, 2);
      assert.equal(denied.prepareCalls, 0); assert.equal(denied.primaryWrites, 0);
      assert.equal(denied.bytes, before.bytes);
      assert.equal(denied.closed, false);
      assert.equal(await page.getByRole("button", { name: "Réessayer la sauvegarde", exact: true }).count(), 0);
      await screenshot("refus");
      await page.keyboard.down("ArrowUp"); await page.clock.runFor(1000); await page.keyboard.up("ArrowUp");
      await page.clock.runFor(50);
      await page.getByRole("button", { name: "Rentrer à la capitale", exact: true }).click();
      await page.locator("[data-durable-return]").waitFor();
      const returned = await read();
      assert.equal(returned.calls.length, 3);
      assert.equal(returned.calls[2].regionId, null);
      assert.ok(ticks(returned.calls[2].exit) > ticks(denied.calls[1].exit));
      assert.ok(returned.calls[2].exit.distance > 0);
      assert.ok(returned.persisted.vehicle.distance > 0);
      assert.equal(returned.persisted.hound.bond, 81);
    } else if (scenario === "empty-return") {
      await page.getByRole("button", { name: "Rentrer à la capitale", exact: true }).click();
      await page.locator("[data-durable-return]").waitFor();
      const returned = await read();
      assert.equal(returned.calls.length, 1);
      assert.deepEqual(returned.calls[0].exit.segments, []);
      assert.equal(returned.primaryWrites, 0);
      assert.equal(returned.bytes, before.bytes);
      assert.deepEqual(returned.persisted.settledRuns, []);
      assert.equal(returned.persisted.hound.bond, 80);
    } else {
      if (scenario.startsWith("gate-")) {
        await page.keyboard.down("e"); await page.clock.runFor(50); await page.keyboard.up("e");
      } else {
        await page.keyboard.press("2"); await page.keyboard.press("4");
        await page.clock.runFor(5000);
        await page.locator("ul").getByText(/Brèche abat une bête de la harde/).waitFor();
        await page.keyboard.down("ArrowUp"); await page.clock.runFor(1000); await page.keyboard.up("ArrowUp");
        await page.clock.runFor(50);
        // No subsequent simulation step: this exact final-tick order must survive a failed commit.
        await page.keyboard.press("1");
        await page.getByRole("button", { name: "Rentrer à la capitale", exact: true }).click();
      }
      await page.getByRole("button", { name: "Réessayer la sauvegarde", exact: true }).waitFor();
      const refused = await read();
      assert.equal(refused.closed, false);
      assert.equal(refused.calls.length, 1);
      assert.equal(refused.lastStatus, "write-refused");
      assert.equal(await page.getByRole("button", { name: "Rentrer à la capitale", exact: true }).isDisabled(), true);
      pendingHud = await page.locator("[data-homeworld-open-world-v225] > header").innerText();
      assert.match(pendingHud, scenario.startsWith("gate-") ? /\bprises\s+0\b/ : /\bprises\s+1\b/);
      if (!scenario.startsWith("gate-")) {
        const finalOrder = refused.calls[0].exit.setup.houndOrders.at(-1);
        assert.equal(finalOrder.order, "recall");
        assert.equal(finalOrder.tick, ticks(refused.calls[0].exit));
      }
      if (scenario.endsWith("quota")) assert.equal(refused.bytes, before.bytes);
      else assert.notEqual(refused.bytes, before.bytes, "readback can fail after the bytes were written");
      await screenshot("attente");
      await page.keyboard.down("ArrowUp"); await page.keyboard.press("2"); await page.clock.runFor(1000); await page.keyboard.up("ArrowUp");
      assert.equal((await read()).calls.length, 1, "the frozen scene does not call the writer automatically");
      await page.getByRole("button", { name: "Réessayer la sauvegarde", exact: true }).click();
      await page.locator("[data-durable-return]").waitFor();
      const returned = await read();
      assert.equal(returned.calls.length, 2);
      assert.equal(returned.calls[1].sameAsPrevious, true);
      assert.equal(returned.calls[1].serialized, returned.calls[0].serialized);
      assert.equal(returned.calls[1].regionId, returned.calls[0].regionId);
      assert.equal(returned.calls[1].regionId, scenario.startsWith("gate-") ? "glass-desert" : null);
      assert.equal(returned.primaryWrites, 1);
      assert.equal(returned.writeAttempts, scenario.endsWith("readback") ? 1 : 2);
      assert.equal(returned.lastStatus, scenario.endsWith("readback") ? "already-settled" : "accepted");
      if (scenario.endsWith("readback")) assert.equal(returned.bytes, refused.bytes);
      assert.equal(returned.persisted.hound.bond, scenario.startsWith("gate-") ? 81 : 82);
      if (!scenario.startsWith("gate-")) {
        assert.ok(returned.persisted.vehicle.distance > 0);
        assert.ok(returned.persisted.vehicle.energy < before.persisted.vehicle.energy);
      }
    }
    const after = await read();
    if (scenario !== "empty-return") {
      assert.equal(after.persisted.revision, 1);
      assert.deepEqual(after.persisted.settledRuns, [before.departure.runId]);
      assert.equal(after.primaryWrites, 1);
    }
    await screenshot("confirme");
    await page.reload(); await page.locator("[data-durable-return]").waitFor();
    const reloaded = await read();
    assert.deepEqual(reloaded.persisted, after.persisted);
    assert.equal(reloaded.bytes, after.bytes);
    assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []);
    checks.push({ scenario, width: 390, preparedGate: scenario.startsWith("gate-"),
      calls: after.calls, primaryWrites: after.primaryWrites, writeAttempts: after.writeAttempts, prepareCalls: after.prepareCalls,
      lastStatus: after.lastStatus, pendingHud, persisted: after.persisted, reloadedIdentically: true, horizontalOverflow: false, errors, httpErrors });
    await context.close();
  }
  const report = { checkedAt: new Date().toISOString(), status: "passed", browser: browser.version(),
    scope: "Vrai composant React, clavier, helper de règlement et writer localStorage ; horloge contrôlée et première défaillance injectée ; portes préparées, autres départs natifs des Forges.",
    sourceHashes, screenshots, checks };
  await writeFile(resolve(output, "results.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, scenarios: checks.map(check => check.scenario), output }, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  await rm(temporary, { recursive: true, force: true });
}

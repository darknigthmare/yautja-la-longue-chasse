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
const output = resolve(root, "docs/qa/culture-20261205-suite/openworld");
const temporary = await mkdtemp(resolve(tmpdir(), "culture-openworld-20261205-"));
await mkdir(output, { recursive: true });
const hash = data => createHash("sha256").update(data).digest("hex");
const bundle = await build({external:['/game/*'], entryPoints: [resolve(root, "tests/browser/culture-openworld-20261205.fixture.tsx")],
  bundle: true, format: "esm", platform: "browser", target: "es2022", jsx: "automatic",
  outfile: resolve(temporary, "fixture.js"), metafile: true, logLevel: "silent" });
const sourceHashes = {};
for (const path of Object.keys(bundle.metafile.inputs).filter(path => !path.includes("node_modules/"))) {
  sourceHashes[path] = hash(await readFile(resolve(root, path)));
}
await writeFile(resolve(temporary, "index.html"), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Recette de la traversée</title><style>body{margin:0;padding:16px;background:#080d0e;color:#eadfc8;font:16px/1.5 system-ui}*{box-sizing:border-box}#root{max-width:980px;margin:auto}button{background:#243329;color:#f5e8cb;border:1px solid #aa8f53;padding:10px;font:inherit}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`);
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
const base = `http://127.0.0.1:${server.address().port}`;
const checks = [], screenshots = {};
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
  for (const [width, scenario] of [[1100, "capture"], [390, "capture"], [390, "collapse"], [390, "hazard"], [390, "hound"]]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, locale: "fr-FR" });
    const page = await context.newPage(), errors = [], httpErrors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) httpErrors.push({ url: response.url(), status: response.status() }); });
    page.setDefaultTimeout(15000);
    await page.clock.install({ time: new Date("2026-12-05T12:00:00.000Z") });
    await page.goto(`${base}/?scenario=${scenario}`);
    await page.locator("[data-homeworld-open-world-v225]").waitFor();
    // Pause before the first simulation frame so keyboard input reaches the exact fatal/capture step.
    await page.clock.pauseAt(new Date("2026-12-05T12:01:00.000Z"));
    await page.getByRole("button", { name: "Démarrer la scène", exact: true }).click();
    if (scenario === "hound") {
      await page.keyboard.press("2");
      await page.getByText("Brèche : piste et marque la harde.", { exact: true }).waitFor();
      await page.keyboard.press("4");
      await page.clock.runFor(5000);
      await page.locator("ul").getByText(/Brèche abat une bête de la harde/).waitFor();
      await page.keyboard.press("1");
      await page.getByRole("button", { name: "Rentrer à la capitale", exact: true }).click();
    } else {
      await page.keyboard.down("e");
      await page.clock.runFor(50);
      await page.keyboard.up("e");
      if (scenario === "capture") {
        await page.getByText("Capture vivante au filet : Traqueur des piliers.", { exact: true }).waitFor();
        assert.doesNotMatch(await page.locator("ul").innerText(), /abattu/);
        await page.getByRole("button", { name: "Rentrer à la capitale", exact: true }).click();
      } else {
        await page.locator("[data-return]").waitFor();
        assert.match(await page.locator("ul").innerText(), /Tu t’effondres/);
        assert.doesNotMatch(await page.locator("ul").innerText(), /abattu| : repos/);
      }
    }
    await page.locator("[data-return]").waitFor();
    const result = await page.evaluate(() => window.__cultureOpenworldRead());
    assert.equal(result.exit.kills, 0);
    assert.equal(result.exit.setup.rulesVersion, 2);
    const hud = await page.locator("[data-homeworld-open-world-v225] > header").innerText();
    assert.match(hud, scenario === "hound" ? /\bprises\s+1\b/ : /\bprises\s+0\b/);
    if (scenario === "hound") {
      assert.equal(result.exit.houndKills, 1);
      assert.deepEqual(result.replay, { houndKills: 1, order: "recall", bond: 2, journalValid: true, reloaded: true, duplicateRefused: true });
      assert.deepEqual(result.exit.setup.houndOrders.map(command => command.order), ["track", "attack", "recall"]);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(errors, []); assert.deepEqual(httpErrors, []);
    const screenshot = `${width}-${scenario}.png`;
    await page.screenshot({ path: resolve(output, screenshot), fullPage: true });
    screenshots[screenshot] = hash(await readFile(resolve(output, screenshot)));
    checks.push({ width, scenario, preparedEncounter: scenario !== "hound", result, hud, feed: await page.locator("ul").innerText(),
      errors, httpErrors, horizontalOverflow: false, screenshot });
    await context.close();
  }
  const report = { checkedAt: new Date().toISOString(), status: "passed", browser: browser.version(),
    scope: "Vrai composant React et clavier, horloge navigateur contrôlée ; rencontres préparées hors scénario chien ; aucune campagne complète jouée.",
    sourceHashes, screenshots, checks };
  await writeFile(resolve(output, "results.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, scenarios: checks.map(({ width, scenario }) => ({ width, scenario })), output }, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  await rm(temporary, { recursive: true, force: true });
}

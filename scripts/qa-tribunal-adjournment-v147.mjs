import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(process.env.TRIBUNAL_QA_OUTPUT ?? resolve(root, "docs/qa/tribunal-adjournment-20261210"));
const temporary = await mkdtemp(resolve(tmpdir(), "tribunal-adjournment-"));
const hash = data => createHash("sha256").update(data).digest("hex");
await mkdir(output, { recursive: true });
const built = await build({
  external: ["/game/*"],
  entryPoints: [resolve(root, "tests/browser/culture-tribunal-20261205.fixture.tsx")],
  bundle: true, format: "esm", platform: "browser", target: "es2022", jsx: "automatic",
  outdir: temporary, entryNames: "fixture", metafile: true, logLevel: "silent",
  loader: { ".module.css": "local-css" },
});
const sourceHashes = {};
for (const path of Object.keys(built.metafile.inputs).filter(path => !path.includes("node_modules/")))
  sourceHashes[path] = hash(await readFile(resolve(root, path)));
await writeFile(resolve(temporary, "index.html"), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"><title>Ajournement du tribunal</title><style>body{margin:0;padding:16px;background:#060c0a;font-family:Arial,sans-serif;box-sizing:border-box}*{box-sizing:border-box}</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>');
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");
    const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (!new Set(["index.html", "fixture.js", "fixture.css"]).has(name)) { response.writeHead(404); response.end(); return; }
    response.setHeader("content-type", ({ ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" })[extname(name)]);
    response.end(await readFile(resolve(temporary, name)));
  } catch { response.writeHead(500); response.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
const scenarios = [], relayChecks = [];
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
  for (const viewport of [{ width: 1200, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, reducedMotion: "reduce", locale: "fr-FR" });
    const page = await context.newPage(), errors = [], httpErrors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) httpErrors.push(response.url() + " " + response.status()); });
    page.setDefaultTimeout(15000);
    await page.goto(base + "/?scenario=unsupported");
    await page.getByRole("button", { name: "Comparaître", exact: true }).click();
    const read = () => page.evaluate(() => window.__cultureTribunalRead());
    const failStorage = () => page.evaluate(() => {
      window.__tribunalOriginalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function () { throw new Error("QA storage refused"); };
    });
    const allowStorage = () => page.evaluate(() => { Storage.prototype.setItem = window.__tribunalOriginalSetItem; });
    const before = await read();

    for (const step of ["accusation", "defense", "witnesses", "deliberation"]) {
      if (step === "defense") await page.getByRole("button", { name: "Présenter", exact: true }).click();
      const checkpoint = await read();
      assert.equal(checkpoint.tribunalV147.trial.step, step);
      const adjourn = page.getByRole("button", { name: "Ajourner l'audience", exact: true });
      if (step === "accusation") {
        await failStorage();
        await adjourn.click();
        await page.getByText("Enregistrement non confirmé : le procès reste à l'étape précédente.", { exact: true }).waitFor();
        assert.deepEqual((await read()).tribunalV147, checkpoint.tribunalV147);
        assert.equal(await adjourn.count(), 1);
        await allowStorage();
      }
      await adjourn.click();
      await page.getByRole("heading", { name: /Audience ajournée/ }).waitFor();
      const paused = await read();
      assert.ok(paused.tribunalV147.trial.adjournedAt);
      assert.deepEqual(paused.tribunalV147.trial, {
        ...checkpoint.tribunalV147.trial, adjournedAt: paused.tribunalV147.trial.adjournedAt,
        adjournmentRevision: (checkpoint.tribunalV147.trial.adjournmentRevision ?? 0) + 1,
      });
      assert.deepEqual(paused.tribunalV147.verdicts, before.tribunalV147.verdicts);
      assert.equal(paused.profile.honor, before.profile.honor);
      assert.equal(paused.tribunalV147.freeze, null);
      assert.equal(await page.getByRole("button", { name: "Entendre le verdict", exact: true }).count(), 0);
      await page.reload();
      await page.getByRole("heading", { name: /Audience ajournée/ }).waitFor();
      assert.deepEqual((await read()).tribunalV147, paused.tribunalV147);
      await page.screenshot({ path: resolve(output, viewport.width + "-" + step + "-ajournee.png"), fullPage: true });
      const resume = page.getByRole("button", { name: "Reprendre l'audience", exact: true });
      if (step === "accusation") {
        await failStorage();
        await resume.click();
        await page.getByText("Enregistrement non confirmé : le procès reste à l'étape précédente.", { exact: true }).waitFor();
        assert.deepEqual((await read()).tribunalV147, paused.tribunalV147);
        assert.equal(await resume.count(), 1);
        await allowStorage();
      }
      await resume.focus();
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Ajourner l'audience", exact: true }).waitFor();
      const resumed = await read();
      assert.deepEqual(resumed.tribunalV147, { ...checkpoint.tribunalV147, trial: {
        ...checkpoint.tribunalV147.trial, adjournmentRevision: (checkpoint.tribunalV147.trial.adjournmentRevision ?? 0) + 2,
      } });
      const overflow = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth > innerWidth,
        panel: document.querySelector("main").scrollWidth > document.querySelector("main").clientWidth,
      }));
      assert.deepEqual(overflow, { document: false, panel: false });
      scenarios.push({ step, viewport, passed: true, reload: true, keyboardResume: true,
        storageRefusal: step === "accusation", overflow });
      if (step === "accusation") await page.getByRole("button", { name: "Entendre l'accusation", exact: true }).click();
      if (step === "defense") await page.getByRole("button", { name: "Clore la présentation des preuves", exact: true }).click();
      if (step === "witnesses") await page.getByRole("button", { name: "Clore l'audition des témoins", exact: true }).click();
    }
    await page.getByRole("button", { name: "Entendre le verdict", exact: true }).click();
    const judged = await read();
    assert.equal(judged.tribunalV147.verdicts.length, 1);
    assert.equal(judged.tribunalV147.verdicts[0].outcome, "acquitted");
    assert.equal(judged.profile.honor, before.profile.honor);
    assert.equal(await page.getByRole("button", { name: "Ajourner l'audience", exact: true }).count(), 0);
    await page.reload();
    await page.locator("[data-tribunal-v147]").waitFor();
    assert.deepEqual((await read()).tribunalV147, judged.tribunalV147);
    // The historical adjournment fixture and its eight captures remain separate.
    await page.evaluate(() => localStorage.clear());
    await page.goto(base + "/?scenario=relay");
    const dossier = page.locator("[data-tribunal-relay]");
    const button = name => dossier.getByRole("button", { name, exact: true });
    const unfold = () => dossier.locator("summary").click();
    await unfold();
    await failStorage();
    await button("Transmettre").click();
    await page.getByText("Écriture refusée. Le relais et les accusés restent inchangés.", { exact: true }).waitFor();
    assert.equal((await read()).tribunalV147.relay, undefined);
    await allowStorage();
    await button("Transmettre").click();
    await button("Comparaître sur accusé").waitFor();
    const [receipt] = (await read()).tribunalV147.relay.events;
    assert.equal(receipt.judge, "clan-elder");
    await button("Détruire le relais").click();
    await button("Annuler").click();
    assert.equal((await read()).tribunalV147.relay.events.length, 1);
    await button("Détruire le relais").click();
    await button("Confirmer la destruction").click();
    await dossier.locator("summary").filter({ hasText: "détruit" }).waitFor();
    await page.reload();
    await unfold();
    await button("L'Adjudicator").click();
    await dossier.getByText("Aucune pièce reçue par cette autorité.", { exact: true }).waitFor();
    assert.equal(await button("Transmettre").count(), 0);
    assert.equal(await button("Comparaître sur accusé").count(), 0);
    await button("Un Elder du clan").click();
    await dossier.getByText("Accusé n° 1", { exact: true }).waitFor();
    const archive = (await read()).tribunalV147.relay.events;
    assert.deepEqual(archive[0], receipt);
    assert.equal(archive[1].type, "destroyed");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    await button("Comparaître sur accusé").press("Enter");
    await page.getByRole("button", { name: "Entendre l'accusation", exact: true }).waitFor();
    assert.equal((await read()).tribunalV147.trial.summonsReceipt, 1);
    relayChecks.push({ viewport, receipt: receipt.judge, rejectedWrite: true, destroyed: true, resumed: true });
    assert.deepEqual(errors, []);
    assert.deepEqual(httpErrors, []);
    await context.close();
  }
  const screenshots = [];
  for (const name of (await readdir(output)).filter(name => name.endsWith(".png")).sort())
    screenshots.push({ file: name, sha256: hash(await readFile(resolve(output, name))) });
  await writeFile(resolve(output, "verification.json"), JSON.stringify({
    scope: "Isolated production HonorTribunalPanel, prepared campaign, actual reducers and localStorage persistence. Not a complete GameClient or physical hearing traversal.",
    executedAt: new Date().toISOString(), browser: browser.version(), scenarios, relayChecks, screenshots, sourceHashes,
  }, null, 2) + "\n");
  console.log(JSON.stringify({ passed: scenarios.length, captures: screenshots.length, output }, null, 2));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  await rm(temporary, { recursive: true, force: true });
}

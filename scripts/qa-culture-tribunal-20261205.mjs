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
const output = resolve(root, "docs/qa/culture-20261205-suite/tribunal");
const temporary = await mkdtemp(resolve(tmpdir(), "culture-tribunal-20261205-"));
const hash = data => createHash("sha256").update(data).digest("hex");
await mkdir(output, { recursive: true });
const bundled = await build({external:['/game/*'],
  entryPoints: [resolve(root, "tests/browser/culture-tribunal-20261205.fixture.tsx")],
  bundle: true, format: "esm", platform: "browser", target: "es2022", jsx: "automatic",
  outdir: temporary, entryNames: "fixture", metafile: true, logLevel: "silent",
  loader: { ".module.css": "local-css" },
});
const sourceHashes = {};
for (const path of Object.keys(bundled.metafile.inputs).filter(path => !path.includes("node_modules/"))) {
  sourceHashes[path] = hash(await readFile(resolve(root, path)));
}
await writeFile(resolve(temporary, "index.html"), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"><title>Recette du tribunal</title><style>body{margin:0;padding:16px;background:#060c0a;font-family:Arial,sans-serif;box-sizing:border-box}*{box-sizing:border-box}</style></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`);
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
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
const scenarios = [];
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
  for (const viewport of [{ width: 1200, height: 900 }, { width: 390, height: 844 }]) {
    for (const scenario of ["unsupported", "pending", "ready"]) {
      const context = await browser.newContext({ viewport, reducedMotion: "reduce", locale: "fr-FR" });
      const page = await context.newPage();
      const errors = [], httpErrors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => { if (response.status() >= 400) httpErrors.push({ url: response.url(), status: response.status() }); });
      page.setDefaultTimeout(15000);
      await page.goto(`${base}/?scenario=${scenario}`);
      await page.locator("[data-tribunal-v147]").waitFor();
      const before = await page.evaluate(() => window.__cultureTribunalRead());
      const path = name => resolve(output, `${viewport.width}-${scenario}-${name}.png`);
      if (scenario === "unsupported") {
        for (const name of ["Comparaître", "Entendre l'accusation", "Clore la présentation des preuves", "Clore l'audition des témoins"]) {
          await page.getByRole("button", { name, exact: true }).click();
        }
        await page.screenshot({ path: path("avant-verdict"), fullPage: true });
        await page.getByRole("button", { name: "Entendre le verdict", exact: true }).click();
        await page.getByText("Aucune pièce ni aucun témoignage entendu ne soutient l'accusation. L'acte n'est pas établi : aucune peine.", { exact: true }).waitFor();
        const after = await page.evaluate(() => window.__cultureTribunalRead());
        assert.equal(after.tribunalV147.verdicts[0].outcome, "acquitted");
        assert.equal(after.profile.honor, before.profile.honor);
        assert.equal(after.tribunalV147.freeze, null);
        await page.screenshot({ path: path("acquittement"), fullPage: true });
        await page.reload();
        await page.locator("[data-tribunal-v147]").waitFor();
        assert.equal((await page.evaluate(() => window.__cultureTribunalRead())).tribunalV147.verdicts[0].outcome, "acquitted");
      } else if (scenario === "pending") {
        assert.equal(await page.getByRole("button", { name: "Présenter l'épreuve accomplie", exact: true }).isDisabled(), true);
        assert.equal(before.tribunalV147.reparation.hunt, null);
        await page.screenshot({ path: path("attente"), fullPage: true });
        await page.reload();
        await page.locator("[data-tribunal-v147]").waitFor();
        assert.equal(await page.getByRole("button", { name: "Présenter l'épreuve accomplie", exact: true }).isDisabled(), true);
      } else {
        const ready = page.getByRole("button", { name: "Présenter l'épreuve accomplie", exact: true });
        assert.equal(await ready.isEnabled(), true);
        await page.getByText(/retour recevable — présente-le au tribunal/).waitFor();
        await page.getByText("Sang dans la canopée", { exact: true }).waitFor();
        await page.screenshot({ path: path("rapport"), fullPage: true });
        await ready.click();
        await page.getByText("Épreuve de réparation accomplie : le gel du rang est levé.", { exact: true }).waitFor();
        const after = await page.evaluate(() => window.__cultureTribunalRead());
        assert.equal(after.tribunalV147.reparation, null);
        assert.equal(after.tribunalV147.freeze, null);
        assert.equal(after.profile.honor, before.profile.honor);
        assert.deepEqual(after.tribunalV147.verdicts, before.tribunalV147.verdicts);
        await page.screenshot({ path: path("achevee"), fullPage: true });
        await page.reload();
        await page.locator("[data-tribunal-v147]").waitFor();
        const reloaded = await page.evaluate(() => window.__cultureTribunalRead());
        assert.equal(reloaded.tribunalV147.reparation, null);
        assert.equal(reloaded.profile.honor, after.profile.honor);
        assert.equal(await page.getByRole("button", { name: "Présenter l'épreuve accomplie", exact: true }).count(), 0);
      }
      const overflow = await page.evaluate(() => ({ document: document.documentElement.scrollWidth > innerWidth,
        panel: document.querySelector("main").scrollWidth > document.querySelector("main").clientWidth }));
      assert.deepEqual(overflow, { document: false, panel: false });
      assert.deepEqual(errors, []);
      assert.deepEqual(httpErrors, []);
      scenarios.push({ scenario, viewport, passed: true, overflow, errors, httpErrors });
      await context.close();
    }
  }
  const screenshots = [];
  for (const name of (await readdir(output)).filter(name => name.endsWith(".png")).sort()) {
    screenshots.push({ file: name, sha256: hash(await readFile(resolve(output, name))) });
  }
  const report = { scope: "Isolated production HonorTribunalPanel, prepared campaign states, actual reducers and localStorage persistence; not a full campaign playthrough.",
    executedAt: new Date().toISOString(), browser: browser.version(), scenarios, screenshots, sourceHashes };
  await writeFile(resolve(output, "verification.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ passed: scenarios.length, captures: screenshots.length, output }, null, 2));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  await rm(temporary, { recursive: true, force: true });
}

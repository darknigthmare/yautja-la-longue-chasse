/**
 * Browser contract QA of the ORIGINAL regional report component.
 * HuntCanvas is an explicit declared-result fixture; onComplete is a controlled
 * acknowledgement callback. Real GameClient + storage recovery are exercised
 * separately by tests/homeworld-region-return-game-client-v1.test.mjs.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.resolve(root, process.env.YAUTJA_REGION_RETURN_QA_OUTPUT ?? "outputs/qa-homeworld-region-return-v1");
const componentPath = path.join(root, "app/game/HomeworldRegionHuntV1.tsx");
const fixturePath = path.join(root, "tests/browser/homeworld-region-return-result-source-v1.fixture.tsx");
const report = {
  schema: 1,
  scope: "Original regional component, result mapper, debrief and retry handler in a real browser. Declared result source and controlled host acknowledgements. No played hunt, victory, native GameClient journey or storage integration claim.",
  recordedAt: new Date().toISOString(), checks: [], errors: [], passed: false,
  limitations: [
    "Only the HuntCanvas import of HomeworldRegionHuntV1 is replaced by the explicitly named result-source fixture.",
    "The onComplete callback is controlled; real GameClient and save-write recovery run separately in behavioral tests.",
    "This esbuild fixture does not establish a Next production build/hydration result.",
  ],
};
const check = (name, value, detail) => {
  report.checks.push({ name, passed: !!value, ...(detail === undefined ? {} : { detail }) });
  assert(value, name);
  console.log("PASS " + name);
};
await mkdir(output, { recursive: true });
let browser, server;
try {
  const built = await build({
    absWorkingDir: root, entryPoints: ["tests/browser/homeworld-region-return-v1.fixture.tsx"],
    bundle: true, write: true, outdir: output, entryNames: "region-return", platform: "browser", format: "esm",
    jsx: "automatic", target: "es2022", minify: true, metafile: true, logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [{ name: "declared-result-source-only", setup(buildApi) {
      buildApi.onResolve({ filter: /^\.\/HuntCanvas$/ }, args =>
        path.resolve(args.importer) === componentPath ? { path: fixturePath } : null);
    } }],
  });
  stop();
  check("The real regional component is bundled and only its canvas is a declared result fixture",
    !!built.metafile.inputs["app/game/HomeworldRegionHuntV1.tsx"] &&
    !!built.metafile.inputs["tests/browser/homeworld-region-return-result-source-v1.fixture.tsx"] &&
    !built.metafile.inputs["app/game/HuntCanvas.tsx"]);
  const files = Object.keys(built.metafile.inputs).filter(file => file.startsWith("app/") || file.startsWith("tests/browser/"));
  report.inputSha256 = Object.fromEntries(await Promise.all(files.map(async file => [file,
    createHash("sha256").update(await readFile(path.join(root, file))).digest("hex")])));
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/region-return.css"><style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#090c10;color:#e9e2d2;font-family:system-ui,sans-serif}aside{max-width:1120px;margin:0 auto 20px;padding:14px;border:1px solid #a48d65;color:#d9c8a9;font-size:14px}[data-qa-region-return-done]{max-width:1120px;margin:24px auto}[data-qa-declared-region-result]{margin:24px;padding:12px}</style></head><body><div id="root"></div><script type="module" src="/region-return.js"></script></body></html>';
  server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname === "/") { res.writeHead(200, { "Content-Type": "text/html" }).end(html); return; }
    const file = url.pathname === "/region-return.js" ? "region-return.js" : url.pathname === "/region-return.css" ? "region-return.css" : null;
    if (!file) { res.writeHead(404).end(); return; }
    try { res.writeHead(200, { "Content-Type": file.endsWith("js") ? "text/javascript" : "text/css" }).end(await readFile(path.join(output, file))); }
    catch { res.writeHead(500).end(); }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const runtimeModule = process.env.YAUTJA_QA_CHROMIUM_PACKAGE ? createRequire(import.meta.url)(process.env.YAUTJA_QA_CHROMIUM_PACKAGE) : null;
  const runtime = runtimeModule?.default ?? runtimeModule;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", headless: true,
    args: runtime?.args ?? ["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => report.errors.push(error.message));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const readLog = () => page.evaluate(() => window.__homeworldRegionReturnQa);
  const debrief = page.locator('[data-homeworld-region-hunt-v1="debrief"]');
  const continueButton = page.locator("[data-homeworld-region-hunt-continue]");
  const enterDebrief = async () => {
    await page.locator("[data-homeworld-region-hunt-start]").click();
    await page.locator("[data-qa-declared-region-result]").click();
    await debrief.waitFor();
  };
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await page.locator('[data-homeworld-region-hunt-v1="briefing"]').waitFor();
  check("The original briefing opens without reporting or accepting a result", (await readLog()).completions.length === 0);
  await enterDebrief();
  check("The original mapper renders a withdrawal debrief without claiming a trophy",
    await debrief.getAttribute("data-outcome") === "withdrawn" &&
    await debrief.locator('[data-trophy=""]').isVisible() && (await readLog()).completions.length === 0);
  const resultText = await debrief.locator("dl").innerText();
  await continueButton.click();
  await page.locator("[data-homeworld-region-hunt-save-refused]").waitFor();
  let log = await readLog();
  check("A false acknowledgement keeps the same debrief and offers an explicit retry",
    log.completions.length === 1 && log.accepted === 0 && await debrief.isVisible() &&
    await continueButton.innerText() === "Réessayer l’enregistrement" && await debrief.locator("dl").innerText() === resultText);
  await continueButton.click();
  log = await readLog();
  check("An interrupted acknowledgement also preserves the report without an unhandled browser exception",
    log.completions.length === 2 && log.acknowledgements[1] === "throw" && log.accepted === 0 &&
    await debrief.isVisible() && await debrief.locator("dl").innerText() === resultText && report.errors.length === 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  check("The browser fixture renders its declared-result and controlled-callback scope",
    await page.locator("[data-qa-scope]").isVisible());
  await page.screenshot({ path: path.join(output, "report-refused-retry.png"), fullPage: true });
  await continueButton.click();
  await page.locator('[data-qa-region-return-done="withdrawn"]').waitFor();
  log = await readLog();
  check("Only a true acknowledgement closes the host, with exactly the original result on every attempt",
    log.completions.length === 3 && log.accepted === 1 && log.exits === 0 &&
    log.completions.every(result => JSON.stringify(result) === JSON.stringify(log.completions[0])) && await debrief.count() === 0);
  report.retryLog = log;

  await page.goto(`${origin}/?sequence=accept&keepMounted=1`, { waitUntil: "domcontentloaded" });
  await enterDebrief();
  await continueButton.click();
  await continueButton.click();
  await continueButton.click();
  log = await readLog();
  check("An acknowledged component still mounted during host transition cannot report twice",
    log.completions.length === 1 && log.accepted === 1);

  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await page.locator("[data-homeworld-region-hunt-exit]").click();
  await page.locator('[data-qa-region-return-done="exit"]').waitFor();
  log = await readLog();
  check("Turning back from the original briefing reports no hunt result", log.exits === 1 && log.completions.length === 0);
  check("All report-contract scenarios finish without browser runtime errors", report.errors.length === 0, report.errors);
  report.browserVersion = browser.version();
  report.passed = true;
} catch (error) {
  report.failure = error.stack ?? String(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  stop();
  await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
}
if (!report.passed) console.error(report.failure);

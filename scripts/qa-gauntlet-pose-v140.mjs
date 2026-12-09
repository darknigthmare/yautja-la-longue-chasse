/** V140: production rig controls, native fitted factory cuts and the remaining
 * individual V139 shells. This tests registration, not cinematic fidelity. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { createPinnedNativePublicServerV94 } from "./qa-native-public-server-v94-20261203.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.GAUNTLET_POSE_OUTPUT ?? "outputs/gauntlet-pose-v140");
const catalog = JSON.parse(await readFile(resolve(root, "app/game/data/clanWarGauntletCatalogV132.json"), "utf8")).catalog;
const nativeAccessories = JSON.parse(await readFile(resolve(root, "app/game/hunterNativeAccessoryData.json"), "utf8"));
assert.equal(catalog.length, 54);
const buildResult = await build({ external: ["/game/*"], absWorkingDir: root,
  entryPoints: ["tests/browser/gauntlet-pose-v140.fixture.tsx"], bundle: true, platform: "browser", format: "iife", jsx: "automatic",
  write: false, metafile: true, outfile: "pose-v140.js", logLevel: "warning" });
const js = buildResult.outputFiles.find(file => file.path.endsWith(".js"))?.contents;
const css = buildResult.outputFiles.find(file => file.path.endsWith(".css"))?.contents;
assert.ok(js && css, "Browser fixture JS/CSS must compile");
const sourcePaths = [...new Set([...Object.keys(buildResult.metafile.inputs).filter(path => !path.includes("node_modules")),
  "scripts/qa-gauntlet-pose-v140.mjs", "scripts/qa-native-public-server-v94-20261203.mjs"])];
const sourceHashes = async () => Object.fromEntries(await Promise.all(sourcePaths.map(async path =>
  [path, createHash("sha256").update(await readFile(resolve(root, path))).digest("hex")])));
const sources = await sourceHashes();
const nativeServer = createPinnedNativePublicServerV94({ root });
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QA V140 — vrai rig Yautja</title><style>body{margin:0;background:#0b171d;color:#eaf9e8;font:14px sans-serif}*{box-sizing:border-box}button,select{min-height:40px}</style><link rel="stylesheet" href="/pose-v140.css"></head><body><div id="root"></div><script src="/pose-v140.js"></script></body></html>`;
const server = createServer(async (request, response) => {
  const path = new URL(request.url ?? "/", "http://localhost").pathname;
  const special = path === "/" ? ["text/html;charset=utf-8", html]
    : path === "/pose-v140.js" ? ["text/javascript;charset=utf-8", js]
    : path === "/pose-v140.css" ? ["text/css;charset=utf-8", css] : null;
  if (special) { response.writeHead(200, { "content-type": special[0] }); response.end(special[1]); return; }
  if (await nativeServer.serve(request, response)) return;
  response.writeHead(404); response.end("Missing fixture resource");
});

const RESULTS = [], ERRORS = [], observations = [], attachments = [];
const pass = (test, detail) => { RESULTS.push({ test, status: "PASS", detail }); console.log(`PASS ${test}`); };
const PAIRS = [["classic", "idle"], ["young", "run"], ["elder", "jump"], ["super", "fall"], ["feral", "climb"], ["huntress", "extract"]];
const keys = ["a", "b", "c", "d", "e", "f"], identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const multiply = (a, b) => ({ a: a.a * b.a + a.c * b.b, b: a.b * b.a + a.d * b.b,
  c: a.a * b.c + a.c * b.d, d: a.b * b.c + a.d * b.d,
  e: a.a * b.e + a.c * b.f + a.e, f: a.b * b.e + a.d * b.f + a.f });
const inverse = m => {
  const det = m.a * m.d - m.b * m.c; assert.ok(Number.isFinite(det) && Math.abs(det) > 1e-8);
  return { a: m.d / det, b: -m.b / det, c: -m.c / det, d: m.a / det,
    e: (m.c * m.f - m.d * m.e) / det, f: (m.b * m.e - m.a * m.f) / det };
};
const point = (m, p) => ({ x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f });
const hinge = { x: 51, y: 202 }, angle = -1.12, cos = Math.cos(angle), sin = Math.sin(angle);
const lidRotation = { a: cos, b: sin, c: -sin, d: cos,
  e: hinge.x - cos * hinge.x + sin * hinge.y, f: hinge.y - sin * hinge.x - cos * hinge.y };
function closeMatrix(actual, expected, label) {
  for (const key of keys) assert.ok(Number.isFinite(actual[key]) && Math.abs(actual[key] - expected[key]) < .003,
    `${label}/${key}: ${actual[key]} vs ${expected[key]}`);
}
function expectedPart(model, morph, part) {
  const source = `/game/assets/v139/rig-gauntlets/${model}/${part}.svg`;
  const native = Object.values(nativeAccessories[morph]).find(asset => asset.source === source);
  if (model === "jungle-hunter") {
    assert.ok(native, `Factory ${part} requires its fitted ${morph} source`);
    assert.equal(native.bone, "armFrontLower");
  } else assert.equal(native, undefined, "An individual model must not be replaced by the factory shell");
  return { source, src: native?.src ?? source, native };
}

let browser, page, started = false, failure, cases = 0;
try {
  await mkdir(out, { recursive: true });
  await new Promise((ok, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", ok); });
  started = true;
  const address = server.address(); assert.ok(address && typeof address === "object");
  const launch = process.env.GAUNTLET_POSE_CHROMIUM_PATH
    ? { executablePath: process.env.GAUNTLET_POSE_CHROMIUM_PATH, args: ["--no-sandbox", "--disable-dev-shm-usage"] }
    : { channel: process.env.AUDIT_CHROME_CHANNEL || "chrome" };
  browser = await chromium.launch({ ...launch, headless: true });
  page = await browser.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1, locale: "fr-FR" });
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => ERRORS.push(error.message));
  const origin = `http://127.0.0.1:${address.port}`;
  nativeServer.observe(page, origin);
  await page.goto(origin, { waitUntil: "networkidle" });
  const stage = page.locator('[data-testid="gauntlet-pose-inspection-v140"]');
  await stage.waitFor();
  const rig = stage.locator("[data-hunter-rig]");
  const base = rig.locator('img[data-rig-slot="gauntlet-base"]');
  const lid = rig.locator('img[data-rig-slot="gauntlet-lid"]');
  const picker = page.getByRole("combobox", { name: "Modèle", exact: true });
  const morphSelect = page.getByRole("combobox", { name: "Morphologie", exact: true });
  const poseSelect = page.getByRole("combobox", { name: "Pose", exact: true });
  const facingButton = page.getByRole("button", { name: /Orientation :/ });
  const matrix = locator => locator.evaluate(element => {
    const wrapper = element.closest(`[data-rig-placement="${element.getAttribute("data-rig-slot")}"]`);
    const style = getComputedStyle(wrapper ?? element), m = new DOMMatrix(style.transform);
    // cssMatrix uses percentage translations; computed CSS expresses them in
    // viewport pixels. Return them to the authored 256x384 rig coordinates.
    return { a: m.a, b: m.b, c: m.c, d: m.d,
      e: m.e * 256 / parseFloat(style.width), f: m.f * 384 / parseFloat(style.height) };
  });
  async function checkSources(model, morph) {
    const expected = ["base", "lid"].map(part => expectedPart(model, morph, part));
    await page.waitForFunction(paths => ["base", "lid"].every((part, i) => {
      const image = document.querySelector(`[data-rig-slot="gauntlet-${part}"]`);
      return image?.getAttribute("src") === paths[i] && image.complete && image.naturalWidth > 0;
    }), expected.map(item => item.src));
    await nativeServer.ready(page);
    assert.equal(await rig.getAttribute("data-gauntlet-equipped"), model);
    const parts = [];
    for (const [index, locator] of [base, lid].entries()) {
      const target = expected[index];
      const actual = await locator.evaluate(async image => {
        await image.decode();
        const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d"); context.drawImage(image, 0, 0);
        const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let visible = 0, transparent = 0;
        for (let i = 3; i < rgba.length; i += 4) { if (rgba[i]) visible++; else transparent++; }
        return { src: image.getAttribute("src"), width: image.naturalWidth, height: image.naturalHeight,
          visible, transparent, placement: !!image.closest("[data-rig-placement]"),
          style: { left: image.style.left, top: image.style.top, width: image.style.width, height: image.style.height } };
      });
      assert.equal(actual.src, target.src);
      assert.ok(actual.visible > 0 && actual.transparent > 0, "A real nonempty transparent source must be drawn");
      assert.equal(actual.placement, !!target.native);
      if (target.native) {
        const p = target.native.placement;
        assert.deepEqual([actual.width, actual.height], [p.width, p.height]);
        for (const [key, value] of Object.entries({ left: p.x / 256 * 100, top: p.y / 384 * 100,
          width: p.width / 256 * 100, height: p.height / 384 * 100 }))
          assert.ok(Math.abs(parseFloat(actual.style[key]) - value) < .001, `${model}/${morph}/${key}`);
      } else assert.deepEqual([actual.width, actual.height], [256, 384]);
      parts.push({ ...actual, originalSource: target.source });
    }
    observations.push({ model, morph, parts });
    return expected;
  }
  await checkSources("jungle-hunter", "classic");
  await page.screenshot({ path: resolve(out, "01-real-jungle-hunter-idle.png") });
  pass("Factory Jungle Hunter uses the exact native fitted shell and lid", observations.at(-1));

  for (const model of catalog) { await picker.selectOption(model.id); await checkSources(model.id, "classic"); }
  await page.screenshot({ path: resolve(out, "02-54th-model.png") });
  pass("54 identities select the factory native pair or their own individual V139 pair", { models: catalog.length, nativeFactory: 1, individualVectorModels: 53 });

  await page.getByRole("button", { name: /Déployer les lames opposées/ }).click();
  const blades = rig.locator('img[data-rig-slot="wristblades"]');
  assert.equal(await blades.count(), 1); assert.equal(await blades.evaluate(image => image.style.opacity), "1");
  pass("Opposite wristblades remain equipped independently of the computer", { blade: true });

  for (const model of ["wolf", "jungle-hunter"]) {
    await picker.selectOption(model);
    for (const [morph, pose] of PAIRS) {
      await morphSelect.selectOption(morph); await poseSelect.selectOption(pose);
      assert.equal(await stage.getAttribute("data-rig-morph"), morph);
      assert.equal(await stage.getAttribute("data-rig-pose"), pose);
      const expected = await checkSources(model, morph);
      for (const direction of [1, -1]) {
        if (Number(await stage.getAttribute("data-rig-facing")) !== direction) await facingButton.click();
        assert.equal(Number(await stage.getAttribute("data-rig-facing")), direction);
        const front = await matrix(rig.locator('[data-rig-slot="body-lower-arm-front"]').first());
        const fit = nativeAccessories[morph]["gauntlet-factory-base"].sourceRegistration;
        const shell = await matrix(base), closedLid = await matrix(lid);
        const attachment = { model, morph, pose, direction, unit: "256x384 rig coordinates", front, shell, closedLid };
        attachments.push(attachment);
        closeMatrix(shell, multiply(front, expected[0].native ? identity : fit), `${model}/${morph}/forearm`);
        closeMatrix(closedLid, shell, `${model}/${morph}/closed-lid`);
        await page.getByRole("button", { name: "Ouvrir le capot du rig" }).click();
        assert.equal(await stage.getAttribute("data-rig-lid"), "open");
        closeMatrix(await matrix(base), shell, `${model}/${morph}/stationary-shell`);
        const openLid = await matrix(lid);
        attachment.openLid = openLid;
        const source = expected[1].native?.sourceRegistration ?? identity;
        const openExpected = multiply(multiply(multiply(front, fit), lidRotation), expected[1].native ? inverse(source) : identity);
        closeMatrix(openLid, openExpected, `${model}/${morph}/open-lid`);
        const layerHinge = point(source, hinge), closedPoint = point(closedLid, layerHinge), openPoint = point(openLid, layerHinge);
        assert.ok(Math.hypot(closedPoint.x - openPoint.x, closedPoint.y - openPoint.y) < .02,
          `${model}/${morph}/${direction}: lid hinge must stay attached`);
        assert.ok(keys.some(key => Math.abs(openLid[key] - closedLid[key]) > .01), "The lid must visibly turn");
        await page.getByRole("button", { name: "Fermer le capot du rig" }).click();
        assert.equal(await stage.getAttribute("data-rig-lid"), "closed");
        closeMatrix(await matrix(lid), shell, `${model}/${morph}/closed-again`);
        cases++;
      }
      await page.screenshot({ path: resolve(out, `04-${model}-${morph}-${pose}.png`) });
    }
  }
  assert.equal(cases, 24);
  pass("Native and individual shells stay on the front forearm with a fixed opening hinge across six morphologies, six poses and both facings", { cases });

  await picker.selectOption("feral"); await morphSelect.selectOption("feral"); await poseSelect.selectOption("climb");
  await checkSources("feral", "feral");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: resolve(out, "05-mobile-feral-climb.png") });
  const bounds = await page.evaluate(() => ({ bodyWidth: document.documentElement.scrollWidth, viewport: innerWidth }));
  assert.ok(bounds.bodyWidth <= bounds.viewport + 3, JSON.stringify(bounds));
  pass("The actual rig remains within the mobile viewport", { viewport: 390, bounds });
  nativeServer.assertSuccessful();
  const assets = nativeServer.evidence().assets;
  assert.ok(assets.filter(asset => asset.path.includes("/rig-gauntlets/")).length >= 106,
    "Both sources of the 53 individual V139 models must be served");
  assert.ok(assets.filter(asset => /\/accessories-fitted\/[^/]+\/gauntlet-factory-/.test(asset.path)).length === 12,
    "Both native factory cuts for each of the six bodies must be served");
  assert.ok(assets.filter(asset => asset.path.includes("/actors/") && !asset.path.includes("/accessories-fitted/")).length >= 30,
    "Real body and armor resources must be exercised");
  assert.deepEqual(ERRORS, []);
} catch (error) {
  failure = error;
  await page?.screenshot({ path: resolve(out, "failure.png") }).catch(() => {});
} finally {
  await browser?.close();
  if (started) await new Promise(ok => server.close(ok));
}
const finalSources = await sourceHashes();
const changedDuringRun = sourcePaths.filter(path => sources[path] !== finalSources[path]);
if (changedDuringRun.length) failure ??= new Error("Runtime sources changed during verification: " + changedDuringRun.join(", "));
const evidence = { schema: 140, status: failure ? "FAIL" : "PASS", error: failure?.stack,
  scope: "Actual HunterRigPreview controls, committed artwork, forearm registration, opening hinge and mobile; no full campaign or human artistic review",
  catalogModels: 54, individualVectorModels: 53, nativeFactoryMorphs: 6, renderCases: cases,
  sourceArtStage: "Individual V139 vector prototypes and fitted equipped-master crops; cinematic fidelity not approved",
  certifiedOneToOne: 0, fullGameValidated: false, results: RESULTS, errors: ERRORS, observations, attachments,
  sources, changedDuringRun, nativeAssets: nativeServer.evidence() };
await writeFile(resolve(out, "pose-browser-evidence.json"), JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify({ status: evidence.status, checks: RESULTS.length, renderCases: cases,
  assets: evidence.nativeAssets.assets.length, report: resolve(out, "pose-browser-evidence.json") }, null, 2));
if (failure) throw failure;

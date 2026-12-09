/** Actual Forge flows for the recovered cards and new Boar overlay. Shared Chromium slot required. */
import nodeAssert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { readPublicAssetV252 } from "./lib/read-public-asset-v252.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(import.meta.url);
const output = resolve(root, "production/freeroam-recovery-v258/boar");
const cardsOnly = process.argv.includes("--cards-only");
const reportName = cardsOnly ? "cards-browser-verification.json" : "browser-verification.json";
let assertionsPassed = 0;
const assert = new Proxy(nodeAssert, { get(target, property) {
  const member = Reflect.get(target, property);
  return typeof member === "function" ? (...args) => {
    const result = member(...args); assertionsPassed++; return result;
  } : member;
} });
await mkdir(output, { recursive: true });
const boarReference = JSON.parse(readFileSync(resolve(root, "app/game/data/boarChestV258.json"), "utf8")).referenceId;
const medicalReference = JSON.parse(readFileSync(resolve(root, "app/game/data/feralMedicalV257.json"), "utf8")).referenceId;
const aliases = [
  { id: "arme-necadek-neca-dek-fouet-de-razor-grass", source: "v182-dek-arme-dek-fouet-razor-grass-deploye", model: "dek-whip-neca", binding: "whip", search: "fouet" },
  { id: "arme-phgvalkyrie-valkyrie-norse-hammer", source: "v182-illfonic-arme-valkyrie-norse-hammer", model: "valkyrie-norse-hammer-phg", binding: "heavy-melee", search: "Valkyrie" },
];
const bundleRoot = "/tmp/yautja-modular-workshop-v258";
if (process.argv.includes("--prefetch-only")) {
let node = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterEquipmentV254';
  export { WRIST_COMPUTER_PROFILES_V254 } from './app/game/hunterWristComputerV254';
  export { BOAR_CHEST_V258 } from './app/game/hunterBoarChestV258';
  export { FERAL_MEDICAL_V257, feralMedicalSourceV257 } from './app/game/hunterFeralMedicalV257';
  export { hunterOfficialArsenalLinksV251 } from './app/game/hunterOfficialArsenalLinksV251';
  export { defaultSave } from './app/game/save';
  export { selectUserHunterVariant, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { applyHunterMorphologyProfileV185 } from './app/game/hunterMorphologyProfilesV185';
  export { traversalAvatarLayersV246 } from './app/game/homeworldTraversalAvatarV246';
  export { solveHunterRig } from './app/game/hunterRig';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", target: "es2022", write: false, logLevel: "silent" });
let loaded = { exports: {} }; new Function("require", "module", "exports", node.outputFiles[0].text)(require, loaded, loaded.exports);
let m = loaded.exports;

const references = [boarReference, ...m.WRIST_COMPUTER_PROFILES_V254.map(profile => profile.referenceId),
  m.HUNTER_EQUIPMENT_REFERENCES_V254.shield.folded, m.HUNTER_EQUIPMENT_REFERENCES_V254.shield.deployed,
  m.HUNTER_EQUIPMENT_REFERENCES_V254.claw];
const sources = new Set([m.feralMedicalSourceV257().src]), original = m.defaultSave("2026-12-09T00:00:00.000Z");
for (const alias of aliases) for (const link of m.hunterOfficialArsenalLinksV251(alias.id)) for (const visual of link.visuals) sources.add(visual.src);
for (const body of ["native", "observations-hornhead", "observations-spiked-tail"]) {
  const plain = body === "native" ? m.applyHunterMorphologyProfileV185(original.appearance, "classic-jungle-screen")
    : m.selectUserHunterVariant(original.appearance, body);
  for (const appearance of [plain, ...references.map(id => m.selectHunterEquipmentV254(plain, id))]) {
    for (const asset of m.hunterEquipmentAssetsV254(appearance)) sources.add(asset.src);
    for (const mounted of [false, true]) {
      const frame = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: "idle", facing: 1 }));
      for (const layer of m.traversalAvatarLayersV246({ appearance, armorId: original.loadout.armorId,
        weaponIds: ["wristblades", "combistick"], gearIds: [] }, frame, mounted)) {
        if (layer.src.startsWith("/")) sources.add(layer.src);
        if (layer.maskSrc?.startsWith("/")) sources.add(layer.maskSrc);
      }
    }
  }
}
const absentPaths = [...sources].filter(path => !existsSync(resolve(root, "public", "." + path))).map(path => "public" + path);
const tree = absentPaths.length ? execFileSync("git", ["ls-tree", "HEAD", "--", ...absentPaths], { cwd: root, encoding: "utf8" }) : "";
const objects = tree.trim().split("\n").filter(Boolean).map(line => line.split(/\s+/)[2]);
const checked = spawnSync("git", ["--no-lazy-fetch", "cat-file", "--batch-check"], {
  cwd: root, encoding: "utf8", input: objects.join("\n") + "\n" });
assert.equal(checked.status, 0, checked.stderr);
const missingObjects = checked.stdout.trim().split("\n").filter(line => line.endsWith(" missing")).map(line => line.split(" ")[0]);
if (missingObjects.length) execFileSync("git", ["fetch", "--no-tags", "--no-write-fetch-head", "origin", ...missingObjects],
  { cwd: root, stdio: "pipe", maxBuffer: 8 * 1024 * 1024, timeout: 60000 });
const prefetch = { selectedAssets: sources.size, missingWorkingFiles: absentPaths.length, fetchedObjects: missingObjects.length };
console.log(JSON.stringify({ prefetch }));
await writeFile(resolve(output, "prefetch.json"), JSON.stringify(prefetch, null, 2) + "\n");
process.exit(0);
}
if (process.argv.includes("--bundle-only")) {
let bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/modular-workshop-v258.fixture.tsx"],
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", logLevel: "silent",
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  metafile: true, outfile: "/tmp/yautja-modular-workshop-v258/fixture.js", external: ["/game/*", "/assets/*"],
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const javascript = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourcePaths = [...new Set([...Object.keys(bundle.metafile.inputs).filter(path => !path.startsWith("node_modules/")),
  "scripts/qa-modular-workshop-v258.mjs"])].sort();
const sourceHashes = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, sha(await readFile(resolve(root, path)))])));
await mkdir(bundleRoot, { recursive: true });
await writeFile(resolve(bundleRoot, "fixture.js"), javascript.contents);
await writeFile(resolve(bundleRoot, "fixture.css"), css?.contents ?? "");
await writeFile(resolve(bundleRoot, "bundle-index.json"), JSON.stringify({ sourceHashes, javascriptSha256: sha(javascript.contents), cssSha256: sha(css?.contents ?? "") }));
console.log(JSON.stringify({ bundleBytes: javascript.contents.length, sourceCount: sourcePaths.length }));
process.exit(0);
}
const self = fileURLToPath(import.meta.url);
const prefetchFile = resolve(output, "prefetch.json");
if (!existsSync(prefetchFile)) execFileSync(process.execPath, ["--max-old-space-size=384", self, "--prefetch-only"],
  { cwd: root, stdio: "inherit", timeout: 60000 });
if (!process.argv.includes("--reuse-bundle")) execFileSync(process.execPath, ["--max-old-space-size=384", self, "--bundle-only"],
  { cwd: root, stdio: "inherit", timeout: 60000 });
const prefetch = JSON.parse(await readFile(prefetchFile, "utf8"));
const bundleIndex = JSON.parse(await readFile(resolve(bundleRoot, "bundle-index.json"), "utf8"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
// The driver is executed directly; it is not part of the compiled fixture.
// Every actual fixture input must still match the retained bundle before reuse.
const driverPath = relative(root, self).split(sep).join("/");
const sourceHashes = { ...bundleIndex.sourceHashes, [driverPath]: sha(await readFile(self)) };
const sourcePaths = Object.keys(sourceHashes);
for (const path of sourcePaths) assert.equal(sha(readFileSync(resolve(root, path))), sourceHashes[path],
  `Retained fixture is stale; rebuild before QA: ${path}`);
const javascript = { contents: await readFile(resolve(bundleRoot, "fixture.js")) };
const css = { contents: await readFile(resolve(bundleRoot, "fixture.css")) };
assert.equal(sha(javascript.contents), bundleIndex.javascriptSha256);
assert.equal(sha(css.contents), bundleIndex.cssSha256);
global.gc?.();
const errors = [], missing = [], captures = [], results = [], alphaEvidence = [], sourceCache = new Map();
let server, browser, failure;
const launchBrowser = () => chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
const log = stage => console.log(JSON.stringify({ stage }));
try {
  server = createServer((request, response) => {
    const path = new URL(request.url || "/", "http://localhost").pathname;
    const send = (status, type, body = "") => { response.writeHead(status, { "Content-Type": type }); response.end(body); };
    if (path === "/") return send(200, "text/html", '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Atelier modulaire V258 QA</title><link rel="stylesheet" href="/qa.css"><style>body{margin:16px;background:#14221c;color:#e8e9dc;font:15px Arial}button,select,input{font:inherit}button,select{margin:4px;padding:8px}main{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0;padding:16px;background:#25372d}figcaption{max-width:256px;min-height:40px}canvas,[data-live-rig]{display:block;width:256px;height:384px}output[hidden]{display:none}[data-real-forge]{margin-top:24px;max-width:1050px}button{cursor:pointer}label{display:inline-block;margin:4px}</style><div id="root"></div><script src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript", javascript.contents);
    if (path === "/qa.css") return send(200, "text/css", css?.contents ?? "");
    if (path === "/favicon.ico") return send(204, "text/plain");
    if (!sourceCache.has(path)) {
      if (sourceCache.size >= 6) sourceCache.delete(sourceCache.keys().next().value);
      sourceCache.set(path, readPublicAssetV252(root, path));
    }
    const bytes = sourceCache.get(path);
    if (!bytes) { missing.push(path); return send(404, "text/plain"); }
    return send(200, ({ ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" })[extname(path)] ?? "application/octet-stream", bytes);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  browser = await launchBrowser();
  const origin = `http://127.0.0.1:${server.address().port}/`;
  let page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(20000);
  const state = async () => JSON.parse(await page.locator("[data-state]").textContent());
  const ready = async () => {
    await page.waitForFunction(() => JSON.parse(document.querySelector("[data-state]").textContent).ready, undefined, { timeout: 45000 });
    await page.locator("[data-live-rig] img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  let forge = page.locator("[data-real-forge]");
  const catalogue = async (referenceId, search, readiness = "all") => {
    if (!(await state()).editor) await page.locator("[data-editor]").click();
    await forge.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click();
    await forge.getByRole("searchbox").fill(search);
    await forge.getByLabel(/^État graphique/).selectOption(readiness);
    const card = forge.locator(`[data-official-reference-v251="${referenceId}"]`); await card.waitFor(); return card;
  };
  const boarCard = () => catalogue(boarReference, "Boar", "accessory-v253");
  const commit = async () => { await forge.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click(); await ready(); };
  const cancel = async () => { await forge.getByRole("button", { name: "Annuler", exact: true }).click(); await ready(); };
  const equipBoar = async () => { const card = await boarCard(); await card.locator("[data-hunter-equipment-equip-v254]").click(); await ready(); return card; };
  const removeBoar = async () => { const card = await boarCard(); await card.locator("[data-hunter-equipment-remove-v254]").click(); await ready(); return card; };
  const capture = async (name, locator = page.locator("[data-proof]")) => {
    const path = resolve(output, name + ".png"); await locator.screenshot({ path });
    captures.push({ path: relative(root, path).split(sep).join("/"), sha256: sha(await readFile(path)) });
  };
  const unchangedRights = async initial => {
    const current = await state(); assert.deepEqual(current.inventory, initial.inventory); assert.deepEqual(current.loadout, initial.loadout);
    assert.deepEqual(current.gauntletV134, initial.gauntletV134);
  };
  const restart = async () => {
    const storageState = await page.context().storageState();
    const savedBefore = await page.evaluate(() => localStorage.getItem("yautja-modular-workshop-v258-fixture"));
    await browser.close(); sourceCache.clear(); global.gc?.();
    browser = await launchBrowser();
    const context = await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1, storageState });
    page = await context.newPage();
    page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(20000);
    forge = page.locator("[data-real-forge]");
    await page.goto(origin, { waitUntil: "domcontentloaded" }); await ready();
    assert.equal(await page.evaluate(() => localStorage.getItem("yautja-modular-workshop-v258-fixture")), savedBefore,
      "fresh browser session retains the exact persisted campaign bytes");
    await writeFile(resolve(output, cardsOnly ? "cards-browser-progress.json" : "browser-progress.json"),
      JSON.stringify({ status: "IN_PROGRESS", assertionsPassed, results, captures, alphaEvidence }, null, 2) + "\n");
  };
  const noDuplicateChest = async () => {
    const s = await state();
    assert.equal(await page.locator("[data-live-rig] [data-boar-chest-v258]").count(), 1);
    assert.equal(await page.locator('[data-live-rig] [data-rig-slot="user-variant-chest"], [data-live-rig] [data-rig-slot="user-variant-chest-accent"]').count(), 0);
    assert.equal(s.traversalLayers.filter(layer => layer.id === "boar-chest-v258").length, 1);
    assert.equal(s.traversalLayers.filter(layer => ["chest", "chest-accent"].includes(layer.userPartSlot)).length, 0);
    assert.equal(s.traversalLayers.filter(layer => layer.id.startsWith("armor-") && layer.id.endsWith("-torso")).length, 0);
  };
  assertionsPassed = 0;
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1`, { waitUntil: "domcontentloaded" }); await ready();
  const initial = await state();
  if (!cardsOnly) {
  log("boar-real-card-draft-cancel-confirm");
  const card = await boarCard();
  assert.equal(await card.locator('[data-hunter-equipment-kind-v254="armor-overlay"]').count(), 1);
  assert.equal(await card.locator("[data-hunter-equipment-inspect-v254]").count(), 0, "one retained plate has no invented second state");
  await equipBoar(); await noDuplicateChest();
  assert.equal((await state()).preview.officialSelectionsV181["armure-piece"], boarReference);
  assert.deepEqual((await state()).appearance, initial.appearance, "draft leaves saved appearance intact");
  await cancel(); assert.equal((await state()).boarSelected, false);
  await equipBoar(); await commit();
  await page.reload(); await ready(); assert.equal((await state()).appearance.officialSelectionsV181["armure-piece"], boarReference);
  await noDuplicateChest(); await unchangedRights(initial);
  await capture("boar-real-card-hornhead", await boarCard());
  results.push("The exact Boar card offers one source, supports draft/cancel/confirm/reload and never modifies inventory, loadout or gauntlet gameplay.");

  await restart();
  log("boar-native-hornhead-spiked-poses-alpha");
  for (const body of ["native", "observations-hornhead", "observations-spiked-tail"]) {
    await page.locator("[data-body]").selectOption(body); await restart();
    if (!(await state()).boarSelected) { await equipBoar(); await commit(); }
    await noDuplicateChest();
    const selected = await state();
    for (const pose of ["idle", "run", "climb", "extract"]) {
      await page.locator("select[data-pose]").selectOption(pose); await ready(); await noDuplicateChest();
    }
    await page.locator("select[data-pose]").selectOption("idle"); await page.locator("[data-turn]").click(); await ready(); await noDuplicateChest();
    await page.locator("[data-show-armor]").uncheck();
    assert.equal(await page.locator("[data-live-rig] [data-boar-chest-v258]").count(), 0);
    assert.equal((await state()).preview.officialSelectionsV181["armure-piece"], boarReference);
    await page.locator("[data-show-armor]").check(); await noDuplicateChest();
    await page.locator("[data-alpha]").selectOption("1"); await ready();
    await capture(body + "-boar");
    await page.evaluate(() => { const canvas = document.querySelector("[data-traversal]");
      window.v258OpaquePixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; });
    await page.locator("[data-alpha]").selectOption("0.27"); await ready();
    const pixels = await page.evaluate(() => {
      const canvas = document.querySelector("[data-traversal]"), opaque = window.v258OpaquePixels;
      const faded = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      let retainedPixels = 0, maximumAlphaDifference = 0, maximumPremultipliedDifference = 0;
      for (let i = 0; i < opaque.length; i += 4) {
        if (opaque[i + 3] < 128) continue;
        retainedPixels++;
        maximumAlphaDifference = Math.max(maximumAlphaDifference, Math.abs(faded[i + 3] - Math.round(opaque[i + 3] * .27)));
        for (let channel = 0; channel < 3; channel++) maximumPremultipliedDifference = Math.max(maximumPremultipliedDifference,
          Math.abs(faded[i + channel] * faded[i + 3] / 255 - opaque[i + channel] * opaque[i + 3] / 255 * .27));
      }
      return { retainedPixels, maximumAlphaDifference, maximumPremultipliedDifference };
    });
    assert.ok(pixels.retainedPixels > 2000, body);
    assert.ok(pixels.maximumAlphaDifference <= 2 && pixels.maximumPremultipliedDifference <= 3, JSON.stringify(pixels));
    alphaEvidence.push({ body, ownerAlpha: .27, ...pixels });
    await capture(body + "-boar-cloak");
    await page.locator("[data-alpha]").selectOption("1"); await ready();
    assert.deepEqual((await state()).appearance, selected.appearance, "poses/visibility/cloak remain local inspections");
    await unchangedRights(initial);
    await restart();
  }
  results.push("Native, Hornhead and Spiked Tail display one chest plate through four poses, turning and armor visibility; whole-actor Canvas alpha is applied once.");

  log("boar-removal-restores-prior-chest");
  const prior = await state();
  await removeBoar(); assert.equal((await state()).boarSelected, false);
  assert.deepEqual((await state()).appearance, prior.appearance);
  assert.ok((await state()).traversalLayers.some(layer => layer.userPartSlot === "chest"));
  await cancel(); await noDuplicateChest();
  await removeBoar(); await commit(); await page.reload(); await ready();
  assert.equal((await state()).appearance.officialSelectionsV181?.["armure-piece"], undefined);
  assert.deepEqual((await state()).appearance.userVariant, prior.appearance.userVariant);
  assert.ok((await state()).traversalLayers.some(layer => layer.userPartSlot === "chest"));
  results.push("Boar removal can be cancelled or confirmed and reloaded; the original modular chest and saved part selections return.");
  }

  log("feral-real-card-incompatible-save-compatible");
  const medicalCard = () => catalogue(medicalReference, "dispositif médical", "accessory-v253");
  let medical = await medicalCard();
  assert.equal(await medical.locator('[data-feral-medical-compatible-v257="false"]').count(), 1);
  assert.match(await medical.textContent(), /Le choix reste enregistré/);
  await capture("feral-incompatible-before-choice", medical);
  await medical.getByRole("button", { name: "Utiliser pour les soins", exact: true }).click(); await ready();
  assert.equal((await state()).medicalSelected, true); assert.equal((await state()).medicalCompatible, false);
  const priorSaved = (await state()).appearance;
  assert.notEqual(priorSaved.officialSelectionsV181?.gadget, medicalReference);
  await commit(); await page.reload(); await ready();
  assert.equal((await state()).appearance.officialSelectionsV181.gadget, medicalReference);
  medical = await medicalCard();
  assert.equal(await medical.locator('[data-feral-medical-selected-v257="true"]').count(), 1);
  assert.equal(await page.locator('[data-live-rig] [data-feral-medical-v257]').count(), 0, "the choice never draws an idle prop");
  await page.locator("[data-body]").selectOption("native"); await restart();
  medical = await medicalCard();
  assert.equal(await medical.locator('[data-feral-medical-compatible-v257="true"]').count(), 1);
  assert.equal((await state()).appearance.officialSelectionsV181.gadget, medicalReference);
  await capture("feral-compatible-native", medical);
  await medical.getByRole("button", { name: "Retirer le choix Feral", exact: true }).click(); await ready();
  assert.equal((await state()).medicalSelected, false); await cancel(); assert.equal((await state()).medicalSelected, true);
  await medical.getByRole("button", { name: "Retirer le choix Feral", exact: true }).click(); await ready();
  await commit(); await page.reload(); await ready();
  assert.equal((await state()).appearance.officialSelectionsV181?.gadget, undefined); await unchangedRights(initial);
  results.push("Feral warns before unsupported selection, saves and reloads that choice, reports native compatibility after a body change, and supports cancelled/confirmed removal without an idle prop.");

  await restart();
  log("exact-arsenal-alias-cards");
  for (const alias of aliases) {
    const before = await state();
    const aliasCard = await catalogue(alias.id, alias.search, "arsenal-model-v251");
    const choice = aliasCard.locator(`[data-official-arsenal-model-v251="${alias.model}"]`);
    assert.equal(await choice.getAttribute("data-official-arsenal-source-reference-v257"), alias.source);
    const imageStates = await choice.locator("[data-official-arsenal-state-v257]").evaluateAll(images => images.map(image => image.getAttribute("data-official-arsenal-state-v257")));
    assert.deepEqual(imageStates, alias.binding === "whip" ? ["extended"] : ["default"]);
    await choice.getByRole("button", { name: /^Choisir le modèle/ }).click(); await ready();
    assert.deepEqual((await state()).appearance, before.appearance, "alias changes draft only");
    await commit(); await page.reload(); await ready();
    assert.equal((await state()).appearance.producedArsenalSelections[alias.binding], alias.model);
    await unchangedRights(initial);
    await capture(alias.binding + "-alias-card", await catalogue(alias.id, alias.search, "arsenal-model-v251"));
    await restart();
  }
  results.push("Dek NECA and Valkyrie PHG cards retain their exact source edition and state; model selection survives confirmation/reload without equipping or granting equipment.");
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
} catch (error) { failure = String(error?.stack ?? error); console.error(failure); }
finally { await browser?.close(); if (server) await new Promise(resolve => server.close(resolve)); }
const changedSources = sourcePaths.filter(path => sha(readFileSync(resolve(root, path))) !== sourceHashes[path]);
if (!failure && changedSources.length) failure = "Sources changed during QA: " + changedSources.join(", ");
const report = { schemaVersion: 1, date: new Date().toISOString(), status: failure ? "FAIL" : "PASS", prefetch,
  mode: cardsOnly ? "feral-and-exact-alias-cards-only" : "boar-and-recovered-cards", assertionsPassed,
  scope: "Actual Forge/cards/draft/save/remove plus production DOM and traversal render. Does not exercise Hunt treatment timing, certify art 1:1, or prove fit on bodies outside the three reviewed here.",
  sessionPolicy: "Separate Chromium sessions per reviewed body and card group, with exact persisted localStorage bytes carried over. This bounds decoded-image history in the fixture; it is not a continuous-session memory endurance test.",
  boarReference, medicalReference, aliases, sourceHashes, results, alphaEvidence, captures, errors, missing,
  changedSources, ...(failure ? { failure } : {}) };
await writeFile(resolve(output, reportName), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, scenarios: results.length, captures: captures.length,
  report: relative(root, resolve(output, reportName)) }));
if (failure) process.exitCode = 1;

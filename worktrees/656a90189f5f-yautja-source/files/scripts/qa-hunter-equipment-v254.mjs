/** Actual Forge/cards, draft/save/remove, source precedence, and production body render.
 * Run only with the shared Chromium slot. --prefetch-only never opens a browser. */
import assert from "node:assert/strict";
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
const output = resolve(root, "production/freeroam-continuation-v254/equipment-workshop");
await mkdir(output, { recursive: true });
const node = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterEquipmentV254';
  export { WRIST_COMPUTER_PROFILES_V254 } from './app/game/hunterWristComputerV254';
  export { defaultSave } from './app/game/save';
  export { selectUserHunterVariant, retargetUserHunterRigFrame } from './app/game/userHunterVariants';
  export { applyHunterMorphologyProfileV185 } from './app/game/hunterMorphologyProfilesV185';
  export { traversalAvatarLayersV246 } from './app/game/homeworldTraversalAvatarV246';
  export { solveHunterRig } from './app/game/hunterRig';
` }, bundle: true, packages: "external", platform: "node", format: "cjs", target: "es2022", write: false, logLevel: "silent" });
const loaded = { exports: {} }; new Function("require", "module", "exports", node.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const references = { jungle: m.WRIST_COMPUTER_PROFILES_V254[0].referenceId, city: m.WRIST_COMPUTER_PROFILES_V254[1].referenceId,
  shield: m.HUNTER_EQUIPMENT_REFERENCES_V254.shield.folded, shieldAlternate: m.HUNTER_EQUIPMENT_REFERENCES_V254.shield.deployed,
  claw: m.HUNTER_EQUIPMENT_REFERENCES_V254.claw };
const sources = new Set(), original = m.defaultSave("2026-12-09T00:00:00.000Z");
for (const body of ["native", "observations-hornhead", "observations-spiked-tail"]) {
  const plain = body === "native" ? m.applyHunterMorphologyProfileV185(original.appearance, "classic-jungle-screen")
    : m.selectUserHunterVariant(original.appearance, body);
  const all = [references.city, references.shield, references.claw].reduce((a, id) => m.selectHunterEquipmentV254(a, id), plain);
  for (const appearance of [plain, all, ...Object.values(references).map(id => m.selectHunterEquipmentV254(plain, id))]) {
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
  { cwd: root, stdio: "pipe", maxBuffer: 8 * 1024 * 1024 });
const prefetch = { selectedAssets: sources.size, missingWorkingFiles: absentPaths.length, fetchedObjects: missingObjects.length };
console.log(JSON.stringify({ prefetch }));
if (process.argv.includes("--prefetch-only")) process.exit(0);

const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunter-equipment-v254.fixture.tsx"],
  bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", logLevel: "silent",
  metafile: true, outfile: "/tmp/yautja-equipment-v254-qa/fixture.js", external: ["/game/*", "/assets/*"],
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const javascript = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
assert.ok(javascript);
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourcePaths = [...new Set([...Object.keys(bundle.metafile.inputs).filter(path => !path.startsWith("node_modules/")),
  "scripts/qa-hunter-equipment-v254.mjs"])].sort();
const sourceHashes = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, sha(await readFile(resolve(root, path)))])));
const errors = [], missing = [], captures = [], results = [], wholeBodyAlphaEvidence = [], sourceCache = new Map();
let server, browser, failure;
const log = stage => console.log(JSON.stringify({ stage }));
try {
  server = createServer((request, response) => {
    const path = new URL(request.url || "/", "http://localhost").pathname;
    const send = (status, type, body = "") => { response.writeHead(status, { "Content-Type": type }); response.end(body); };
    if (path === "/") return send(200, "text/html", '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Équipement V254 QA</title><link rel="stylesheet" href="/qa.css"><style>body{margin:24px;background:#14221c;color:#e8e9dc;font:15px Arial}button,select,input{font:inherit}button,select{margin:4px;padding:8px}main{display:flex;gap:12px}figure{margin:0;padding:16px;background:#25372d}figcaption{max-width:256px;height:40px}canvas,[data-live-rig]{display:block;width:256px;height:384px}output[hidden]{display:none}[data-real-forge]{margin-top:24px;max-width:1050px}button{cursor:pointer}label{display:inline-block;margin:4px}</style><div id="root"></div><script src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript", javascript.contents);
    if (path === "/qa.css") return send(200, "text/css", css?.contents ?? "");
    if (path === "/favicon.ico") return send(204, "text/plain");
    const local = resolve(root, "public", "." + decodeURIComponent(path));
    if (!local.startsWith(resolve(root, "public") + sep)) return send(400, "text/plain");
    try {
      if (!sourceCache.has(path)) sourceCache.set(path, readPublicAssetV252(root, path));
      return send(200, ({ ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" })[extname(path)] ?? "application/octet-stream", sourceCache.get(path));
    } catch { missing.push(path); return send(404, "text/plain"); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(20000);
  const state = async () => JSON.parse(await page.locator("[data-state]").textContent());
  const ready = async () => {
    await page.waitForFunction(() => JSON.parse(document.querySelector("[data-state]").textContent).ready, undefined, { timeout: 60000 });
    await page.locator("[data-live-rig] img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const forge = page.locator("[data-real-forge]");
  const catalogue = async referenceId => {
    if (!(await state()).editor) await page.locator("[data-editor]").click();
    await forge.getByRole("tab", { name: "Catalogue des pièces", exact: true }).click();
    await forge.getByLabel(/^État graphique/).selectOption("accessory-v253");
    return forge.locator(`[data-hunter-equipment-choice-v254="${referenceId}"]`);
  };
  const equip = async referenceId => {
    const card = await catalogue(referenceId);
    await card.locator("[data-hunter-equipment-equip-v254]").click(); await ready(); return card;
  };
  const commit = async () => { await forge.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click(); await ready(); };
  const capture = async (label, locator = page.locator("[data-proof]")) => {
    const file = resolve(output, label + ".png"); await locator.screenshot({ path: file });
    captures.push({ path: relative(root, file).split(sep).join("/"), sha256: sha(await readFile(file)) });
  };
  const unchangedRights = async initial => {
    const current = await state(); assert.deepEqual(current.inventory, initial.inventory); assert.deepEqual(current.loadout, initial.loadout);
    assert.deepEqual(current.gauntletV134, initial.gauntletV134);
  };
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1`, { waitUntil: "domcontentloaded" }); await ready();
  const initial = await state();
  log("real-cards-inspection");
  for (const reference of Object.values(references)) {
    const card = await catalogue(reference);
    await card.locator('[data-hunter-equipment-inspect-v254="alternate"]').click();
    assert.equal(await card.locator('[data-hunter-equipment-inspect-v254="alternate"]').getAttribute("aria-pressed"), "true");
    const kind = m.hunterEquipmentInfoV254(reference).kind;
    const alternateSource = kind === "wrist-computer" ? '[data-wrist-computer-part-v254="lid-inner"]'
      : kind === "shield" ? '[data-feral-shield-v254="deployed"]' : '[data-lasershot-claw-v254="grip"]';
    const restingSource = kind === "wrist-computer" ? '[data-wrist-computer-part-v254="lid-outer"]'
      : kind === "shield" ? '[data-feral-shield-v254="folded"]' : '[data-lasershot-claw-v254="open"]';
    await card.locator(alternateSource).waitFor();
    assert.equal(await card.locator(alternateSource).count(), 1, "inspection changes the actual owned source state");
    await card.locator('[data-hunter-equipment-inspect-v254="rest"]').click();
    await card.locator(restingSource).waitFor(); assert.equal(await card.locator(restingSource).count(), 1);
    assert.deepEqual((await state()).appearance, initial.appearance, "inspection never mutates the saved appearance");
  }
  results.push("all five real cards inspect their two states without changing the saved appearance");
  log("draft-cancel-confirm-reload");
  await equip(references.jungle);
  assert.equal((await state()).preview.officialSelectionsV181.gauntlet, references.jungle);
  assert.deepEqual((await state()).appearance, initial.appearance);
  assert.equal(await page.locator('[data-live-rig] [data-rig-slot="user-variant-gauntlet-front"]').count(), 0);
  assert.equal(await page.locator('[data-live-rig] [data-wrist-computer-v254="jungle-hunter"]').count(), 2);
  await forge.getByRole("button", { name: "Annuler", exact: true }).click(); await ready();
  assert.deepEqual((await state()).preview, initial.appearance);
  await equip(references.jungle); await commit(); await page.reload(); await ready();
  assert.equal((await state()).appearance.officialSelectionsV181.gauntlet, references.jungle); await unchangedRights(initial);
  await equip(references.city); await commit(); await page.reload(); await ready();
  assert.equal((await state()).appearance.officialSelectionsV181.gauntlet, references.city);
  assert.equal(await page.locator('[data-live-rig] [data-wrist-computer-v254="jungle-hunter"]').count(), 0);
  assert.equal(await page.locator('[data-live-rig] [data-wrist-computer-v254="city-hunter"]').count(), 2);
  results.push("Jungle draft/cancel/confirm/reload and City replacement preserve original inventory, loadout and campaign model receipts");
  log("shield-claw-coexistence");
  await equip(references.shield); await commit(); await equip(references.claw); await commit();
  await page.reload(); await ready(); await unchangedRights(initial);
  assert.deepEqual((await state()).equipment.map(item => item.kind).sort(), ["hand-replacement", "shield", "wrist-computer"]);
  await capture("three-equipped-hornhead");
  const card = await catalogue(references.city); await capture("city-real-card", card);
  if ((await state()).editor) await page.locator("[data-editor]").click();
  for (const body of ["observations-hornhead", "observations-spiked-tail", "native"]) {
    await page.locator("[data-body]").selectOption(body); await ready();
    assert.equal((await state()).appearance.userVariant?.variantId ?? "native", body);
    for (const pose of ["idle", "run", "climb", "extract"]) {
      await page.locator("select[data-pose]").selectOption(pose); await ready();
      assert.equal((await state()).equipment.length, 3);
    }
    await page.locator("select[data-pose]").selectOption("idle");
    await page.locator("[data-mounted-grip]").check(); await page.locator("[data-gauntlet-open]").check();
    await page.locator("[data-alpha]").selectOption("1"); await ready();
    await page.evaluate(() => {
      const canvas = document.querySelector("[data-traversal]");
      window.hunterEquipmentOpaquePixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    });
    await page.locator("[data-alpha]").selectOption("0.27"); await ready();
    assert.equal(await page.locator('[data-live-rig] [data-wrist-computer-part-v254="lid-outer"]').count(), 1);
    const alphaEvidence = await page.evaluate(() => {
      const canvas = document.querySelector("[data-traversal]"), opaque = window.hunterEquipmentOpaquePixels;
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
    assert.ok(alphaEvidence.retainedPixels > 2000, "whole-actor alpha is measured on occupied source pixels");
    assert.ok(alphaEvidence.maximumAlphaDifference <= 2, `${body}: the whole actor must receive owner alpha once: ${JSON.stringify(alphaEvidence)}`);
    assert.ok(alphaEvidence.maximumPremultipliedDifference <= 3, `${body}: cloak cannot reveal underlying armor/skin layers`);
    wholeBodyAlphaEvidence.push({ body, ownerAlpha: .27, ...alphaEvidence });
    await capture(`${body}-grip-cloak`);
    await page.locator("[data-alpha]").selectOption("1"); await page.locator("[data-mounted-grip]").uncheck();
    await page.locator("[data-gauntlet-open]").uncheck(); await page.locator("[data-turn]").click(); await ready();
  }
  results.push("three real selected assemblies coexist on Hornhead, Spiked Tail and native bodies through four poses, turning, grip and cloak");
  log("remove-cancel-confirm-and-explicit-modular-choice");
  await page.locator("[data-body]").selectOption("observations-hornhead"); await ready();
  const worn = await state(), priorParts = worn.appearance.userVariant;
  const removeCard = await catalogue(references.city);
  await removeCard.locator("[data-hunter-equipment-remove-v254]").click(); await ready();
  assert.equal((await state()).preview.officialSelectionsV181?.gauntlet, undefined);
  assert.equal((await state()).appearance.officialSelectionsV181?.gauntlet, references.city);
  await forge.getByRole("button", { name: "Annuler", exact: true }).click(); await ready();
  assert.equal((await state()).preview.officialSelectionsV181.gauntlet, references.city);
  await (await catalogue(references.city)).locator("[data-hunter-equipment-remove-v254]").click(); await ready(); await commit();
  await page.reload(); await ready();
  assert.equal((await state()).appearance.officialSelectionsV181?.gauntlet, undefined);
  assert.deepEqual((await state()).appearance.userVariant, priorParts);
  await equip(references.city); await commit();
  await page.locator("[data-restore-front-gauntlet]").click(); await ready();
  assert.equal((await state()).appearance.officialSelectionsV181?.gauntlet, undefined);
  assert.equal((await state()).equipment.length, 2);
  await unchangedRights(initial);
  results.push("real removal supports cancel/confirm/reload and explicit modular-front choice clears only the wrist replacement");
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
  for (const path of sourcePaths) assert.equal(sha(readFileSync(resolve(root, path))), sourceHashes[path], `source changed during QA: ${path}`);
} catch (error) { failure = error; }
finally { await browser?.close(); if (server) await new Promise(resolve => server.close(resolve)); }
const report = { schemaVersion: 1, date: new Date().toISOString(), status: failure ? "failed" : "passed", prefetch,
  scope: "Actual Forge/cards/draft/save/remove plus production DOM and traversal render. Does not exercise Hunt combat or certify art 1:1.",
  references, sourceHashes, results, wholeBodyAlphaEvidence, captures, errors, missing, ...(failure ? { failure: String(failure) } : {}) };
await writeFile(resolve(output, "browser-verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, scenarios: results.length, captures: captures.length,
  report: relative(root, resolve(output, "browser-verification.json")) }));
if (failure) throw failure;

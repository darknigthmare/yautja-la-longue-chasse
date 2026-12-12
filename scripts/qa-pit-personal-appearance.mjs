/** Real Chromium pixels and selection/combat checks of the campaign hunter in THE PIT. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve, extname, sep } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = process.cwd(), out = resolve(process.env.YAUTJA_PIT_COLOR_QA_OUTPUT ?? "production/yautja-colors-continuation-20261207/qa/pit");
await mkdir(out, { recursive: true });
const sha = data => createHash("sha256").update(data).digest("hex"), exec = promisify(execFile);
const built = await build({ absWorkingDir: root, entryPoints: ["tests/browser/pit-personal-appearance.fixture.tsx"],
  bundle: true, write: false, metafile: true, platform: "browser", format: "iife", globalName: "pitQa", jsx: "automatic", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/pit-personal-appearance/fixture.js", logLevel: "silent",
  plugins: [{ name: "exact-biomask-case", setup(builder) { builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
    path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
  })); } }],
});
const js = built.outputFiles.find(file => file.path.endsWith(".js")), css = built.outputFiles.find(file => file.path.endsWith(".css"));
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>THE PIT — apparence personnelle</title><link rel="stylesheet" href="/fixture.css"><style>
*{box-sizing:border-box}body{margin:0;background:#111b17;color:#e0e9db;font:15px system-ui}.fixture-controls{padding:18px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}.fixture-controls h1{width:100%;margin:0;font-size:23px}
button,select{font:inherit}.fixture-controls select{max-width:380px}#pixel-plates{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;padding:18px}figure{margin:0;background:#243329;border:1px solid #61715d}figure canvas{width:100%;height:auto}figcaption{padding:10px;font-size:12px}body:has([data-pit-selection-immersive]) main{max-width:1600px;margin:auto}
</style><div id="root"></div><script src="/fixture.js"></script></html>`;
const publicRoot = resolve(root, "public"), served = new Map(), missing = new Set(), historical = new Map();
const dlcCatalogue = JSON.parse(readFileSync(resolve(root, "app/game/systems/pitDlcCatalogue.generated.json"), "utf8"));
const absentPacks = { schemaVersion: 1, gameId: "yautja-the-pit", contentVersion: dlcCatalogue.contentVersion,
  packs: dlcCatalogue.packs.map(pack => ({ id: pack.id, status: "missing" })) };
const mime = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".json": "application/json", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
  if (["/", "/fixture.js", "/fixture.css"].includes(pathname)) {
    res.writeHead(200, { "content-type": pathname === "/" ? "text/html; charset=utf-8" : pathname.endsWith(".js") ? "text/javascript" : "text/css" });
    res.end(pathname === "/" ? html : pathname.endsWith(".js") ? js.contents : css?.contents ?? ""); return;
  }
  if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  // This fixture has no optional DLC installation. It never grants a pack or
  // substitutes its art; the ordinary included arena is exercised below.
  if (pathname === "/game/dlc/the-pit/status.json") { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(absentPacks)); return; }
  const path = resolve(publicRoot, "." + decodeURIComponent(pathname));
  let bytes;
  if (path.startsWith(publicRoot + sep) && existsSync(path)) bytes = readFileSync(path);
  else if (/^\/(?:game|assets)\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes("..")) {
    if (!historical.has(pathname)) historical.set(pathname, exec("git", ["show", `HEAD:public${pathname}`],
      { cwd: root, encoding: "buffer", maxBuffer: 32 * 1024 * 1024, timeout: 45000 }).then(result => result.stdout, () => null));
    bytes = await historical.get(pathname);
  }
  if (bytes) { served.set("public" + pathname, { sha256: sha(bytes), bytes: bytes.length }); res.writeHead(200, { "content-type": mime[extname(path)] ?? "application/octet-stream" }); res.end(bytes); }
  else { missing.add(pathname); res.writeHead(404); res.end(); }
});
await new Promise(resolveListen => server.listen(0, "127.0.0.1", resolveListen));
const origin = `http://127.0.0.1:${server.address().port}`, results = [], errors = [], warnings = [];
let browser, page, failure;
try {
  browser = await chromium.launch({ executablePath: process.env.YAUTJA_COLORS_CHROMIUM_PATH || "/tmp/chromium",
    headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  page.setDefaultTimeout(45000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") warnings.push(message.text()); });
  await page.goto(origin);
  await page.locator("#pixel-plates").waitFor();
  const pixels = await page.evaluate(async () => {
    const m = window.pitQa;
    const check = (condition, message) => { if (!condition) throw new Error(message); };
    const loadout = { armorId: "hunter", weaponIds: ["wristblades", "plasma-caster"], gearIds: [] };
    const bare = { armorId: "scout", weaponIds: [], gearIds: [] };
    const state = m.createPitCombatState("jungle-hunter", "berserker"), unchanged = m.serializePitCombat(state);
    const art = new Map(), outcomes = [], geometry = [];
    function canvas() { const c = document.createElement("canvas"); c.width = 360; c.height = 390; return c; }
    function paint(bank, appearance, fighter = state.fighters[0], inventory = bare, frame = 28) {
      const c = canvas(); const player = { ...fighter, x: 180, y: fighter.y ?? 0 };
      const context = c.getContext("2d"); context.translate(-252, -504); context.scale(2.4, 2.4);
      check(m.drawPitPersonalFighterV147(context, bank, player, frame, 360, appearance, { loadout: inventory }), "personal renderer refused complete bank");
      return c;
    }
    const bytes = c => c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    function compare(a, b) { const left = bytes(a), right = bytes(b); let alpha = 0, rgb = 0, maxAlpha = 0;
      for (let i = 0; i < left.length; i += 4) {
        if (left[i + 3] !== right[i + 3]) alpha++;
        maxAlpha = Math.max(maxAlpha, Math.abs(left[i + 3] - right[i + 3]));
        if (left[i + 3] && right[i + 3] && (left[i] !== right[i] || left[i + 1] !== right[i + 1] || left[i + 2] !== right[i + 2])) rgb++;
      } return { changedColorPixels: rgb, changedAlphaPixels: alpha, maxAlphaDifference: maxAlpha }; }
    const show = (c, label) => { const f = document.createElement("figure"), caption = document.createElement("figcaption"); caption.textContent = label;
      f.append(c, caption); document.querySelector("#pixel-plates").append(f); };
    const variantIds = ["series03-black-panther-horned-leader", "series03-ivory-mask-red-slits"];
    for (const id of variantIds) {
      const original = m.pitPersonalAppearance({ userVariant: { variantId: id, partOverrides: {} } });
      const bank = await m.loadPitPersonalFighterArtV147(original, bare); check(bank.ready, "variant source missing " + bank.missingSources.join(","));
      art.set(id, bank);
      const tinted = { ...original, chromaticsV113: { skinHex: "#97bb5d", armorHex: "#386ec9", maskHex: "#b44b39", dreadHex: "#604294", outfitHex: "#4e8f91" } };
      const textured = { ...tinted, chromaticsV113: { ...tinted.chromaticsV113, armorMaterialId: "phg-samurai-red-lacquer" } };
      await m.preparePitPersonalFighterColors(textured, bank.plan);
      const source = paint(bank, original), color = paint(bank, tinted), material = paint(bank, textured);
      const pigmentDelta = compare(source, color), materialDelta = compare(color, material);
      check(pigmentDelta.changedColorPixels > 200 && pigmentDelta.changedAlphaPixels === 0, "variant pigment did not preserve source silhouette: " + id);
      check(materialDelta.changedColorPixels > 100 && materialDelta.changedAlphaPixels === 0, "material vanished or changed silhouette: " + id);
      // The chosen skin tone and dread pigment now colour a modular hunter too: the untouched reference is the same
      // hunter with every slot set to its original colours, without the common pigments.
      const everySlotOriginal = Object.fromEntries(m.USER_HUNTER_SLOTS.map(slot => [slot, null]));
      const untouched = paint(bank, { ...original, userVariant: { ...original.userVariant, slotColors: everySlotOriginal } });
      const originalSlots = { ...tinted, userVariant: { ...tinted.userVariant, slotColors: everySlotOriginal } };
      check(compare(untouched, paint(bank, originalSlots)).changedColorPixels === 0, "original local override was ignored");
      show(source, id + " · source"); show(color, id + " · pigments"); show(material, id + " · matière et pigments");
      show(paint(bank, tinted, { ...state.fighters[0], facing: -1, crouching: true, guard: "low" }), id + " · garde basse à gauche");
      outcomes.push({ id, layers: bank.plan.layers.length, pigmentDelta, materialDelta, localOriginalExact: true });
      // Real decoded alpha support, not a crop rectangle or a replacement body.
      for (const facing of [-1, 1]) for (const patch of [{}, { crouching: true, guard: "low" }, { health: 0, phase: "knockdown", comboLastHitFrame: 0 }]) {
        const fighter = { ...state.fighters[0], facing, ...patch }, pose = m.resolvePitPersonalFighterPose(bank, fighter, 28, tinted);
        const support = bank.plan.layers.filter(layer => pose.motion === "ko" || pose.motion === "knockdown" ? layer.body : layer.foot)
          .flatMap(layer => bank.supports.get(layer.id).map(point => m.transformPoint(pose.matrices.get(layer.id), point).y));
        const floorError = (Math.max(...support) - pose.originY) * pose.scale;
        check(Math.abs(floorError) < 1e-8, "decoded support left the ground");
        geometry.push({ id, facing, motion: pose.motion, floorError, scale: pose.scale });
      }
    }
    for (const morph of ["classic", "feral"]) {
      const original = m.pitPersonalAppearance({ bodyMorphId: morph, biomaskId: morph === "feral" ? null : "jungle", dreadStyleId: "elder" });
      const tinted = { ...original, piecesV146: { skin: { primary: "#83b967" }, chest: { primary: "#325ecd" },
        "shin-far": { primary: "#c33244" }, gauntlet: { primary: "#47a3a2" }, caster: { primary: "#7850a8" }, wristblades: { primary: "#4477bb" } } };
      const bank = await m.loadPitPersonalFighterArtV147(tinted, loadout); check(bank.ready, "native source missing " + bank.missingSources.join(","));
      const sourceBank = await m.loadPitPersonalFighterArtV147(original, loadout);
      const source = paint(sourceBank, original, state.fighters[0], loadout), color = paint(bank, tinted, state.fighters[0], loadout);
      const delta = compare(source, color); check(delta.changedColorPixels > 200, "native pigments are not visible");
      check(delta.changedAlphaPixels === 0, "native pigment changed the silhouette for " + morph);
      const patterned = { ...tinted, skinPatternIdV146: "stripes", piecesV146: { ...tinted.piecesV146,
        "skin-pattern": { primary: "#081307", secondary: "#ecdc9c" } } };
      const marked = paint(bank, patterned, state.fighters[0], loadout), patternDelta = compare(color, marked);
      check(patternDelta.changedColorPixels > 50, "native skin pattern was dropped");
      show(source, morph + " · morphologie équipée"); show(color, morph + " · pigments locaux"); show(marked, morph + " · motif de peau");
      show(paint(bank, tinted, { ...state.fighters[0], facing: -1, health: 0, phase: "knockdown" }, loadout), morph + " · KO à gauche");
      outcomes.push({ id: morph, layers: bank.plan.layers.length, pigmentDelta: delta, patternDelta });
    }
    const a = m.pitPersonalAppearance({ userVariant: { variantId: variantIds[0], partOverrides: {} }, chromaticsV113: { armorHex: "#4a7fd7" } });
    const bank = art.get(variantIds[0]);
    const conclusions = [], options = { mode: "stylized", reducedGore: false, reducedMotion: false, narrative: false, replay: false, cpuWinner: false };
    for (const winnerSlot of [0, 1]) for (const phase of ["approach", "signature", "settle"]) {
      const combat = m.createPitCombatState("jungle-hunter", "berserker");
      combat.fighters[winnerSlot === 0 ? 1 : 0].health = 0; combat.fighters[0].guard = "low";
      const before = m.serializePitCombat(combat), view = { ...m.createPitFinisherViewV80(), phase, key: "pixels-personal",
        profile: m.getPitFinisherProfileV80(combat.fighters[winnerSlot].definitionId), winnerSlot, choice: 1,
        durationMs: 2000, elapsedMs: 1800, options, nonlethal: false };
      const scene = m.samplePitFinisherSceneV80(view, combat), actor = m.pitPersonalFinisherActorV147(scene.actors[0]);
      const frame = combat.frame + Math.floor(view.elapsedMs * .06), floor = m.PIT_ARENAS[combat.arenaId].groundY;
      const pose = m.resolvePitPersonalFighterPose(bank, actor, frame, a);
      check(pose.motion !== "ko" && !pose.motion.startsWith("guard"), "conclusion replayed terminal KO or guard");
      if (winnerSlot === 1) check(pose.motion === (phase === "signature" ? "hitstun" : "idle"), "scene pose lost to terminal combat state");
      const bounds = m.getPitPersonalFighterBounds(bank, actor, frame, floor, a, bare), rotation = scene.rotation[0];
      const lift = m.pitFinisherRotationLiftV80(bounds, actor.x, floor - actor.y, rotation);
      const supportError = Math.max(...[bounds.x, bounds.x + bounds.width].flatMap(x => [bounds.y, bounds.y + bounds.height]
        .map(y => (x - actor.x) * Math.sin(rotation) + (y - floor + actor.y) * Math.cos(rotation) - lift)));
      check(supportError <= 1e-8, "personal conclusion rotation crossed the arena floor");
      function conclusionCanvas(appearance) {
        const c = canvas(), context = c.getContext("2d"); context.translate(180, 370); context.scale(2.4, 2.4); context.translate(-actor.x, -floor);
        let personalDraws = 0;
        check(m.drawPitFinisherActorsV80(context, combat, view, null, false, undefined, null, null, {
          appliesTo: fighter => fighter.slot === 0,
          bounds: (fighter, tick, ground) => m.getPitPersonalFighterBounds(bank, m.pitPersonalFinisherActorV147(fighter), tick, ground, appearance, bare),
          draw: (ctx, fighter, tick, ground) => {
            personalDraws++; return m.drawPitPersonalFighterV147(ctx, bank, m.pitPersonalFinisherActorV147(fighter), tick, ground, appearance, { loadout: bare });
          },
        }), "conclusion renderer refused scene");
        check(personalDraws === 1, "conclusion replaced the personal actor"); return c;
      }
      const original = conclusionCanvas({ ...a, chromaticsV113: undefined }), colored = conclusionCanvas(a), delta = compare(original, colored);
      check(delta.changedColorPixels > 50 && delta.changedAlphaPixels === 0, "conclusion lost personal pigments or source alpha");
      check(m.serializePitCombat(combat) === before, "conclusion altered terminal combat state");
      conclusions.push({ winnerSlot, phase, motion: pose.motion, rotation, supportError, pigmentDelta: delta, simulationUnchanged: true });
      show(colored, "Conclusion · " + (winnerSlot === 0 ? "vainqueur" : "vaincu") + " personnel · " + phase);
    }
    const warm = canvas(), context = warm.getContext("2d");
    m.drawPitPersonalFighterV147(context, bank, state.fighters[0], 10, 360, a, { loadout: bare });
    const timings = [];
    for (let frame = 0; frame < 60; frame++) { const started = performance.now(); context.clearRect(0, 0, warm.width, warm.height);
      m.drawPitPersonalFighterV147(context, bank, state.fighters[0], frame, 360, a, { loadout: bare }); timings.push(performance.now() - started); }
    timings.sort((a, b) => a - b);
    check(m.serializePitCombat(state) === unchanged, "renderer altered combat state");
    return { outcomes, geometry, conclusions, performance: { frames: timings.length, medianMs: timings[30], p95Ms: timings[57], maxMs: timings.at(-1) }, simulationUnchanged: true };
  });
  results.push({ name: "Decoded native/variant pixels, materials, local originals, patterns and ground support", status: "pass", evidence: pixels });
  console.log("PASS native and modular personal pixels");
  await page.screenshot({ path: resolve(out, "pit-personal-pixels.png"), fullPage: true });
  if (!process.argv.includes("--pixels-only")) {
    await page.goto(origin + "/?live=1");
    await page.locator("[data-pit-personal-slot-v147]").click();
    await page.waitForFunction(() => document.querySelector('[data-pit-personal-fighter-v147="true"]')
      && !document.querySelector('[data-pit-personal-art-status]'));
    await page.locator("[data-pit-selection-confirm]").click();
    await page.locator("[data-pit-selection-confirm]").click();
    await page.waitForFunction(() => !document.querySelector("[data-pit-selection-confirm]")?.disabled
      || [...document.querySelectorAll("button")].some(button => button.textContent.includes("Réessayer les plans du combat")));
    const coldCheckoutRetry = page.getByRole("button", { name: "Réessayer les plans du combat" });
    const retriedColdAssets = await coldCheckoutRetry.count() > 0;
    if (retriedColdAssets) await coldCheckoutRetry.click();
    await page.locator("[data-pit-selection-confirm]").click({ timeout: 60000 });
    await page.waitForFunction(() => document.querySelector("canvas[data-pit-personal-fighter-v147='campaign-rig-tinted']")
      && !document.querySelector("[data-pit-match-loading]"), undefined, { timeout: 60000 });
    const live = await page.locator("canvas[data-pit-personal-fighter-v147]").evaluate(canvas => ({
      variant: canvas.dataset.pitPersonalVariantV147, missing: canvas.dataset.pitPersonalMissingV147,
      frame: canvas.dataset.pitSimulationFrameV109, status: canvas.dataset.pitPersonalFighterV147,
    }));
    assert.equal(live.variant, "series03-black-panther-horned-leader"); assert.equal(live.missing, "[]");
    await page.screenshot({ path: resolve(out, "pit-personal-live.png"), fullPage: true });
    results.push({ name: "Actual Pit selection loads the campaign parts and launches the personal combat renderer", status: "pass", evidence: { ...live, retriedColdAssets } });
    console.log("PASS production Pit selection and combat");
    await page.waitForFunction(() => Number(document.querySelector("canvas[data-pit-personal-fighter-v147]")?.dataset.pitSimulationFrameV109) > 10);
    await page.locator("[data-qa-variant]").selectOption("series03-ivory-mask-red-slits");
    await page.waitForFunction(() => document.querySelector("canvas[data-pit-personal-variant-v147='series03-ivory-mask-red-slits']")
      ?.dataset.pitPersonalFighterV147 === "campaign-rig-tinted" && !document.querySelector("[data-pit-match-loading]"));
    results.push({ name: "Changing the campaign appearance during a live duel replaces the complete selected bank", status: "pass" });
    console.log("PASS changing personal appearance during combat");
    const failing = await page.evaluate(() => {
      // The last variant whose front hand is a file of its own: an atlas shared by every piece (Skinner) cannot lose one part.
      const m = window.pitQa, hand = variant => m.userHunterVariantParts({ userVariant: { variantId: variant.id, partOverrides: {} } })
        .find(part => part.slot === "hand-front" && !part.sourceRect && part.src.startsWith("/assets/user-variants/"));
      const variant = m.USER_HUNTER_VARIANTS.findLast(hand), part = hand(variant);
      return { variantId: variant.id, partId: part.id, src: part.src };
    });
    let failedRequests = 0;
    const rejectPart = async route => {
      if (new URL(route.request().url()).pathname === failing.src) { failedRequests++; await route.abort("failed"); }
      else await route.continue();
    };
    await page.route("**/assets/user-variants/**", rejectPart);
    await page.locator("[data-qa-variant]").selectOption(failing.variantId);
    await page.locator("[data-pit-personal-art-retry]").waitFor();
    const frozenFrame = await page.locator("canvas[data-pit-personal-fighter-v147]").getAttribute("data-pit-simulation-frame-v109");
    await page.evaluate(() => new Promise(resolve => {
      let frames = 0; const next = () => ++frames >= 12 ? resolve() : requestAnimationFrame(next); requestAnimationFrame(next);
    }));
    assert.equal(await page.locator("canvas[data-pit-personal-fighter-v147]").getAttribute("data-pit-simulation-frame-v109"), frozenFrame);
    assert.equal(failedRequests, 1, "the failure must not create an automatic request loop");
    const announced = await page.locator("[data-pit-match-loading]").innerText();
    assert.match(announced, /APPARENCE PERSONNELLE INDISPONIBLE/);
    await page.screenshot({ path: resolve(out, "pit-personal-missing-piece.png"), fullPage: true });
    await page.unroute("**/assets/user-variants/**", rejectPart);
    await page.locator("[data-pit-personal-art-retry]").click();
    await page.waitForFunction(id => document.querySelector("canvas[data-pit-personal-fighter-v147]")?.dataset.pitPersonalVariantV147 === id
      && document.querySelector("canvas[data-pit-personal-fighter-v147]")?.dataset.pitPersonalFighterV147 === "campaign-rig-tinted"
      && !document.querySelector("[data-pit-match-loading]"), failing.variantId);
    await page.waitForFunction(frame => Number(document.querySelector("canvas[data-pit-personal-fighter-v147]")?.dataset.pitSimulationFrameV109) > Number(frame), frozenFrame);
    await page.screenshot({ path: resolve(out, "pit-personal-recovered.png"), fullPage: true });
    results.push({ name: "A missing selected part pauses the real duel, keeps the selection and retries once on request", status: "pass",
      evidence: { ...failing, failedRequests, frozenFrame, recovered: true, resumed: true } });
    console.log("PASS missing part, atomic pause and explicit recovery");
  }
  assert.deepEqual(errors, []);
} catch (error) {
  failure = error;
  const state = page ? await page.evaluate(() => ({ stage: document.querySelector("[data-pit-stage-preview]")?.outerHTML,
    status: [...document.querySelectorAll('[role="status"]')].map(element => element.textContent),
    root: document.querySelector('[data-pit-selection-immersive]')?.outerHTML.slice(0, 1000),
  })).catch(() => null) : null;
  if (page) await page.screenshot({ path: resolve(out, "failure.png"), fullPage: true }).catch(() => {});
  results.push({ name: "Run", status: "fail", error: String(error), state });
}
finally {
  const sources = Object.fromEntries(Object.keys(built.metafile.inputs).filter(path => !path.includes("node_modules") && existsSync(path))
    .map(path => [path, sha(readFileSync(path))]));
  sources["scripts/qa-pit-personal-appearance.mjs"] = sha(readFileSync("scripts/qa-pit-personal-appearance.mjs"));
  const report = { status: failure ? "fail" : "pass", scope: "Technical browser/pixel proof of selected geometry and cosmetics; no artistic or canonical certification.",
    browser: browser?.version(), checkedAt: new Date().toISOString(), results, errors, warnings, missingAssets: [...missing], sources, assets: Object.fromEntries(served) };
  await writeFile(resolve(out, "pit-personal-appearance.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close(); await new Promise(resolveClosed => server.close(resolveClosed));
}
if (failure) throw failure;
console.log(JSON.stringify({ status: "pass", scenarios: results.length, report: resolve(out, "pit-personal-appearance.json") }));

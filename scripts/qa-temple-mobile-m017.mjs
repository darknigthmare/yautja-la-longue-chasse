import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
import { thresholdsCampaignRoute } from "../tests/helpers/solo-v69-played-route.mjs";
import { formationCampaignRoute } from "../tests/helpers/solo-v90-played-route.mjs";
import { stamp, templeInput, thresholdsTemple } from "../tests/helpers/solo-v70-played-route.mjs";

const runtime = homeworldSceneSsrV78();
const { SAVE_STORAGE_KEY, parseSaveImport, exportSave } = runtime.load("app/game/save.ts");
const { getChronicleRank } = runtime.load("app/game/systems/clanChronicle.ts");
const earlier = thresholdsCampaignRoute().save;
const withTriad = { ...earlier, prologue: { ...earlier.prologue, templeTriadFirstM017: true } };
const prerequisites = formationCampaignRoute({ origin: withTriad, stop: "observe" }).save;
const seed = thresholdsTemple.startSoloV70Campaign(prerequisites, stamp);
assert.ok(seed);
assert.equal(seed.soloV70.receipts.length, 0);
seed.settings.masterVolume = 0;
assert.ok(parseSaveImport(exportSave(seed)).save);
const output = resolve(process.env.M017_TOUCH_OUTPUT ?? "outputs/qa-temple-mobile-m017");
const viewport = { width: 393, height: 852 };
const report = {
  source: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  admission: "Legacy rite order with a prepared triad. V90 pauses at observe before V70. The same save starts with no Temple receipts.",
  input: "Chromium mobile emulation with real touch contacts from DevTools Protocol.",
  viewport, checks: [], pageErrors: [], passed: false,
};
await mkdir(output, { recursive: true });
let server, browser, page;
try {
  server = await createServer({ configFile: resolve("desktop/vite.config.ts"),
    server: { host: "127.0.0.1", port: 4218, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.addInitScript(({ key, snapshot }) => {
    if (sessionStorage.getItem("temple-mobile-qa")) return;
    sessionStorage.setItem("temple-mobile-qa", "1");
    localStorage.setItem(key, JSON.stringify(snapshot));
  }, { key: SAVE_STORAGE_KEY, snapshot: seed });
  page = await context.newPage();
  page.on("pageerror", err => report.pageErrors.push(err.message));
  const scene = page.locator("[data-solo-v70]");
  const canvas = scene.locator("canvas[data-solo-assets=true]");
  const read = () => canvas.evaluate(el => JSON.parse(el.dataset.soloState));
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_STORAGE_KEY);
  const shot = name => page.screenshot({ path: resolve(output, name + ".png"), animations: "disabled" });
  const channel = await context.newCDPSession(page);
  const held = new Set();
  async function apply(controls) {
    if (controls.length === held.size && controls.every(key => held.has(key))) return;
    if (held.size) await channel.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    held.clear();
    if (!controls.length) return;
    const points = [];
    for (const [index, key] of controls.entries()) {
      const button = scene.locator('[data-solo-action="' + key + '"]');
      assert(await button.isEnabled(), key + " is not available on the touch panel");
      const box = await button.boundingBox();
      assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width + 0.5 &&
        box.y + box.height <= viewport.height + 0.5, "Touch target outside the screen: " + key);
      points.push({ x: box.x + box.width / 2, y: box.y + box.height / 2, id: index });
    }
    await channel.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points });
    controls.forEach(key => held.add(key));
  }
  async function boot() {
    await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
    const campaign = page.locator('[data-menu-section="campaign"]');
    if (await campaign.isVisible()) await campaign.tap();
    await page.locator('[data-menu-action="continue"]').tap();
    await canvas.waitFor({ timeout: 90000 });
    await scene.locator('[data-solo-action="right"]').waitFor();
  }

  await page.clock.install();
  await page.goto("http://127.0.0.1:4218");
  await boot();
  assert.equal(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), true);
  assert.equal((await saved()).soloV70.receipts.length, 0);
  const physicalFrame = s => ({
    phase: s.phase, room: s.room, roomEnteredAt: s.roomEnteredAt, tick: s.tick, attempts: s.attempts, x: s.player.x, y: s.player.y,
    walked: s.walked, health: s.health, drone: s.drone.mode, age: s.drone.age,
  });
  const initial = await saved();
  assert.equal(getChronicleRank(initial.prologue.chronicle), "young-blood");
  assert.equal(initial.soloV90.checkpoint.phase, "observe");
  assert.equal(initial.soloV70.checkpoint.visited.length, 15);
  report.valveSamples = 0;
  report.rooms = [];
  report.actors = [];
  let previous = null;
  let lastPhase = "";

  async function driveUntil(label, reached, limit) {
    for (let index = 0; index < limit; index++) {
      let state = await read();
      if (state.phase !== lastPhase) {
        await apply([]);
        await page.clock.runFor(90);
        state = await read();
        lastPhase = state.phase;
        report.checks.push({ phase: state.phase, room: state.room, tick: state.tick });
      }
      const frame = physicalFrame(state);
      if ((frame.room === 7 || frame.room === 8) && ["drone", "quarantine"].includes(frame.phase)) {
        const modes = await scene.getAttribute("data-temple-actors-m017");
        if (modes && await scene.locator("[data-temple-actors-status]").isVisible() &&
            !report.actors.some(a => a.room === frame.room && a.modes === modes)) {
          report.actors.push({ room: frame.room, tick: frame.tick, modes });
        }
      }
      if (previous && frame.room === 8 && previous.room === 8 && frame.phase === "drone" &&
          frame.attempts === previous.attempts && frame.tick > previous.tick) {
        const budget = (frame.tick - previous.tick) * 3.5 + 0.1;
        assert(Math.abs(frame.x - previous.x) <= budget && frame.walked - previous.walked <= budget,
          "The chamber must not push a hunter through a platform edge " + JSON.stringify({ previous, frame }));
        report.valveSamples++;
      }
      if (previous?.room !== state.room) report.rooms.push(state.room);
      previous = frame;
      const alert = scene.getByRole("alert");
      if (await alert.isVisible()) {
        report.refusal = { stored: physicalFrame((await saved()).soloV70.checkpoint), displayed: frame };
        throw Error(await alert.innerText());
      }
      if (reached(state)) {
        await apply([]);
        await page.clock.runFor(150);
        return;
      }

      // Walk back through the ground-level service doors. Start the hold
      // before reaching each door and release everything at the next room.
      const returning = state.phase === "return" && state.depthsM017.huntThreshold && state.room > 0;
      const action = returning && state.inputArmed
        ? { move: state.player.x > 100 ? -1 : 0, interact: state.player.x < 160 }
        : templeInput({ ...state, previousJump: held.has("jump"),
            previousInteract: held.has("interact"), previousCommand: held.has("blade") });
      const next = [];
      if (action.move) next.push(action.move > 0 ? "right" : "left");
      if (action.jump) next.push("jump");
      if (action.command) next.push("blade");
      if (action.interact) next.push("interact");
      await apply(next);
      const nearTarget = action.move && state.phase !== "drone" &&
        Math.abs(thresholdsTemple.soloV70Objective(state).targetX - state.player.x) < 43;
      const fine = nearTarget || state.phase === "signs" && !state.signs && state.scan >= 20;
      await page.clock.runFor(returning && state.player.x > 240 ? 250 : fine ? 16 : 50);
    }
    throw Error("Did not reach " + label + " from " + JSON.stringify(await read()));
  }

  function verifySave(snapshot, count) {
    const imported = parseSaveImport(exportSave(snapshot));
    assert.ok(imported.save, imported.failure);
    const save = imported.save;
    assert.equal(save.createdAt, initial.createdAt);
    assert.deepEqual(save.prologue.chronicle, initial.prologue.chronicle);
    assert.equal(getChronicleRank(save.prologue.chronicle), "young-blood");
    assert.deepEqual(save.quatzaRij, initial.quatzaRij);
    assert.deepEqual(save.bloodedTempleV174, initial.bloodedTempleV174);
    const { receipts, checkpoint } = save.soloV70;
    assert.equal(receipts.length, count);
    assert.deepEqual(receipts.map(r => r.id), thresholdsTemple.SOLO_V70_PROOFS.slice(0, count));
    assert.deepEqual(receipts, thresholdsTemple.soloV70Receipts(checkpoint));
    assert.deepEqual(receipts, snapshot.soloV70.receipts);
    return save;
  }

  async function resumeAt(name, expectedAdmission) {
    const before = verifySave(await saved(), 12);
    assert.deepEqual(before.soloV90, initial.soloV90);
    assert.deepEqual(thresholdsTemple.soloV70HuntAdmissionM017(before), { kind: "waiting", evidence: expectedAdmission });
    const checkpoint = before.soloV70.checkpoint;
    assert.equal(checkpoint.phase, "return");
    assert.deepEqual((await read()).depthsM017, checkpoint.depthsM017);
    await shot(name);
    await page.reload();
    await boot();
    const resumed = await read();
    assert.equal(resumed.room, checkpoint.room);
    assert.deepEqual(resumed.riteAdmission, checkpoint.riteAdmission);
    assert.deepEqual(resumed.depthsM017, checkpoint.depthsM017);
    const after = verifySave(await saved(), 12);
    assert.deepEqual(after.soloV70.receipts, before.soloV70.receipts);
    assert.deepEqual(after.soloV70.checkpoint.depthsM017, checkpoint.depthsM017);
    assert.deepEqual(after.soloV90, initial.soloV90);
    await shot(name + "-reprise");
    return checkpoint;
  }

  await driveUntil("Vanne", s => s.riteAdmission?.threshold, 5200);
  assert(report.valveSamples > 0, "Observe the chamber between consecutive input samples.");
  const valve = await resumeAt("01-vanne-de-quarantaine", "threshold");
  report.proof = valve.riteAdmission;
  assert.equal(valve.room, 8);
  assert.equal(report.proof.sealedEnergy.positions.length, 3);
  assert.equal(report.proof.threshold.positions.length, 3);
  assert.equal(valve.depthsM017.huntThreshold, null);
  assert.equal(valve.visited.filter(Boolean).length, 9);

  await driveUntil("Saar carried", s => {
    const rescue = s.depthsM017.extension.rescue;
    return rescue.pickedUp && !rescue.delivered && s.player.x > 415;
  }, 3000);
  // Pause writes the exact carrying position, including the distance already walked.
  await scene.getByRole("button", { name: "Pause", exact: true }).tap();
  const carried = await resumeAt("02-portage", "threshold");
  assert.equal(carried.room, 14);
  assert.equal((await read()).player.x, carried.player.x);
  assert.equal(carried.companions[0].x, thresholdsTemple.soloV70SaarCarryX(carried.player.x));
  assert.equal(carried.depthsM017.extension.rescue.delivered, null);
  assert.equal(carried.depthsM017.extension.purgeStartedAt, null);
  report.carryX = carried.player.x;

  await driveUntil("hunt threshold", s => s.depthsM017.huntThreshold, 900);
  const target = thresholdsTemple.SOLO_V70_FINAL_THRESHOLD_M017;
  const deep = await resumeAt("03-seuil-de-chasse", "report");
  assert.equal(deep.room, target.room);
  assert.equal(deep.visited.filter(Boolean).length, 15);
  assert.deepEqual(deep.riteAdmission, report.proof);
  const { relay, extension, huntThreshold } = deep.depthsM017;
  const { observations, gallery, royal, rescue, purgeStartedAt } = extension;
  assert.deepEqual(Object.keys(observations), thresholdsTemple.SOLO_V70_DEPTH_POSTS_M017.map(post => post.id));
  const times = [report.proof.threshold.tick, relay.tick, observations["eggs-observed"].tick, gallery.openedAt,
    gallery.screened.tick, observations["resin-anchor"].tick, observations["containment-screen"].tick,
    royal.startedAt, royal.evade.tick, observations["royal-lock"].tick, rescue.pickedUp.tick, rescue.delivered.tick,
    purgeStartedAt, observations["vent-purge"].tick, huntThreshold.tick];
  assert(times.every((tick, i) => Number.isSafeInteger(tick) && (!i || tick > times[i - 1])));
  assert.equal(huntThreshold.configuration, 3);
  assert(Math.abs(huntThreshold.positions[0] - target.x) < 38);
  assert(huntThreshold.positions.slice(1).every(x => Math.abs(x - huntThreshold.positions[0]) < 185));
  assert(huntThreshold.tick >= observations["vent-purge"].tick + target.holdTicks);
  assert.equal(await scene.getAttribute("data-temple-hunt-threshold"), "triad-confirmed");
  report.depths = deep.depthsM017;

  await driveUntil("veteran", s => s.phase === "debrief", 1000);
  const returned = verifySave(await saved(), 13);
  assert.equal(returned.soloV70.checkpoint.room, 0);
  assert.equal(returned.soloV70.checkpoint.doorCrossings, 28);
  assert.deepEqual(report.rooms, [...Array.from({ length: 15 }, (_, i) => i), ...Array.from({ length: 14 }, (_, i) => 13 - i)]);
  assert.deepEqual(returned.soloV70.checkpoint.depthsM017, report.depths);
  await shot("04-retour-au-veteran");
  await driveUntil("mentor report", s => s.phase === "recognition", 120);
  const presented = verifySave(await saved(), 14);
  assert.equal(thresholdsTemple.soloV70AllowsTriadHuntM017(presented), false);
  await driveUntil("opening attestation", s => s.phase === "complete", 240);
  const dialog = scene.getByRole("dialog", { name: "Évaluation terminée" });
  await dialog.waitFor();
  const completed = verifySave(await saved(), 15);
  assert.equal(completed.soloV70.status, "completed");
  assert.deepEqual(completed.soloV90, initial.soloV90);
  assert.deepEqual(completed.soloV70.checkpoint.depthsM017, report.depths);
  assert.deepEqual(thresholdsTemple.soloV70HuntAdmissionM017(completed), {
    kind: "ready", sectors: 15, threshold: "depths",
  });
  const summary = await dialog.innerText();
  assert.match(summary, /15 secteurs et de 3 configurations/);
  assert.match(summary, /Le rang reste Young Blood/);
  report.findings = await dialog.locator("[data-temple-report] li").allTextContents();
  for (const phrase of ["Volet", "Éclosion", "Résine", "Grille", "reine captive", "Saar porté", "sas purgée", "seuil de chasse"]) {
    assert(report.findings.some(line => line.includes(phrase)), "Missing report evidence: " + phrase);
  }
  report.receipts = completed.soloV70.receipts.map(receipt => receipt.id);
  await shot("05-ouverture-attestee");

  await dialog.getByRole("button", { name: "Reprendre l’exercice de triade" }).tap();
  const formation = page.locator('[data-solo-v90] canvas[data-solo-assets="true"]');
  await formation.waitFor({ timeout: 90000 });
  assert.equal(await formation.getAttribute("data-solo-phase"), "observe");
  assert.equal(await page.locator("[data-solo-v90-enter-temple]").count(), 0);
  const resumed = verifySave(await saved(), 15);
  assert.deepEqual(resumed.soloV70.receipts, completed.soloV70.receipts);
  assert.deepEqual(resumed.soloV90.receipts, initial.soloV90.receipts);
  report.returnPhase = resumed.soloV90.checkpoint.phase;
  assert.equal(report.returnPhase, "observe");
  await shot("06-reprise-de-la-triade");
  assert.deepEqual(report.pageErrors, []);
  for (const room of [7, 8]) assert(report.actors.some(a => a.room === room), "Rampants absents en salle " + room);
  assert(report.actors.some(a => /:(alert|stalk|windup|strike|recover|flee|dead):/.test(a.modes)), "Aucune réaction du groupe");
  assert.deepEqual(resumed.soloV70.checkpoint.depthsM017, completed.soloV70.checkpoint.depthsM017);
  report.passed = true;
} catch (err) {
  report.failure = String(err.stack ?? err);
  if (page) {
    report.view = await page.locator("body").innerText().then(s => s.slice(0, 1600)).catch(() => "");
    await page.screenshot({ path: resolve(output, "failure.png") }).catch(() => {});
  }
  throw err;
} finally {
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("M017_TOUCH", JSON.stringify(report));
  await browser?.close();
  await server?.close();
}

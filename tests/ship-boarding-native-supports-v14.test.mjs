import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// The real Canvas, save reducers and native validators share one realm. No
// ownership checker, world geometry, resource counter or snapshot is stubbed.
const canvasUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(canvasUrl, "utf8");
const built = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, resultFor, persistencePayloadFor, captureCheckpoint, serializeActiveHuntCheckpoint,
  deserializeActiveHuntCheckpoint, restoreCheckpoint, issueHuntScoutCommandV1, updateReconDrone, updatePlayerWeaponMechanics,
  activateGearSlot, updateFieldGadgetsV1, damageEnemy, playerWeapon, updateLaserMines, recoverPlayerLaserMine, stepGame };
export * from "./systems/shipBoardingNativeResumeV14";
export * from "./systems/shipBoardingLayoutV14";
export * from "./systems/shipBoardingSupportCampaignV14";
export * from "./systems/laserMineNetwork";
export { createShipBoardingV1 } from "./systems/shipBoardingV1";
export { createTrackMark } from "./systems/huntSystems";
export { damageHuntScoutV1 } from "./systems/huntScoutV1";
export { createHoundFieldV147 } from "./systems/huntingHoundsV147";
export { defaultSave, normalizeSave, unlockContent } from "./save";
export { equipProducedArsenal, selectedProducedArsenal, PRODUCED_ARSENAL } from "./producedArsenal";
export { requestWeaponMechanismFire, resolveWeaponModelGameplay } from "./systems/weaponModelGameplay";
export { laserMineWorldFor, nativeLaserMineAsset } from "./laserMineRendering";
export const json=text=>JSON.parse(text);
`, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", loader: { ".module.css": "empty" },
  external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
  plugins: [{ name: "expose-real-native-guards", setup(build) {
    build.onLoad({ filter: /[/\\]shipBoardingNativeResumeV14\.ts$/ }, async args => ({
      contents: await readFile(args.path, "utf8") + "\nexport { nativeMineHistoryAdvancesV14, validNativeMinePickupV14 };", loader: "ts" }));
  } }, { name: "expose-real-earned-unlocks", setup(build) {
    build.onLoad({ filter: /[/\\]app[/\\]game[/\\]save\.ts$/ }, async args => ({
      contents: await readFile(args.path, "utf8") + "\nexport { unlockContent };", loader: "ts" }));
  } }],
});
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = mod.exports;
const owner = "2026-12-08T10:00:00.000Z";
const plain = value => r.json(JSON.stringify(value));
const contact = plain({ tripId: "voyage-v159-4", contactId: "barge-supports", routeId: "route-oseris-cinder", atLeg: 2,
  shipClassId: "barge-ecorcheuse", seed: 5, direction: "attack", stance: "passant", shipName: "Barge de test" });

function fixture({ model, fieldGear = false, deep = true, persistent = false, crew = false, technicalWeaponIds } = {}) {
  // An earned campaign record enters the actual unlock reducer. Equipping the
  // selected authored model still has to pass its real ownership/capacity gate.
  let campaign = r.defaultSave(owner);
  campaign.profile.honor = 650;
  for (const id of ["jungle-vey", "ice-cryostalker"]) Object.assign(campaign.missionProgress[id], {
    status: "completed", attempts: 1, completions: 1, bestScore: 80, bestDifficultyId: "hunter" });
  campaign.inventory = r.unlockContent(campaign, campaign.profile.honor, campaign.missionProgress);
  campaign = r.normalizeSave(campaign);
  for (const id of [...(model ? [model] : []), ...(fieldGear ? ["wolf-cleaner", "wolf-trace-syringe"] : [])]) {
    const equipped = r.equipProducedArsenal(campaign, id);
    assert.equal(equipped.ok, true, `${id}: ${equipped.failure}`);
    campaign = equipped.save;
  }
  const request = plain({ direction: "attack", shipClassId: contact.shipClassId, seed: contact.seed, approach: "stealth" });
  const authored = deep ? r.createIntegratedShipBoardingV14(request) : r.createShipBoardingV1(request);
  assert.equal(authored.errors.length, 0);
  const departure = persistent ? r.prepareBoardingSupportDepartureV14(campaign, contact) : null;
  if (departure) assert.equal(departure.ok, true, departure.message);
  const configuration = plain({ loadout: campaign.loadout, inventory: campaign.inventory,
    appearance: campaign.appearance, difficulty: "hunter", ...(departure?.configuration ?? {}) });
  // Prepared mechanisms may use a technical loadout below, while their real
  // campaign ownership remains closed. Construct both stock and its capacity
  // through makeGameState instead of keeping limits from a different weapon.
  if (technicalWeaponIds) configuration.loadout.weaponIds = plain(technicalWeaponIds);
  const state = r.makeGameState(authored.mission, configuration.loadout, configuration.inventory, configuration.difficulty,
    configuration.appearance, false, false, authored.encounterRun, undefined,
    crew ? plain({ version: 1, method: "ship", team: "triad", memberIds: ["karhek", "saketh"] }) : undefined,
    `boarding-v6:${contact.tripId}:${contact.contactId}`, undefined, authored.level, undefined, authored.captivesV10,
    undefined, configuration.supportSortieV2, configuration.fieldSupplyFlightV3);
  state.nativeBoardingV13 = true;
  return { campaign, configuration, state, authored };
}
function snapshot(f) {
  const payload = r.persistencePayloadFor(f.state);
  assert.ok(payload, "living native boarding has a real checkpoint");
  const saved = r.captureShipBoardingNativeResumeV14(owner, contact, "stealth", f.configuration, null, payload);
  assert.ok(saved, "native V14 inspector accepts the real checkpoint");
  return saved;
}
function changed(saved, mutate) {
  const copy = plain(saved);
  mutate(copy.nativeV14.snapshot.checkpoint, copy);
  let hash = 2_166_136_261;
  const serialized = JSON.stringify(copy.nativeV14.snapshot.checkpoint);
  for (let i = 0; i < serialized.length; i++) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16_777_619);
  copy.nativeV14.snapshot.checksum = (hash >>> 0).toString(36);
  return plain(copy);
}
function restore(f, saved) {
  const decoded = r.deserializeActiveHuntCheckpoint(plain(saved.nativeV14.snapshot), f.authored.level);
  assert.ok(decoded, "real Canvas decoder accepts the authored boarding binding");
  f.state = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(f.state.paused, true);
  return f.state;
}
function tickScout(f, seconds) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) {
    if (!f.state.paused) { f.state.elapsed += 1 / 60; f.state.huntRites.elapsed = f.state.elapsed; }
    r.updatePlayerWeaponMechanics(f.state, f.configuration.loadout, f.configuration.appearance, 1 / 60);
    if (!f.state.paused) f.state.player.weaponCooldown = Math.max(0, f.state.player.weaponCooldown - 1 / 60);
  }
}
function scout(f) { return f.state.player.weaponMechanics.scoutsV1[r.selectedProducedArsenal(f.configuration.appearance, "recon-drone").id]; }
function command(f, type) {
  r.issueHuntScoutCommandV1(f.state, f.authored.mission, f.configuration.loadout, f.configuration.inventory,
    f.configuration.appearance, plain({ kind: r.selectedProducedArsenal(f.configuration.appearance, "recon-drone").id, command: { type } }));
}

test("the real stepGame advances a native triad and preserves the capped earned companion damage", () => {
  const strike = ({ pledged = false, mastery = 0, cooperation = 0 } = {}) => {
    const f = fixture({ crew: true }), { state } = f;
    assert.equal(state.insertion.companions.map(member => member.id).join(","), "karhek,saketh");
    assert.equal(state.insertion.plan.team, "triad");
    const member = state.insertion.companions.find(entry => entry.id === "karhek");
    const partner = state.insertion.companions.find(entry => entry.id === "saketh");
    const target = state.enemies.find(enemy => !enemy.boss);
    assert.ok(member && partner && target);
    // A declared close-combat encounter places the real native actors around
    // an authored hostile. No damage callback, companion FSM or AI is mocked.
    Object.assign(member, { x: target.x - 80, y: target.y + target.height - member.height,
      velocityX: 0, velocityY: 0, grounded: true, order: "hold", attackCooldown: 0 });
    Object.assign(state.player, { x: member.x - 160, y: member.y,
      velocityX: 0, velocityY: 0, grounded: true });
    Object.assign(partner, { x: member.x - 280, y: member.y,
      velocityX: 0, velocityY: 0, grounded: true, order: "hold", attackCooldown: 60 });
    target.active = true;
    target.attackCooldown = 60;
    const brain = state.aiBrains[target.id];
    assert.ok(brain, "the encounter retains its real native AI brain");
    brain.mode = "engage";
    brain.lostContactSeconds = 0;
    const initialHealth = target.health;
    const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
      previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
      gamepadDialogActions: [], pointerScreen: null };
    r.stepGame(state, f.authored.mission, f.configuration.loadout, f.configuration.inventory,
      f.configuration.appearance, f.configuration.difficulty, input, 1 / 60,
      () => assert.fail("one companion strike must not terminate the boarding"),
      new Set(pledged ? [member.id] : []),
      plain({ [member.id]: { damageBonus: mastery, attackCooldownMultiplier: 1 } }),
      plain({}), new Map([[member.id, cooperation]]));
    assert.ok(state.elapsed > 0, "the wrapper actually ran the native simulation");
    assert.ok(member.attackCooldown > 0, "Karhek physically struck the hostile");
    assert.equal(partner.attackFlash, 0, "Saketh remains present without adding a second strike");
    assert.equal(state.insertion.companions.length, 2);
    return initialHealth - target.health;
  };
  assert.equal(strike(), 9);
  assert.equal(strike({ cooperation: 3 }), 12, "the wrapper forwards earned cooperation to combat");
  assert.equal(strike({ mastery: 4 }), 13, "the wrapper forwards field mastery to combat");
  assert.equal(strike({ pledged: true, mastery: 4, cooperation: 3 }), 15,
    "field and loyalty mastery use the better earned bonus; the pledge adds two, capped at six total");
});

test("deep authored boarding and historical simple layout both survive the real decoder without changing binding", () => {
  const deep = fixture(), old = fixture({ deep: false });
  assert.ok(deep.authored.interior);
  const deepSaved = snapshot(deep), oldSaved = snapshot(old);
  assert.notDeepEqual(plain(deepSaved.nativeV14.snapshot.checkpoint.customLevelV1), plain(oldSaved.nativeV14.snapshot.checkpoint.customLevelV1));
  restore(deep, deepSaved); restore(old, oldSaved);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(oldSaved, deepSaved), false, "one valid layout may never replace another mid-boarding");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(deepSaved, oldSaved), false);
});

test("native Falconer consumes battery, preserves injury and pause/reload, and cannot refill or disappear", () => {
  const f = fixture({ model: "falconer-drone" }), initial = snapshot(f);
  command(f, "deploy"); assert.equal(scout(f).deploymentSerial, 1);
  tickScout(f, 2);
  f.state.player.weaponMechanics.scoutsV1["falconer-drone"] = r.damageHuntScoutV1(scout(f), 4).state;
  const flown = snapshot(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(initial, flown), true);
  const before = plain(scout(f));
  restore(f, flown); tickScout(f, 2);
  assert.deepEqual(plain(scout(f)), before, "paused simulation does not recharge, age observations or heal");
  assert.deepEqual(plain(snapshot(f)), plain(flown));
  for (const mutate of [cp => { cp.player.weaponMechanics.scoutsV1["falconer-drone"].resource = 1; },
    cp => { cp.player.weaponMechanics.scoutsV1["falconer-drone"].health = 35; },
    cp => { delete cp.player.weaponMechanics.scoutsV1; }])
    assert.equal(r.boardingNativeResumeCanAdvanceV14(flown, changed(flown, mutate)), false);
  f.state.paused = false; command(f, "recall"); tickScout(f, 3);
  assert.equal(scout(f).phase, "docked");
  const returned = snapshot(f), battery = scout(f).resource;
  tickScout(f, 1); assert.equal(scout(f).resource, battery);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(flown, returned), true);
});

test("the Witch may replace a spent native drone only by consuming the remaining deployment charge", () => {
  const f = fixture({ model: "witch-scout-drone-phg" });
  command(f, "deploy"); tickScout(f, 2);
  const first = snapshot(f);
  command(f, "recall"); assert.equal(scout(f).phase, "spent");
  tickScout(f, 6); command(f, "deploy");
  assert.equal(scout(f).deploymentSerial, 2); assert.equal(scout(f).charges, 0);
  const replaced = snapshot(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(first, replaced), true, "real paid replacement may reset its own battery");
  const free = changed(replaced, cp => { cp.player.weaponMechanics.scoutsV1["witch-scout-drone-phg"].charges = 1; });
  assert.equal(r.inspectShipBoardingNativeResumeV14(free, owner).status, "invalid-save");
  assert.equal(r.boardingNativeResumeCanAdvanceV14(replaced, free), false);
  restore(f, replaced); assert.equal(scout(f).charges, 0);
});

test("the original bird recovers only endurance actually restored by native perched simulation", () => {
  const f = fixture({ model: "clan-wing-scout-original" });
  command(f, "deploy"); tickScout(f, 2); command(f, "recall");
  for (let i = 0; i < 300 && scout(f).phase !== "docked"; i++) tickScout(f, 1 / 60);
  assert.equal(scout(f).phase, "docked");
  const before = snapshot(f), oldResource = scout(f).resource;
  tickScout(f, 1);
  assert.ok(scout(f).resource > oldResource);
  assert.ok(scout(f).restedResourceV1 > 0);
  const rested = snapshot(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(before, rested), true);
  const unsupported = changed(rested, cp => {
    cp.player.weaponMechanics.scoutsV1["clan-wing-scout-original"].restedResourceV1 =
      before.nativeV14.snapshot.checkpoint.player.weaponMechanics.scoutsV1["clan-wing-scout-original"].restedResourceV1;
  });
  assert.equal(r.boardingNativeResumeCanAdvanceV14(before, unsupported), false);
  const historical = changed(before, cp => { delete cp.player.weaponMechanics.scoutsV1["clan-wing-scout-original"].restedResourceV1; });
  assert.equal(r.inspectShipBoardingNativeResumeV14(historical, owner).status, "valid", "additive receipt keeps previous archives readable");
  restore(f, rested);
  assert.deepEqual(plain(scout(f)), plain(rested.nativeV14.snapshot.checkpoint.player.weaponMechanics.scoutsV1["clan-wing-scout-original"]));
});

function addNativeTrack(f) {
  const state = f.state, enemy = state.enemies[0];
  const x = state.player.x + state.player.width / 2 + 20;
  const y = state.player.y + state.player.height;
  const track = { ...r.createTrackMark(plain({ id: "boarding-support-footprint", sourceId: enemy.id,
    position: { x, y }, facing: 1, velocityX: 120, elapsedSeconds: Math.max(0, state.elapsed - 1),
    surface: { id: "test-contact-surface", x: 0, y, width: state.world.width, height: 24,
      material: "mud", footprintPersistenceSeconds: 100, scentRetention: 1, movementMultiplier: 1, baseNoise: 0.1, mudDepth: 0.4 },
    mud: { coating: 0.2, wetness: 0.3, thermalVisibility: 1, cloakShimmer: 0,
      footprintMultiplier: 1, scentMultiplier: 1 } })), ownerId: enemy.id, ownerLabel: "Piste constatée", ownerSpecies: "human", strideIndex: 1 };
  state.tracks.push(track);
  return track;
}
function finishContact(f) {
  assert.ok(f.state.fieldGadgetsV1?.operation, "real native contact command starts its channel");
  f.state.elapsed = f.state.fieldGadgetsV1.operation.completesAt;
  f.state.huntRites.elapsed = f.state.elapsed;
  r.updateFieldGadgetsV1(f.state);
  assert.equal(f.state.fieldGadgetsV1.operation, null);
}

test("native syringe then cleaner survive V14, while cleaned history, charge and sample cannot reset", () => {
  const f = fixture({ fieldGear: true });
  f.state.elapsed = 10; f.state.huntRites.elapsed = 10;
  f.state.player.grounded = true; f.state.player.climbing = false; f.state.player.maskOn = true;
  const track = addNativeTrack(f), initial = snapshot(f);
  const syringe = f.configuration.loadout.gearIds.indexOf("wolf-trace-syringe");
  const cleaner = f.configuration.loadout.gearIds.indexOf("wolf-cleaner");
  r.activateGearSlot(f.state, syringe); finishContact(f);
  const sampled = snapshot(f);
  assert.ok(f.state.fieldGadgetsV1.sample);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(initial, sampled), true);
  r.activateGearSlot(f.state, cleaner); finishContact(f);
  assert.equal(f.state.tracks.some(item => item.id === track.id), false);
  assert.ok(f.state.fieldGadgetsV1.cleanedIds.includes(`track:${track.id}`));
  const cleaned = snapshot(f);
  assert.equal(r.boardingNativeResumeCanAdvanceV14(sampled, cleaned), true);
  restore(f, cleaned);
  assert.deepEqual(plain(f.state.fieldGadgetsV1), plain(cleaned.nativeV14.snapshot.checkpoint.fieldGadgetsV1));
  assert.equal(f.state.arsenal.slots[cleaner].charges, cleaned.nativeV14.snapshot.checkpoint.arsenal.slots[cleaner].charges);
  for (const mutate of [cp => { delete cp.fieldGadgetsV1; }, cp => { cp.fieldGadgetsV1.cleanedIds = []; },
    cp => { cp.fieldGadgetsV1.sample.sampledAt += 1; cp.fieldGadgetsV1.sample.expiresAt += 1; },
    cp => { cp.arsenal.slots[cleaner].charges += 1; }])
    assert.equal(r.boardingNativeResumeCanAdvanceV14(cleaned, changed(cleaned, mutate)), false);
});

test("boarding cannot import a structurally valid hound which its actual host never admits", () => {
  const f = fixture(), saved = snapshot(f);
  const hound = r.createHoundFieldV147(plain({ id: "breche", catalogueId: "original-companion-05", name: "Brèche", condition: "ready",
    bond: 100, sessionId: null, sessionGain: 0, woundedAt: null, diedAt: null }), { x: f.state.player.x, y: f.state.world.floorY });
  const foreign = changed(saved, cp => { cp.houndFieldV147 = hound; });
  assert.equal(r.inspectShipBoardingNativeResumeV14(foreign, owner).status, "invalid-save");
});

test("future native support versions are distinguished from malformed or foreign identities", () => {
  const f = fixture({ model: "falconer-drone", fieldGear: true });
  command(f, "deploy"); tickScout(f, .2); const saved = snapshot(f);
  for (const mutate of [cp => { cp.player.weaponMechanics.version = 2; },
    cp => { cp.player.weaponMechanics.scoutsV1["falconer-drone"].version = 2; },
    cp => { cp.fieldGadgetsV1 = { version: 2 }; }, cp => { cp.laserMineNetwork = { version: 2 }; }])
    assert.equal(r.inspectShipBoardingNativeResumeV14(changed(saved, mutate), owner).status, "future-version");
  assert.equal(r.inspectShipBoardingNativeResumeV14(changed(saved, cp => {
    cp.player.weaponMechanics.scoutsV1["falconer-drone"].observations = [{ targetId: "invented", x: 100, y: 200,
      observedAt: .2, expiresAt: 3.2 }];
  }), owner).status, "invalid-save");
});

// This exact branch intentionally keeps the Wolf mine as prepared content: no
// owned catalogue model and no authored body/emitter kit exists. These tests
// exercise its real physics, native pickup and checkpoint, without pretending
// that the campaign can equip or launch it. No visual/ownership fallback.
function technicalMineFixture() {
  const f = fixture({ technicalWeaponIds: ["wristblades", "laser-mine"] });
  f.state.player.activeWeaponSlot = 1;
  assert.deepEqual([...f.state.player.weaponAmmo], [-1, r.LASER_MINE_TUNING.stock]);
  assert.deepEqual([...f.state.player.weaponAmmoLimitsV275], [-1, r.LASER_MINE_TUNING.stock]);
  f.state.player.weaponMechanics = r.requestWeaponMechanismFire(undefined,
    r.resolveWeaponModelGameplay("laser-mine", "wolf-laser-mine-avpr"), f.state.player.weaponAmmo[1]).state;
  f.state.elapsed = 10; f.state.huntRites.elapsed = 10;
  return f;
}
function landPreparedMine(f) {
  const player = f.state.player;
  const world = r.laserMineWorldFor(f.state.world, f.state.brokenPillarIds, player.height);
  // Use an unobstructed point in the actual authored geometry. The player's
  // pose is the fixture's starting condition, never a permissive world stub.
  let launch;
  for (let x = 70; x < f.state.world.width - 80; x += 50) {
    const request = { origin: { x, y: f.state.world.floorY - 40 }, angle: Math.PI / 2, speed: 100,
      slot: 1, damage: 22, ammo: player.weaponAmmo[1] };
    const result = r.requestLaserMineThrow(f.state.laserMineNetwork, request, world);
    if (result.accepted) { launch = result; break; }
  }
  assert.ok(launch, "real authored world has a clear test origin");
  f.state.laserMineNetwork = launch.state;
  player.weaponAmmo[1] -= 1;
  for (let frame = 0; frame < 120 && f.state.laserMineNetwork.mines.at(-1).stage === "flying"; frame++) {
    f.state.elapsed += 1 / 60; f.state.huntRites.elapsed = f.state.elapsed;
    r.updateLaserMines(f.state, f.authored.mission, 1 / 60);
  }
  const mine = f.state.laserMineNetwork.mines.at(-1);
  assert.notEqual(mine.stage, "flying");
  player.x = mine.x - player.width / 2; player.y = f.state.world.floorY - player.height; player.previousY = player.y;
  player.grounded = true;
  return mine;
}
function nativeMineCheckpoint(f) {
  const checkpoint = r.captureCheckpoint(f.state, "resume");
  const serialized = r.serializeActiveHuntCheckpoint(checkpoint, 0);
  const decoded = r.deserializeActiveHuntCheckpoint(plain(serialized), f.authored.level);
  assert.ok(decoded, "prepared network still uses the real Canvas checkpoint decoder");
  return { ...decoded, archive: serialized };
}

test("prepared mine real flight → native pickup → checkpoint → resume returns exactly one charge with detached evidence", () => {
  const f = technicalMineFixture(), mine = landPreparedMine(f);
  assert.equal(f.state.player.weaponAmmo[1], 4);
  const before = r.serializeActiveHuntCheckpoint(r.captureCheckpoint(f.state, "resume"), 0).checkpoint;
  assert.equal(r.recoverPlayerLaserMine(f.state), true);
  assert.equal(f.state.player.weaponAmmo[1], 5);
  assert.equal(f.state.laserMineNetwork.mines.length, 0);
  assert.equal(f.state.laserMineNetwork.recoveriesV1.length, 1);
  assert.equal(f.state.laserMineNetwork.recoveriesV1[0].mine.id, mine.id);
  const decoded = nativeMineCheckpoint(f), receipt = plain(decoded.checkpoint.laserMineNetwork.recoveriesV1[0]);
  assert.equal(r.nativeMineHistoryAdvancesV14(before, decoded.archive.checkpoint, f.configuration, 0), true,
    "native pickup evidence balances only its own slot; V14 armory admission remains separately closed");
  assert.equal(r.validNativeMinePickupV14(receipt, decoded.archive.checkpoint, f.state.world), true);
  for (const tamper of [cp => { cp.player.weaponAmmo[1]++; }, cp => { cp.laserMineNetwork.recoverySequenceV1 = 0; cp.laserMineNetwork.recoveriesV1 = []; },
    cp => { cp.laserMineNetwork.recoveriesV1[0].mine.slot = 0; }, cp => { cp.laserMineNetwork.recoveriesV1[0].player.x += 5000; }]) {
    const copy = plain(decoded.archive.checkpoint); tamper(copy);
    assert.equal(r.nativeMineHistoryAdvancesV14(before, copy, f.configuration, 0), false);
  }
  const farReceipt = plain(receipt); farReceipt.player.x += 5000;
  assert.equal(r.validNativeMinePickupV14(farReceipt, decoded.archive.checkpoint, f.state.world), false);
  f.state.laserMineNetwork.recoveriesV1[0].player.x += 999;
  assert.deepEqual(plain(decoded.checkpoint.laserMineNetwork.recoveriesV1[0]), receipt);
  f.state = r.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.equal(f.state.player.weaponAmmo[1], 5);
  assert.equal(f.state.paused, true);
  assert.deepEqual(plain(f.state.laserMineNetwork.recoveriesV1[0]), receipt);
  assert.equal(r.recoverPlayerLaserMine(f.state), false);
  f.state.laserMineNetwork.recoveriesV1[0].brokenCoverIds.push("foreign");
  assert.deepEqual(plain(decoded.checkpoint.laserMineNetwork.recoveriesV1[0]), receipt);
});

test("prepared mine remains unavailable to the campaign and native fire cannot invent its missing art", () => {
  const f = technicalMineFixture(), before = plain(f.state.player);
  assert.equal(r.selectedProducedArsenal(f.configuration.appearance, "laser-mine"), null);
  assert.equal(r.nativeLaserMineAsset("wolf-laser-mine-avpr"), null);
  r.playerWeapon(f.state, f.authored.mission, f.configuration.loadout, f.configuration.inventory, f.configuration.appearance);
  assert.deepEqual(plain(f.state.player), before);
  assert.equal(f.state.laserMineNetwork, undefined);
  landPreparedMine(f);
  assert.equal(r.recoverPlayerLaserMine(f.state), true);
  const payload = r.persistencePayloadFor(f.state);
  assert.equal(r.captureShipBoardingNativeResumeV14(owner, contact, "stealth", f.configuration, null, payload), null,
    "technical checkpoint does not bypass the real frozen inventory/model admission");
});

test("native mine recovery journal is bounded, immutable, and backward compatible with archives before receipts", () => {
  const f = technicalMineFixture();
  for (let i = 0; i < 66; i++) {
    landPreparedMine(f);
    assert.equal(r.recoverPlayerLaserMine(f.state), true);
    assert.equal(r.isLaserMineNetworkSnapshot(f.state.laserMineNetwork), true);
  }
  const network = f.state.laserMineNetwork;
  assert.equal(network.recoverySequenceV1, 66);
  assert.equal(network.recoveriesV1.length, r.LASER_MINE_RECOVERY_LOG_LIMIT_V1);
  assert.equal(network.recoveriesV1[0].sequence, 3);
  nativeMineCheckpoint(f);
  for (const tamper of [copy => { copy.recoverySequenceV1++; }, copy => { copy.recoveriesV1.pop(); },
    copy => { copy.recoveriesV1[0].mine = { ...copy.recoveriesV1[1].mine }; },
    copy => { copy.recoveriesV1[0].player.width = 0; }]) {
    const copy = plain(network); tamper(copy); assert.equal(r.isLaserMineNetworkSnapshot(copy), false);
  }
  const historical = plain(network); delete historical.recoveriesV1; delete historical.recoverySequenceV1;
  assert.equal(r.isLaserMineNetworkSnapshot(historical), true);
});

function commitSupports(f, saved) {
  const original = JSON.stringify(f.campaign);
  const update = r.commitBoardingSupportCheckpointV14(f.campaign, contact, f.configuration, saved);
  assert.equal(update.ok, true, update.message);
  assert.equal(JSON.stringify(f.campaign), original, "draft cannot deduct or reserve before the owner confirms the whole write");
  f.campaign = plain({ ...f.campaign, ...update.patch, spaceBoardingResumeV4: saved });
  return update;
}

test("persistent boarding reserves with its first checkpoint, preserves autosave/resume and returns only real remaining supplies", () => {
  const f = fixture({ model: "falconer-drone", fieldGear: true, persistent: true });
  assert.equal(f.campaign.supportFacilitiesV2, undefined);
  assert.equal(f.campaign.fieldSupplyV3, undefined, "merely preparing the briefing owns no durable reservation");
  const initial = snapshot(f);
  const prepared = r.commitBoardingSupportCheckpointV14(f.campaign, contact, f.configuration, initial);
  assert.equal(prepared.ok, true, prepared.message);
  assert.equal(f.campaign.fieldSupplyV3, undefined, "a simulated failed owner write leaves all original resources unchanged");
  assert.deepEqual(plain(r.commitBoardingSupportCheckpointV14(f.campaign, contact, f.configuration, initial)), plain(prepared),
    "retry after a failed write proposes the same serials and resources");
  commitSupports(f, initial);
  const sequence = f.campaign.supportFacilitiesV2.nextSortieSerial;
  command(f, "deploy"); tickScout(f, 2);
  command(f, "recall"); tickScout(f, 3);
  assert.equal(scout(f).phase, "docked");
  tickScout(f, 3); // Complete the real 7.6-second native launch cooldown before a hand action.
  f.state.player.grounded = true; f.state.player.climbing = false; f.state.player.maskOn = true;
  addNativeTrack(f);
  r.activateGearSlot(f.state, f.configuration.loadout.gearIds.indexOf("wolf-trace-syringe")); finishContact(f);
  const used = snapshot(f); commitSupports(f, used);
  assert.equal(f.campaign.supportFacilitiesV2.nextSortieSerial, sequence);
  const battery = scout(f).resource;
  const copied = plain(f.campaign);
  copied.loadout.weaponIds = ["combistick", "plasma-caster"]; copied.loadout.gearIds = ["motion-sensor", "audio-decoy"];
  assert.equal(r.commitBoardingSupportCheckpointV14(copied, contact, f.configuration, used).ok, true,
    "resuming a frozen kit does not consult the newly selected campaign equipment");
  restore(f, used);
  assert.equal(scout(f).resource, battery);
  const nativeReport = r.resultFor(f.state, f.authored.mission, "hunter", "abandoned");
  const result = plain({ outcome: "withdrawn", dishonour: 0 });
  const inventedRefund = plain(nativeReport);
  inventedRefund.fieldSupplyV3.slots.find(slot => slot.gearId === "wolf-trace-syringe").charges++;
  assert.equal(r.settleBoardingSupportV14(f.campaign, contact, f.configuration, result, inventedRefund).ok, false,
    "a terminal report cannot refund a dose already consumed in the last durable checkpoint");
  const settled = r.settleBoardingSupportV14(f.campaign, contact, f.configuration, result, nativeReport);
  assert.equal(settled.ok, true, settled.message);
  f.campaign = plain({ ...f.campaign, ...settled.patch, spaceBoardingResumeV4: null });
  assert.equal(f.campaign.supportFacilitiesV2.activeSortie, null);
  assert.equal(f.campaign.supportFacilitiesV2.machines["falconer-drone"].resource, battery);
  assert.equal(f.campaign.fieldSupplyV3.supplies["wolf-trace-syringe"], 2);
  const duplicate = r.settleBoardingSupportV14(f.campaign, contact, f.configuration, result, nativeReport);
  assert.equal(duplicate.ok, true, duplicate.message);
  assert.deepEqual(plain(duplicate.patch), plain(settled.patch), "repeated terminal delivery never refunds twice");
  const nextContact = plain({ ...contact, contactId: "next-barge" });
  const departure = r.prepareBoardingSupportDepartureV14(f.campaign, nextContact);
  assert.equal(departure.ok, true, departure.message);
  assert.equal(departure.configuration.supportSortieV2.scoutsV1["falconer-drone"].resource, battery);
  assert.equal(departure.configuration.fieldSupplyFlightV3.slots.find(slot => slot.gearId === "wolf-trace-syringe").charges, 2,
    "new boarding does not refill the consumed syringe dose");
  const config = plain({ ...f.configuration, ...departure.configuration });
  const fresh = r.makeGameState(f.authored.mission, config.loadout, config.inventory, config.difficulty, config.appearance,
    false, false, f.authored.encounterRun, undefined, undefined, `boarding-v6:${nextContact.tripId}:${nextContact.contactId}`,
    undefined, f.authored.level, undefined, f.authored.captivesV10, undefined, config.supportSortieV2, config.fieldSupplyFlightV3);
  fresh.nativeBoardingV13 = true;
  const saved = r.captureShipBoardingNativeResumeV14(owner, nextContact, "stealth", config, null, r.persistencePayloadFor(fresh));
  assert.ok(saved, "native V14 accepts genuinely depleted departure stock with arsenal sequence zero");
  assert.equal(r.commitBoardingSupportCheckpointV14(f.campaign, nextContact, config, saved).ok, true);
});

test("native persistent contracts reject missing, foreign, refilled or substituted campaign reserves and keep historical archives readable", () => {
  const f = fixture({ model: "witch-scout-drone-phg", fieldGear: true, persistent: true });
  const initial = snapshot(f); commitSupports(f, initial);
  command(f, "deploy"); tickScout(f, 1);
  const used = snapshot(f); commitSupports(f, used);
  for (const tamper of [cp => { delete cp.supportLeaseV2; }, cp => { cp.supportLeaseV2.serial++; },
    cp => { delete cp.fieldSupplyFlightV3; }, cp => { cp.fieldSupplyFlightV3.lease.runId = "other"; },
    cp => { cp.player.weaponMechanics.scoutsV1["witch-scout-drone-phg"].charges++; }])
    assert.equal(r.inspectShipBoardingNativeResumeV14(changed(used, tamper), owner).status, "invalid-save");
  const substituted = plain(f.configuration); substituted.supportSortieV2.lease.serial++;
  assert.equal(r.commitBoardingSupportCheckpointV14(f.campaign, contact, substituted, used).ok, false);
  assert.equal(r.prepareBoardingSupportDepartureV14(f.campaign, plain({ ...contact, contactId: "foreign-barge" })).ok, false);
  assert.equal(r.settleBoardingSupportV14(f.campaign, contact, f.configuration, { outcome: "withdrawn", dishonour: 0 }).ok, false,
    "a missing native terminal report never refunds resources");
  const old = fixture({ deep: false }), oldSaved = snapshot(old);
  old.campaign.spaceBoardingResumeV4 = oldSaved;
  assert.equal(r.prepareBoardingSupportDepartureV14(old.campaign, contact).legacy, true);
  const oldUpdate = r.commitBoardingSupportCheckpointV14(old.campaign, contact, old.configuration, oldSaved);
  assert.equal(oldUpdate.ok, true); assert.deepEqual(plain(oldUpdate.patch), plain({}));
  assert.equal(old.campaign.supportFacilitiesV2, undefined);
});

import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

// Use the private native simulation through a test bundle; no production API
// can create an artificial wound, ritual or memorial.
const url = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const result = await build({ stdin: { contents: (await readFile(url, "utf8")) + `
  export { makeGameState, captureCheckpoint, stepGame, currentMaskSignalV1, playerScan, nativeHuntFpsFrameV1,
    createEmptyHunterAssetBank, fpsImmersionV1, createTrophyRitual, riteOperationSecondsV77, MISSION_BY_ID };
  export { defaultSave } from "./save";
  export { warHeroActionMissionV116 } from "./systems/clanWarHeroActionV116";
  export { HUNT_RITE_ACTIONS_V77, RITE_DURATIONS_V77 } from "./systems/ritesOfHuntV77";
  export { fpsRiteArmV1 } from "./fps/fpsRiteHandsV1";
  export { createIslesEquipmentV268, stepIslesEquipmentV268 } from "./isles/islesEquipmentV268";
  export * from "./isles/islesFieldcraftV268";`,
  resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(url), loader: "tsx" },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic", loader: { ".module.css": "empty" },
  external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const bundled = { exports: {} };
runInNewContext(result.outputFiles[0].text, { module: bundled, exports: bundled.exports, require: createRequire(import.meta.url), console, structuredClone,
  document: { hasFocus: () => true, visibilityState: "visible", createElement: () => ({ getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const r = bundled.exports;
function fixture(mission = r.MISSION_BY_ID["jungle-vey"]) {
  const save = r.defaultSave("2026-12-12T00:00:00.000Z");
  const game = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  game.enemies = []; game.paused = false;
  const step = () => r.stepGame(game, mission, save.loadout, save.inventory, save.appearance, "hunter", input, 1/60, () => {});
  const frame = mode => r.nativeHuntFpsFrameV1({ canvas: { width: 960, height: 720 } }, game, mission,
    save.loadout, save.appearance, r.createEmptyHunterAssetBank(), { mode, pointer: null }, false, 1);
  return { game, save, input, step, frame };
}

test("Cinder playback requires a nearby scanned mark and a worn mask. The practice raid cannot expose a death record", () => {
  for (const [mission, campaign] of [[r.MISSION_BY_ID["volcano-bad-blood"], true], [r.warHeroActionMissionV116("Test"), false]]) {
    const { game } = fixture(mission);
    const signal = () => r.currentMaskSignalV1(game, mission);
    assert.equal(signal(), null);
    for (const node of game.scanNodes) {
      game.player.x = node.x - game.player.width/2; game.player.y = node.y - game.player.height/2;
      game.player.maskOn = true; game.player.scanCooldown = 0;
      assert.equal(signal(), null);
      r.playerScan(game, mission);
      assert.ok(node.scanned);
      const before = JSON.stringify(r.captureCheckpoint(game));
      if (campaign) assert.equal(signal().id, node.id);
      else assert.equal(signal(), null);
      assert.equal(JSON.stringify(r.captureCheckpoint(game)), before);
      game.player.maskOn = false;
      assert.equal(signal(), null);
      game.player.maskOn = true;
      game.player.x = node.x + 450;
      assert.equal(signal(), null);
    }
  }
});

test("native treatment follows both phases, interruption, fixed pause and actual charge without modifying the save schema", () => {
  const { game, input, step, frame } = fixture();
  const p = game.player, stock = p.medicomps;
  input.pressed.add("heal"); step();
  assert.equal(frame("mobile").hands.immersion, null);
  p.health -= 30; p.grounded = true;
  input.pressed.add("heal"); step();
  let view = frame("fixed");
  assert.equal(view.hands.immersion.kind, "medicomp");
  assert.equal(view.hands.medicalAction.phase, "prepare");
  assert.equal(view.hud.weaponName, "Médicomp");
  assert.equal(view.hud.chargeWeapon, undefined);
  assert.equal(p.medicomps, stock);
  const snapshot = JSON.stringify(r.captureCheckpoint(game));
  game.paused = true;
  for (let n = 0; n < 8; n++) step();
  assert.equal(frame("mobile").hands.immersion.progress, view.hands.immersion.progress);
  game.paused = false;
  assert.equal(JSON.stringify(r.captureCheckpoint(game)), snapshot);
  input.pressed.add("heal"); step();
  assert.equal(frame("mobile").hands.immersion, null);
  assert.equal(p.medicomps, stock);
  input.pressed.add("heal"); step();
  for (let n = 0; n < 57; n++) step();
  view = frame("fixed");
  assert.equal(view.hands.medicalAction.phase, "apply");
  assert.equal(view.hands.immersion.phase, "close-wound");
  assert.equal(view.hud.ammo, stock - 1);
  for (let n = 0; n < 80; n++) step();
  assert.equal(frame("mobile").hands.immersion, null);
  assert.equal(p.medicomps, stock - 1);
  assert.doesNotMatch(JSON.stringify(r.captureCheckpoint(game)), /fpsMask|immersion|firstPerson/);
});

test("a directional glyph at a post advances only the real ritual, without walking or turning", () => {
  const { game, input, step, frame } = fixture();
  const p = game.player, x = p.x;
  game.phase = "trophy"; game.bossDefeatedAt = game.elapsed;
  Object.assign(game.boss, { active: true, alive: false, health: 0, x: x + p.width / 2 - game.boss.width / 2 });
  game.trophyExtracting = true;
  input.firstPersonFixedV1 = true;
  game.trophyRitual = { ...r.createTrophyRitual("directional"), sequence: ["right","left","interact"],
    phase: "cue", readyElapsedSeconds: 1.8, cueElapsedSeconds: .45 };
  for (const [n, cue] of ["right", "left"].entries()) {
    game.trophyRitual.cueElapsedSeconds = .45;
    const before = frame("fixed");
    assert.equal(before.hands.immersion.cue, cue);
    assert.equal(before.hands.immersion.progress, n / 3);
    assert.equal(before.hud.charge, null);
    input.keyboardHeld.add(cue); input.pressed.add(cue); step(); input.keyboardHeld.clear();
    assert.equal(game.trophyRitual.cueIndex, n + 1);
    assert.equal(p.x, x); assert.equal(p.facing, 1);
  }
  game.boss.x += 1200; step();
  assert.equal(frame("fixed").hands.immersion, null);
  assert.equal(game.trophyClaim, null);
});

test("all family forearms leave the bottom of the viewport, including reduced motion and narrow portrait", () => {
  for (const [w, h] of [[390,844],[640,480],[1440,810],[1080,2400]]) for (const side of ["left","right"])
    for (const family of ["avp","classic","feral"]) for (const cue of ["left","right","melee","interact",undefined]) {
      for (const gesture of [0,.5,1]) for (const reducedMotion of [true,false]) {
        const pose = r.fpsRiteArmV1(family, side, {kind:"rite",phase:"cue",cue,gesture,reducedMotion}, w, h);
        assert.equal(pose.art.family, family);
        assert.ok(pose.art.exit.every(([,v]) => pose.y + v * pose.height > h));
        const [u,v] = pose.art.grip;
        assert.ok(pose.x + u * pose.width > 0 && pose.x + u * pose.width < w);
        assert.ok(pose.y + v * pose.height < h);
      }
    }
});

test("Isles healing and field work follow the real reducers. Movement or cancellation releases the pose", () => {
  const save = r.defaultSave("2026-12-12T00:00:00.000Z");
  const equipment = r.createIslesEquipmentV268(save.loadout);
  const field = r.createIslesFieldcraftV268({ runId:"seed-268",modeId:"archipelago",kit:r.createIslesFieldcraftSnapshot(save) });
  const actor = { x:10,y:0,z:10,health:100,grounded:true,climbing:false,speed:0,facing:1 };
  const pose = () => r.fpsImmersionV1({health:100,reducedMotion:true,islesHealing:equipment.healRemaining,
    rites:field.rites,duration:r.riteOperationSecondsV77});
  const base = { actor, targets:[], dt:.05, loadout:save.loadout, clear:()=>true, health:100, maxHealth:160 };
  const stock = equipment.medicomps;
  r.stepIslesEquipmentV268(equipment,{ ...base, heal:true });
  assert.equal(pose().kind, "medicomp");
  assert.equal(pose().progress, 1-equipment.healRemaining/2);
  r.stepIslesEquipmentV268(equipment,{ ...base, moving:true });
  assert.equal(pose(), null);
  assert.equal(equipment.medicomps, stock);
  const subject = { id:"animal:jaguar",speciesId:"jaguar",label:"Jaguar",kind:"beast",health:0,maxHealth:110,
    defeated:true,active:true,worthy:true,protectedPrey:false,x:11,y:0,z:10 };
  const input = { ...base, subjects:[subject],seconds:0,energy:100,maskWorn:true,groundHeight:()=>0,surfaceAt:()=>"grass",supports:[] };
  r.stepIslesFieldcraftV268(field,input);
  const corpseId = r.islesFieldcraftViewV268(field,input).nearest.id;
  assert.ok(r.commandIslesFieldcraftV268(field,{type:"rite",action:"analyze",corpseId},input).accepted);
  input.seconds = .05; r.stepIslesFieldcraftV268(field,input);
  assert.equal(pose().kind,"rite");
  assert.equal(pose().progress,r.islesFieldcraftViewV268(field,input).operation.progress);
  assert.ok(r.commandIslesFieldcraftV268(field,{type:"cancel"},input).accepted);
  assert.equal(pose(),null);
  assert.equal(field.rites.completedEventIds.length,0);
});

test("every timed rite of the current field-work system names its gesture; instantaneous ones hold no pose", () => {
  for (const action of r.HUNT_RITE_ACTIONS_V77) {
    const rites = { operation: { corpseId: "prey", action, elapsed: .5 }, corpses: [{ id: "prey", sourceEnemyId: "xeno-drone", erased: false }] };
    const pose = r.fpsImmersionV1({ health: 100, reducedMotion: false, rites, duration: r.riteOperationSecondsV77 });
    if (r.RITE_DURATIONS_V77[action] === 0) { assert.equal(pose, null, action); continue; }
    assert.equal(pose.phase, action);
    assert.ok(pose.label.length > 6, action);
    assert.equal(pose.progress, .5 / r.riteOperationSecondsV77(action, "xeno-drone"));
    rites.corpses[0].erased = true;
    assert.equal(r.fpsImmersionV1({ health: 100, reducedMotion: false, rites, duration: r.riteOperationSecondsV77 }), null);
  }
});

test("a refused planetary snapshot freezes the glyph even while the fixed post accepts directions", () => {
  const { game, input, step } = fixture();
  const p = game.player;
  game.phase = "trophy"; game.bossDefeatedAt = game.elapsed;
  Object.assign(game.boss, { active: true, alive: false, health: 0, x: p.x + p.width / 2 - game.boss.width / 2 });
  game.trophyExtracting = true;
  input.firstPersonFixedV1 = true;
  game.trophyRitual = { ...r.createTrophyRitual("blocked"), sequence: ["right", "left"], phase: "cue",
    readyElapsedSeconds: 1.8, cueElapsedSeconds: .45 };
  game.planetaryCheckpointBlockedV1 = true;
  input.pressed.add("right"); step();
  assert.equal(game.trophyRitual.cueIndex, 0);
  assert.equal(game.trophyRitual.cueElapsedSeconds, .45);
  assert.equal(input.pressed.size, 0);
  assert.equal(game.paused, true);
});

test("changing weapons shows a gesture without altering the hunt: the same inputs give the same state, drawn or not", () => {
  const run = drawn => {
    const { game, input, step, frame } = fixture();
    const seen = new Set();
    for (let n = 0; n < 90; n++) {
      if (n === 20) input.pressed.add("weaponTwo");
      if (n === 45) input.pressed.add("weaponOne");
      step();
      if (drawn) seen.add(frame("mobile").hands.gesture?.trigger ?? "none");
    }
    return { seen, state: JSON.stringify(r.captureCheckpoint(game)) };
  };
  const drawn = run(true), blind = run(false);
  assert.ok(drawn.seen.has("equip"));
  assert.equal(drawn.state, blind.state);
});

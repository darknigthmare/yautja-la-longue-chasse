import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Exercise the real Canvas context, structural barrier and per-tick consumer.
const sourceUrl = new URL("../app/game/HuntCanvas.tsx", import.meta.url);
const source = await readFile(sourceUrl, "utf8");
const built = await build({ stdin: {
  contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
export { makeGameState, makeEnemy, damageEnemy, updateHuntRitesV77, riteContextV77, riteRuntimeOptionsV112 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77, normalizeRitesOfHuntV77 } from './systems/ritesOfHuntV77';
export { huntRiteMenuSnapshotV77 } from './systems/huntRitesRuntimeV77';
export { default as RitualMenu } from './HuntRitesMenuV77';
`, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), sourcefile: fileURLToPath(sourceUrl), loader: "tsx",
}, bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const compiled = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: compiled, exports: compiled.exports,
  require: createRequire(import.meta.url), document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = compiled.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const save = r.defaultSave("2026-12-06T00:00:00.000Z"), mission = r.MISSION_BY_ID["jungle-vey"];
  save.inventory.fieldToolIds = ["flaying-tool"];
  const state = r.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance,
    false, false, 52, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [] };
  Object.assign(state.player, { x: 1100, y: state.world.floorY - state.player.height,
    previousY: state.world.floorY - state.player.height, grounded: true, climbing: false, velocityX: 0, velocityY: 0 });
  const enemy = r.makeEnemy("rite-contact-body", "hell-hound-stalker", mission.id, 1170, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1170, y: state.world.floorY - 60, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  state.enemies = [enemy]; state.elapsed = 1;
  r.damageEnemy(state, mission, enemy, 80, "melee");
  assert.equal(state.huntRites.corpses.length, 1);
  return { state, mission, enemy };
}
function barrier(f) {
  f.state.world.platforms = [{ id: "rite-contact-wall", x: 1158, y: 0, width: 8,
    height: f.state.world.floorY, collision: "solid" }];
  assert.equal(r.riteRuntimeOptionsV112(f.state).worksiteBlocked(f.state.huntRites.corpses[0]), true);
}
function menu(f) {
  return r.huntRiteMenuSnapshotV77(f.state.huntRites, r.riteContextV77(f.state).actor,
    f.enemy.id, true, r.riteRuntimeOptionsV112(f.state));
}
function begin(f, action) {
  const attempt = r.startHuntRiteV77(f.state.huntRites, f.enemy.id, action, r.riteContextV77(f.state));
  if (attempt.accepted) { f.state.huntRites = attempt.state; f.state.riteOperationDamageStart = f.state.damageTaken; }
  return attempt;
}
function complete(f, action) {
  const attempt = begin(f, action); assert.equal(attempt.accepted, true, attempt.message);
  for (let i = 0; i < 100 && f.state.huntRites.operation; i++) {
    f.state.elapsed += .05; r.updateHuntRitesV77(f.state, .05);
  }
  assert.equal(f.state.huntRites.operation, null);
}

for (const action of ["analyze", "mark", "erase"]) {
  test(`${action}: a real structural wall blocks the command and the rendered control without changing the body`, () => {
    const f = fixture(); barrier(f);
    const before = JSON.stringify(f.state.huntRites), attempt = begin(f, action);
    assert.equal(attempt.accepted, false, "an obstacle must also block this non-harvest action");
    assert.match(attempt.message, /obstacle/i);
    assert.equal(JSON.stringify(f.state.huntRites), before);
    const snapshot = menu(f), html = renderToStaticMarkup(React.createElement(r.RitualMenu,
      { menu: snapshot, onOpen() {}, onClose() {}, onAction() {} }));
    const button = [...html.matchAll(/<button\b[^>]*>/g)].map(match => match[0])
      .find(tag => tag.includes(`data-rite-action-v112="${action}"`));
    assert.ok(button); assert.match(button, /disabled=""/);
    assert.equal(snapshot.canAnalyze, false);
    assert.match(snapshot.markLockedReason, /obstacle/i);
    assert.match(snapshot.eraseLockedReason, /obstacle/i);
  });
  test(`${action}: losing contact during the actual work tick cancels completion and its trace`, () => {
    const f = fixture(); assert.equal(begin(f, action).accepted, true);
    f.state.elapsed += .05; r.updateHuntRitesV77(f.state, .05);
    assert.ok(f.state.huntRites.operation.elapsed > 0);
    barrier(f); f.state.elapsed += .05; r.updateHuntRitesV77(f.state, .05);
    assert.equal(f.state.huntRites.operation, null);
    assert.equal(f.state.huntRites.corpses[0].analyzed, false);
    assert.equal(f.state.huntRites.corpses[0].marked, false);
    assert.equal(f.state.huntRites.corpses[0].erased, false);
    assert.deepEqual(plain(f.state.huntRites.completedEventIds), []);
    assert.equal(f.state.huntRites.fear, 0);
    assert.equal(f.state.huntRites.honorDelta, 0);
    assert.equal(f.enemy.active, true);
  });
}

test("physical marks and trace removal require an appui while unobstructed analysis remains an observation", () => {
  const f = fixture(); f.state.player.grounded = false;
  assert.equal(begin(f, "mark").accepted, false);
  assert.equal(begin(f, "erase").accepted, false);
  assert.equal(menu(f).canAnalyze, true);
  f.state.player.climbing = true;
  assert.equal(begin(f, "mark").accepted, false);
  assert.equal(begin(f, "erase").accepted, false);
  f.state.player.climbing = false; f.state.player.grounded = true;
  complete(f, "analyze"); complete(f, "mark"); complete(f, "erase");
  assert.equal(f.state.huntRites.corpses[0].erased, true);
  assert.equal(f.state.enemies[0], f.enemy, "the ledger never manufactures a replacement body");
  assert.equal(menu(f), null);
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), ["analyze:rite-contact-body", "mark:rite-contact-body", "erase:rite-contact-body"]);
});

test("a changed obstruction never traps the player in a carried-body action", () => {
  const f = fixture(); complete(f, "flay"); assert.equal(begin(f, "carry").accepted, true);
  const context = { ...r.riteContextV77(f.state), worksiteBlocked: () => true, grounded: false };
  for (const action of ["drop", "leave"]) {
    const dropped = r.startHuntRiteV77(f.state.huntRites, f.enemy.id, action, context);
    assert.equal(dropped.accepted, true); assert.equal(dropped.state.carryingCorpseId, null);
    assert.equal(dropped.state.corpses[0].erased, false);
  }
});

test("an old partial gesture stays readable and is rechecked against the live barrier on resume", () => {
  const f = fixture(); assert.equal(begin(f, "mark").accepted, true);
  f.state.elapsed += .05; r.updateHuntRitesV77(f.state, .05);
  const saved = plain(f.state.huntRites);
  const resumed = r.normalizeRitesOfHuntV77(saved, saved.runId, saved.missionId);
  assert.deepEqual(plain(resumed), saved, "reading does not rewrite historical progress");
  f.state.huntRites = resumed; barrier(f); f.state.elapsed += .05; r.updateHuntRitesV77(f.state, .05);
  assert.equal(f.state.huntRites.operation, null); assert.equal(f.state.huntRites.corpses[0].marked, false);
  f.state.world.platforms = []; complete(f, "mark");
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), ["mark:rite-contact-body"]);
});

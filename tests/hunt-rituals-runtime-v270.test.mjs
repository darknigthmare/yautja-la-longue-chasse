import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

// Export the unmodified production functions into a temporary in-memory test
// bundle; no source branch or simplified copy of the gameplay is substituted.
const canvasUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(canvasUrl, 'utf8');
const built = await build({ stdin: { contents: `${source}
export { makeGameState, makeEnemy, stepGame, hurtPlayer, damageEnemy, updateHuntRitesV77,
  riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, drawHuntRiteCorpsesV77,
  createEmptyHunterAssetBank, renderGame, interact, finishTrophyExtraction, captureCheckpoint, resultFor, riteSourceLabelV77 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77 } from './systems/ritesOfHuntV77';
export { restoreRitesRuntimeV77, huntRiteMenuSnapshotV77 } from './systems/huntRitesRuntimeV77';
export { deliverHarvestV112, harvestInventoryForV112 } from './systems/harvestInventoryV112';
export { enemyTrophyGameplayForEnemyId } from './enemyTrophyGameplayV18';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = x => JSON.parse(JSON.stringify(x));
function fixture(archetype = 'colonial-marine', kill = true) {
  const save = r.defaultSave('2026-12-08T12:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance, false, false, 7, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [
    { id: 'j-tree-west', x: 1000, y: 248, width: 132, height: 376, kind: 'tree', routeId: 'canopy',
      climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] },
  ] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, maskOn: false });
  const enemy = r.makeEnemy('body', archetype, mission.id, 1120, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
  state.enemies = [enemy]; state.elapsed = 1; state.phase = 'tracking';
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  const f = { state, save, mission, enemy, input,
    tick(frames = 1) { for (let i = 0; i < frames; i++) r.stepGame(f.state, mission, save.loadout, save.inventory,
      save.appearance, 'hunter', input, 1 / 60, () => {}); },
    riteTick() { f.state.elapsed += .05; r.updateHuntRitesV77(f.state, .05); },
  };
  if (kill) r.damageEnemy(state, mission, enemy, 80, 'melee');
  return f;
}
function startRite(f, action) {
  const options = r.riteRuntimeOptionsV112(f.state);
  const started = r.startHuntRiteV77(f.state.huntRites, 'body', action, r.riteContextV77(f.state), { supportId: options.supports[0]?.id });
  assert.equal(started.accepted, true, started.message); f.state.huntRites = started.state;
  if (f.state.huntRites.operation) f.state.riteOperationDamageStart = f.state.damageTaken;
}
function completeRite(f, action) {
  startRite(f, action);
  for (let i = 0; i < 160 && f.state.huntRites.operation; i++) f.riteTick();
  assert.equal(f.state.huntRites.operation, null); r.syncCarcassTransportV112(f.state);
}
function recorder() {
  const calls = [];
  const context = new Proxy({ globalAlpha: 1, canvas: { width: 1280, height: 720 },
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), measureText: text => ({ width: String(text).length * 7 }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, {
    get(target, prop) { return prop in target ? target[prop] : (...args) => { calls.push([prop, ...args]); }; },
    set(target, prop, value) { target[prop] = value; return true; },
  });
  return { context, calls };
}
function artBank() {
  const assets = r.createEmptyHunterAssetBank();
  assets.flayedHumanV270 = { naturalWidth: 1024, naturalHeight: 1536, src: 'human-flayed' };
  assets.humanSkullV270 = { naturalWidth: 1024, naturalHeight: 1536, src: 'dedicated-human-skull' };
  assets.hunterTrophies['trophy-spine'] = { naturalWidth: 256, naturalHeight: 384, src: 'separate-spine' };
  assets.hunterTrophies['trophy-skull'] = { naturalWidth: 256, naturalHeight: 384, src: 'legacy-alien-skull' };
  return assets;
}

test('native player and enemy hits emit species-correct blood only when real damage is accepted', () => {
  const f = fixture('colonial-marine', false);
  r.hurtPlayer(f.state, 6, f.mission); assert.ok(f.state.goreParticles.length > 0);
  assert.ok(f.state.goreParticles.every(p => p.fluid === 'yautja' && p.glow > 0));
  const previous = f.state.goreParticles.length;
  r.hurtPlayer(f.state, 6, f.mission); assert.equal(f.state.goreParticles.length, previous, 'invulnerability refuses a second hit and effect');
  for (const [archetype, expected] of [['colonial-marine', 'human'], ['xeno-drone', 'xenomorph'], ['weyland-synth', 'synthetic'], ['bad-blood-initiate', 'yautja']]) {
    const foe = fixture(archetype, false); r.damageEnemy(foe.state, foe.mission, foe.enemy, 5, 'melee');
    assert.ok(foe.state.goreParticles.length > 0);
    assert.ok(foe.state.goreParticles.every(p => p.fluid === expected), archetype);
    assert.ok(foe.state.goreParticles.every(p => (p.glow > 0) === (expected === 'yautja')));
  }
});
test('a completed native flay produces one ledger entry and cannot duplicate drops, rewards or a completion burst', () => {
  const f = fixture(); f.state.goreParticles = [];
  const originalDrop = plain(f.state.regularTrophyDrops), originalHonor = f.state.honor;
  completeRite(f, 'flay');
  assert.equal(f.state.huntRites.corpses[0].flayed, true); assert.ok(f.state.goreParticles.some(p => p.fluid === 'human'));
  assert.equal(f.state.huntRites.completedEventIds.filter(id => id === 'flay:body').length, 1);
  assert.deepEqual(plain(f.state.regularTrophyDrops), originalDrop); assert.equal(f.state.honor, originalHonor);
  f.state.goreParticles = []; f.riteTick();
  r.damageEnemy(f.state, f.mission, f.enemy, 80, 'melee');
  assert.equal(f.state.goreParticles.length, 0); assert.deepEqual(plain(f.state.regularTrophyDrops), originalDrop);
  assert.equal(r.startHuntRiteV77(f.state.huntRites, 'body', 'flay', r.riteContextV77(f.state)).accepted, false);
});
test('damage cancels flaying and skull extraction; an interrupted hang creates no attachment or timestamp', () => {
  const f = fixture(); startRite(f, 'flay'); f.riteTick();
  f.state.damageTaken += 1; f.state.goreParticles = []; f.riteTick();
  assert.equal(f.state.huntRites.operation, null); assert.equal(f.state.huntRites.corpses[0].flayed, false);
  assert.equal(f.state.goreParticles.length, 0); assert.equal(f.state.huntRites.completedEventIds.includes('flay:body'), false);
  startRite(f, 'harvest-skull'); f.riteTick(); f.state.damageTaken += 1; f.riteTick();
  assert.equal(f.state.huntRites.operation, null); assert.equal(f.state.huntRites.specimensV112.length, 0);
  assert.equal(f.state.huntRites.completedEventIds.includes('harvest-skull:body'), false);
  completeRite(f, 'flay'); completeRite(f, 'carry'); startRite(f, 'hang'); f.riteTick();
  f.state.world.climbables = []; f.state.goreParticles = []; f.riteTick();
  const corpse = f.state.huntRites.corpses[0];
  assert.equal(f.state.huntRites.operation, null); assert.equal(corpse.supportId, null); assert.equal(corpse.suspendedAtV270, undefined);
  assert.equal(f.state.huntRites.completedEventIds.includes('hang:body'), false); assert.equal(f.state.goreParticles.length, 0);
});
test('the native pause gate freezes blood and active work; repainting a corpse creates no drip', () => {
  const f = fixture(); startRite(f, 'flay'); f.riteTick();
  f.state.paused = true;
  const before = JSON.stringify({ elapsed: f.state.elapsed, blood: f.state.goreParticles, rites: f.state.huntRites });
  f.tick(100);
  const draw = recorder(); r.drawHuntRiteCorpsesV77(draw.context, f.state, artBank());
  assert.equal(JSON.stringify({ elapsed: f.state.elapsed, blood: f.state.goreParticles, rites: f.state.huntRites }), before);
});
test('a successful native hang uses the human sprite, then losing the real support removes its cable and releases the same actor', () => {
  const f = fixture(); completeRite(f, 'flay'); completeRite(f, 'carry'); completeRite(f, 'hang');
  const corpse = f.state.huntRites.corpses[0], bank = artBank(), draw = recorder();
  assert.ok(corpse.supportId); assert.equal(corpse.suspendedAtV270, f.state.elapsed);
  const anchor = { ...corpse.hangingAt };
  const hasAttachmentCable = calls => calls.some((c, i) => c[0] === 'moveTo' && c[1] === anchor.x &&
    c[2] === anchor.y && calls[i + 1]?.[0] === 'quadraticCurveTo');
  r.drawHuntRiteCorpsesV77(draw.context, f.state, bank);
  assert.ok(draw.calls.some(c => c[0] === 'drawImage' && c[1] === bank.flayedHumanV270));
  assert.ok(hasAttachmentCable(draw.calls), 'the active attachment draws its cable from the real support');
  f.state.world.climbables = []; f.riteTick();
  assert.equal(corpse.supportId, null); assert.equal(corpse.hangingAt, null);
  const released = recorder(); r.drawHuntRiteCorpsesV77(released.context, f.state, bank);
  assert.equal(hasAttachmentCable(released.calls), false, 'no cable survives the real support');
  assert.ok(released.calls.some(c => c[0] === 'drawImage' && c[1] === bank.flayedHumanV270), 'the same prepared body remains visible on the ground');
  assert.equal(f.state.enemies.length, 1); assert.equal(f.state.huntRites.corpses.length, 1);
});
test('native capture preserves suspension identity while blood remains transient and old checkpoints remain admissible', () => {
  const f = fixture(); completeRite(f, 'harvest-skull'); completeRite(f, 'flay'); completeRite(f, 'carry'); completeRite(f, 'hang');
  const snapshot = r.captureCheckpoint(f.state, 'resume');
  assert.equal('goreParticles' in snapshot, false);
  const options = r.riteRuntimeOptionsV112(f.state), ledger = snapshot.huntRites;
  const restore = candidate => r.restoreRitesRuntimeV77(candidate, ledger.runId, f.mission.id,
    snapshot.enemies, snapshot.elapsed, r.riteSourceLabelV77, options);
  const restored = restore(plain(ledger)); assert.ok(restored);
  assert.equal(restored.corpses[0].suspendedAtV270, ledger.corpses[0].suspendedAtV270);
  assert.deepEqual(plain(restored.specimensV112), plain(ledger.specimensV112));
  assert.equal(restored.specimensV112[0].partId, 'skull');
  assert.equal(r.startHuntRiteV77(restored, 'body', 'harvest-skull', r.riteContextV77(f.state)).accepted, false);
  const legacy = plain(ledger); delete legacy.corpses[0].suspendedAtV270; assert.ok(restore(legacy));
  const foreign = plain(ledger); foreign.corpses[0].suspendedAtV270 = snapshot.elapsed + 1; assert.equal(restore(foreign), null);
});
test('real QTE equipment and explicit human skull harvest keep separate identities and settle each gain only once', () => {
  const f = fixture(); r.interact(f.state, f.mission);
  assert.equal(f.state.trophyExtracting, true);
  f.tick(109); assert.equal(f.state.trophyRitual.phase, 'cue');
  for (let cue = 0; cue < 3; cue++) {
    f.tick(28); const action = f.state.trophyRitual.sequence[f.state.trophyRitual.cueIndex];
    f.input.pressed.add(action); f.tick();
  }
  assert.equal(f.state.regularTrophyDrops[0].collected, true); assert.equal(f.state.trophyExtracting, false);
  const claim = plain(f.state.regularTrophyDrops[0].claim), events = plain(f.state.honorEvents), blood = f.state.goreParticles.length;
  r.finishTrophyExtraction(f.state, f.mission); r.interact(f.state, f.mission);
  assert.equal(f.state.regularTrophyDrops.length, 1); assert.deepEqual(plain(f.state.regularTrophyDrops[0].claim), claim);
  assert.deepEqual(plain(f.state.honorEvents), events); assert.equal(f.state.goreParticles.length, blood);
  completeRite(f, 'analyze');
  const menu = r.huntRiteMenuSnapshotV77(f.state.huntRites, r.riteContextV77(f.state).actor, 'body', true, r.riteRuntimeOptionsV112(f.state));
  const preview = menu.parts.find(part => part.action === 'harvest-skull'); assert.equal(preview.available, true);
  completeRite(f, 'harvest-skull');
  assert.equal(f.state.huntRites.specimensV112.length, 1);
  assert.equal(f.state.huntRites.specimensV112[0].quality, preview.quality);
  assert.equal(r.startHuntRiteV77(f.state.huntRites, 'body', 'harvest-skull', r.riteContextV77(f.state)).accepted, false);
  assert.deepEqual(plain(f.state.regularTrophyDrops[0].claim), claim, 'the historical equipment claim is unchanged');
  const returned = r.resultFor(f.state, f.mission, 'hunter', 'success');
  assert.equal(returned.specimensV112.length, 1); assert.equal(returned.toolUseIdsV112.length, 1);
  f.save.missionProgress[f.mission.id].attempts = 7;
  const first = r.deliverHarvestV112(f.save, returned.specimensV112, returned.toolUseIdsV112, true, f.mission.id, 7);
  assert.equal(first.ok, true, first.reason); assert.equal(first.returnedRiteHonor, 3);
  assert.equal(r.harvestInventoryForV112(first.inventory).specimens.length, 1);
  assert.equal(r.harvestInventoryForV112(first.inventory).toolCondition, 95);
  f.save.inventory = first.inventory;
  const duplicate = r.deliverHarvestV112(f.save, returned.specimensV112, returned.toolUseIdsV112, true, f.mission.id, 7);
  assert.equal(duplicate.ok, true); assert.equal(duplicate.inventory, first.inventory);
  assert.equal(duplicate.returnedRiteHonor, undefined, 'settled encounter cannot pay a second return reward');
});
test('native rendering keeps V18 equipment intact and reserves the actual human head/spine for the explicit anatomical gesture', () => {
  const f = fixture('common--colonial-patrol'), drop = f.state.regularTrophyDrops[0];
  assert.ok(drop); assert.equal(drop.claim.partId, 'skull'); assert.match(drop.name, /Plaque/);
  f.save.appearance.trophyAdornmentId = 'none'; // Isolate this extraction from the hunter's existing belt decoration.
  r.interact(f.state, f.mission); assert.equal(f.state.trophyExtracting, true);
  f.state.trophyExtraction = .7;
  const bank = artBank(), exact = { naturalWidth: 256, naturalHeight: 256, src: 'actual-plaque-affectation' };
  bank.enemyTrophies[drop.claim.definitionId] = exact;
  const draw = recorder();
  r.renderGame(draw.context, f.state, f.mission, f.save.loadout, f.save.appearance, bank, 7, 1, false);
  assert.ok(draw.calls.some(c => c[0] === 'drawImage' && c[1] === exact), 'the named equipment remains visible');
  assert.equal(draw.calls.some(c => c[0] === 'drawImage' && c[1] === bank.hunterTrophies['trophy-spine']), false,
    'partId and objectKind are insufficient anatomical proof for this actual plaque');
  assert.equal(draw.calls.some(c => c[0] === 'drawImage' && c[1] === bank.humanSkullV270), false);

  const human = fixture(); completeRite(human, 'flay');
  const before = recorder(); r.drawHuntRiteCorpsesV77(before.context, human.state, bank, human.save.appearance);
  assert.equal(before.calls.some(c => c[0] === 'clip' && c[1] === 'evenodd'), false, 'unharvested body retains its head');
  startRite(human, 'harvest-skull');
  for (let i = 0; i < 58; i++) human.riteTick();
  const active = recorder(), ledgerBeforeDraw = JSON.stringify(human.state.huntRites);
  r.drawHuntRiteCorpsesV77(active.context, human.state, bank, human.save.appearance);
  assert.equal(JSON.stringify(human.state.huntRites), ledgerBeforeDraw, 'showing the lift cannot finish or grant the part');
  const head = active.calls.find(c => c[0] === 'drawImage' && c[1] === bank.humanSkullV270);
  assert.ok(head, 'the dedicated human asset is used by the real active gesture');
  assert.deepEqual(head.slice(2, 6), [250, 96, 746, 1060]);
  assert.equal(active.calls.filter(c => c[0] === 'drawImage' && c[1] === bank.hunterTrophies['trophy-spine']).length, 8);
  assert.equal(active.calls.some(c => c[0] === 'drawImage' && c[1] === bank.hunterTrophies['trophy-skull']), false,
    'the legacy horned alien head cannot replace the human');
  for (let i = 0; i < 100 && human.state.huntRites.operation; i++) human.riteTick();
  assert.equal(human.state.huntRites.completedEventIds.filter(id => id === 'harvest-skull:body').length, 1);
  const finished = recorder(); r.drawHuntRiteCorpsesV77(finished.context, human.state, bank, human.save.appearance);
  assert.ok(finished.calls.some(c => c[0] === 'clip' && c[1] === 'evenodd'), 'the completed receipt removes the head region from the remaining carcass');
  assert.equal(finished.calls.some(c => c[0] === 'drawImage' && c[1] === bank.humanSkullV270), false, 'the secured part no longer floats over the corpse');
});

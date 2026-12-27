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
  createEmptyHunterAssetBank, renderGame, interact, finishTrophyExtraction, captureCheckpoint, resultFor, riteSourceLabelV77,
  currentHuntFieldWorkV112, currentHuntSuspensionV271, currentHuntCarcassCarryV278, solvePlayerRigFrame, drawHunterLayeredParts, restoreCheckpoint, serializeActiveHuntCheckpoint };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77 } from './systems/ritesOfHuntV77';
export { restoreRitesRuntimeV77, huntRiteMenuSnapshotV77 } from './systems/huntRitesRuntimeV77';
export { deliverHarvestV112, harvestInventoryForV112 } from './systems/harvestInventoryV112';
export { enemyTrophyGameplayForEnemyId } from './enemyTrophyGameplayV18';
export { USER_HUNTER_VARIANTS, selectUserHunterVariant, selectUserHunterPart, userHunterVariantParts } from './userHunterVariants';
export { describeSuspendedCorpseV270 } from './systems/huntRitualPresentationV270';
export { huntSuspensionCableV271 } from './systems/huntSuspensionPresentationV271';
export const decodeStoredCheckpoint = serialized => deserializeActiveHuntCheckpoint(JSON.parse(serialized));`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  URL, document: { baseURI: 'https://hunt.test/', hidden: false, hasFocus: () => true, createElement: () => ({ width: 0, height: 0, getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = x => JSON.parse(JSON.stringify(x));
function fixture(archetype = 'colonial-marine', kill = true, variantId = null, maskId) {
  const save = r.defaultSave('2026-12-08T12:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  save.appearance = r.selectUserHunterVariant(save.appearance, variantId);
  if (maskId !== undefined) save.appearance = r.selectUserHunterPart(save.appearance, 'mask', maskId);
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance, false, false, 7, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [
    { id: 'j-tree-west', x: 1000, y: 248, width: 132, height: 376, kind: 'tree', routeId: 'canopy',
      climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] },
  ] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0 });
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
    riteTick(delta = .05) { f.state.elapsed += delta; r.updateHuntRitesV77(f.state, delta); },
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
  const calls = [], paints = [], alphaStack = [];
  const context = new Proxy({ globalAlpha: 1, canvas: { width: 1280, height: 720 },
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), measureText: text => ({ width: String(text).length * 7 }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, {
    get(target, prop) { return prop in target ? target[prop] : (...args) => {
      calls.push([prop, ...args]);
      if (prop === 'save') alphaStack.push(target.globalAlpha);
      else if (prop === 'restore') target.globalAlpha = alphaStack.pop() ?? 1;
      else paints.push({ op: prop, args, alpha: target.globalAlpha });
    }; },
    set(target, prop, value) { target[prop] = value; return true; },
  });
  return { context, calls, paints };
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

  const human = fixture(); human.save.appearance.trophyAdornmentId = 'none'; completeRite(human, 'flay');
  const before = recorder(); r.drawHuntRiteCorpsesV77(before.context, human.state, bank);
  assert.equal(before.calls.some(c => c[0] === 'clip' && c[1] === 'evenodd'), false, 'unharvested body retains its head');
  startRite(human, 'harvest-skull');
  for (let i = 0; i < 58; i++) human.riteTick();
  const active = recorder(), ledgerBeforeDraw = JSON.stringify(human.state.huntRites);
  r.drawHuntRiteCorpsesV77(active.context, human.state, bank);
  assert.equal(active.calls.some(c => c[0] === 'drawImage' && c[1] === bank.humanSkullV270), false,
    'the carcass pass cannot paint a held attachment behind its hunter');
  r.drawHunterLayeredParts(active.context, human.state, human.save.loadout, human.save.appearance, bank, 1, true);
  assert.equal(JSON.stringify(human.state.huntRites), ledgerBeforeDraw, 'showing the lift cannot finish or grant the part');
  const head = active.calls.find(c => c[0] === 'drawImage' && c[1] === bank.humanSkullV270);
  assert.ok(head, 'the dedicated human asset is used by the real active gesture');
  assert.deepEqual(head.slice(2, 6), [250, 96, 746, 1060]);
  assert.equal(active.calls.filter(c => c[0] === 'drawImage' && c[1] === bank.hunterTrophies['trophy-spine']).length, 8);
  assert.equal(active.calls.some(c => c[0] === 'drawImage' && c[1] === bank.hunterTrophies['trophy-skull']), false,
    'the legacy horned alien head cannot replace the human');
  for (let i = 0; i < 100 && human.state.huntRites.operation; i++) human.riteTick();
  assert.equal(human.state.huntRites.completedEventIds.filter(id => id === 'harvest-skull:body').length, 1);
  const finished = recorder(); r.drawHuntRiteCorpsesV77(finished.context, human.state, bank);
  assert.ok(finished.calls.some(c => c[0] === 'clip' && c[1] === 'evenodd'), 'the completed receipt removes the head region from the remaining carcass');
  assert.equal(finished.calls.some(c => c[0] === 'drawImage' && c[1] === bank.humanSkullV270), false, 'the secured part no longer floats over the corpse');
  // The cut ends before the hunter finishes securing the awarded specimen.
  const victory = human.state.fieldTrophyVictoryV282;
  assert.equal(human.state.huntRites.operation, null);
  assert.equal(victory?.variant, 'secure');
  assert.equal(victory.elapsed, 0);
  assert.equal(victory.duration, .36);
  const items = plain(human.state.huntRites.specimensV112);
  assert.equal(items.length, 1);
  assert.equal(victory.specimenId, items[0].id);
  assert.equal(victory.receiptId, items[0].id);
  const heldHeads = () => {
    const layer = recorder();
    r.drawHunterLayeredParts(layer.context, human.state, human.save.loadout, human.save.appearance, bank, 1, true);
    return layer.calls.filter(c => c[0] === 'drawImage' && c[1] === bank.humanSkullV270).length;
  };
  assert.equal(heldHeads(), 1, 'one head passes from the cut to the victory pose');
  human.riteTick(victory.duration - .001);
  assert.equal(heldHeads(), 1, 'the specimen stays in the grip through the final millisecond');
  human.riteTick(victory.duration - human.state.fieldTrophyVictoryV282.elapsed);
  assert.equal(human.state.fieldTrophyVictoryV282, null);
  assert.equal(heldHeads(), 0, 'the exact end of the pose frees the grip');
  assert.deepEqual(plain(human.state.huntRites.specimensV112), items);
  assert.equal(human.state.huntRites.completedEventIds.filter(id => id === 'harvest-skull:body').length, 1);
});

test('mid-extraction draws the held skull over native and custom legs and armor, with the gripping hand in front', () => {
  for (const variantId of [null, 'series03-bone-shield-spear', 'series03-gold-trophy-red-cape']) {
    const f = fixture('colonial-marine', true, variantId), bank = artBank(), appearance = f.save.appearance;
    appearance.trophyAdornmentId = 'none'; appearance.skinPatternIdV146 = undefined;
    appearance.chromaticsV113 = null; appearance.piecesV146 = {};
    const image = id => ({ fixtureId: id, src: `fixture:${id}`, width: 256, height: 384,
      complete: true, naturalWidth: 256, naturalHeight: 384 });
    let leg, armor, hand;
    if (variantId) {
      const parts = r.userHunterVariantParts(appearance);
      appearance.userVariant.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
      for (const part of parts) bank.hunterUserVariants[part.id] = image(part.id);
      leg = bank.hunterUserVariants[parts.find(part => part.slot === 'thigh-front').id];
      armor = bank.hunterUserVariants[parts.find(part => part.slot === 'chest').id];
      hand = bank.hunterUserVariants[parts.find(part => part.slot === 'hand-front').id];
    } else {
      for (const part of Object.keys(bank.hunterBodyParts)) bank.hunterBodyParts[part] = image(part);
      bank.hunterArmor.knee = image('native-knee-plate');
      leg = bank.hunterBodyParts['thigh-front']; armor = bank.hunterArmor.knee; hand = bank.hunterBodyParts['hand-front'];
    }
    startRite(f, 'harvest-skull'); while (r.currentHuntFieldWorkV112(f.state).progress < .62) f.riteTick();
    const draw = recorder(); r.drawHunterLayeredParts(draw.context, f.state,
      { ...f.save.loadout, weaponIds: [], gearIds: [] }, appearance, bank, 1, true);
    const images = draw.calls.filter(([op]) => op === 'drawImage').map(([, image]) => image);
    const headIndex = images.indexOf(bank.humanSkullV270);
    assert.ok(headIndex > images.lastIndexOf(leg) && images.lastIndexOf(leg) >= 0, `${variantId ?? 'native'}: head clears the knee`);
    assert.ok(headIndex > images.lastIndexOf(armor) && images.lastIndexOf(armor) >= 0, `${variantId ?? 'native'}: armor cannot hide the head`);
    assert.ok(images.lastIndexOf(hand) > headIndex, `${variantId ?? 'native'}: fingers cover the held head`);
    assert.equal(images.filter(image => image === bank.humanSkullV270).length, 1, 'one anatomical head per actor');
    assert.equal(images.filter(image => image === bank.hunterTrophies['trophy-spine']).length, 8);
  }
});

test('the actual hunt solver plants each selected anatomy before solving the working hand', () => {
  const variants = r.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints);
  assert.ok(variants.length >= 76);
  const point = (frame, bone) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture('colonial-marine', true, variant.id), p = f.state.player;
    p.facing = facing;
    const corpse = f.state.huntRites.corpses[0];
    corpse.x = p.x + p.width / 2 + facing * 30; f.enemy.x = corpse.x - f.enemy.width / 2;
    f.state.elapsed = 0;
    const standing = r.solvePlayerRigFrame(f.state, p, undefined, undefined, f.save.appearance);
    f.state.elapsed = 1;
    startRite(f, 'flay'); for (let i = 0; i < 30; i++) f.riteTick();
    const frame = r.solvePlayerRigFrame(f.state), work = r.currentHuntFieldWorkV112(f.state);
    assert.ok(work); assert.equal(work.facing, facing);
    for (const foot of ['footFront', 'footBack']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) {
      assert.ok(Math.abs(frame.bones[foot][key] - standing.bones[foot][key]) < 1e-6, `${variant.id}/${facing}: planted ${foot}.${key}`);
    }
    for (const [upper, lower] of [['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'],
      ['legFrontUpper', 'legFrontLower'], ['legFrontLower', 'footFront']]) {
      assert.ok(Math.abs(distance(point(frame, upper), point(frame, lower)) -
        distance(point(standing, upper), point(standing, lower))) < 1e-6, `${variant.id}: authored ${upper} length`);
    }
    assert.ok(distance(frame.anchors.handGrip, work.workPoint) <= 13, `${variant.id}: visible blade reaches the actual corpse`);
    assert.deepEqual(frame, r.solvePlayerRigFrame(f.state, p, undefined, undefined, f.save.appearance),
      'simulation appearance and explicit render appearance resolve the same frame');
  }
});

test('native admission uses selected arm proportions and refreshes the cosmetic choice even while paused', () => {
  for (const [variantId, offset, customAccepts] of [
    ['series03-bone-shield-spear', 58, false], ['ref10-heavy-cannon-statue', 69, true],
  ]) {
    const f = fixture(), corpse = f.state.huntRites.corpses[0];
    corpse.x = f.state.player.x + f.state.player.width / 2 + offset;
    f.enemy.x = corpse.x - f.enemy.width / 2;
    assert.equal(r.riteRuntimeOptionsV112(f.state).worksiteReachable(corpse), !customAccepts);
    f.save.appearance = r.selectUserHunterVariant(f.save.appearance, variantId);
    f.state.paused = true; f.tick();
    assert.equal(f.state.fieldWorkAppearanceV270, f.save.appearance);
    f.state.paused = false;
    const options = r.riteRuntimeOptionsV112(f.state);
    assert.equal(options.worksiteReachable(corpse), customAccepts, `${variantId}: admission follows this anatomy`);
    const started = r.startHuntRiteV77(f.state.huntRites, 'body', 'flay', r.riteContextV77(f.state));
    assert.equal(started.accepted, customAccepts, started.message);
  }
});

function savedFlay() {
  const variant = 'series03-bone-shield-spear';
  const original = fixture('colonial-marine', true, variant);
  startRite(original, 'flay'); original.riteTick();
  const checkpoint = r.captureCheckpoint(original.state, 'resume');
  assert.equal('fieldWorkAppearanceV270' in checkpoint, false);
  const encoded = JSON.stringify(r.serializeActiveHuntCheckpoint(checkpoint, 0));
  assert.equal(encoded.includes('fieldWorkAppearanceV270'), false);
  // Only the identity of the physical mask shares the preset's prefix.
  const maskId = original.state.player.biomaskV1.maskId;
  assert.equal(maskId, variant + '-mask');
  const stored = JSON.parse(encoded);
  assert.equal(stored.checkpoint.player.biomaskV1.maskId, maskId);
  delete stored.checkpoint.player.biomaskV1.maskId;
  assert.equal(JSON.stringify(stored).includes(variant), false);
  const decoded = r.decodeStoredCheckpoint(encoded);
  assert.ok(decoded);
  assert.deepEqual(plain(decoded.checkpoint.player.biomaskV1), plain(checkpoint.player.biomaskV1));
  return decoded.checkpoint;
}

test('a different cosmetic preset wearing the saved mask can resume the same field gesture', () => {
  const checkpoint = savedFlay();
  const maskId = checkpoint.player.biomaskV1.maskId;
  const resumed = fixture('colonial-marine', true, 'series03-gold-trophy-red-cape', maskId);
  assert.equal(resumed.state.player.biomaskV1.maskId, maskId);
  const state = r.restoreCheckpoint(resumed.state, checkpoint, 'resume');
  assert.match(state.message, /Chasse restaurée/);
  assert.equal(state.elapsed, checkpoint.elapsed);
  assert.equal(state.fieldWorkAppearanceV270, resumed.save.appearance);
  assert.equal(state.fieldWorkAppearanceV270.userVariant.variantId, 'series03-gold-trophy-red-cape');
  assert.deepEqual(plain(state.player.biomaskV1), plain(checkpoint.player.biomaskV1));
  assert.deepEqual(plain(state.huntRites.operation), plain(checkpoint.huntRites.operation));
  assert.deepEqual(plain(state.huntRites.completedEventIds), plain(checkpoint.huntRites.completedEventIds));
});

test('a missing or different physical mask refuses the checkpoint without applying its field gesture', () => {
  const checkpoint = savedFlay();
  for (const maskId of [null, 'series03-black-panther-horned-leader-mask']) {
    const current = fixture('colonial-marine', true, 'series03-gold-trophy-red-cape', maskId);
    const mask = plain(current.state.player.biomaskV1), elapsed = current.state.elapsed;
    assert.equal(mask?.maskId ?? null, maskId);
    assert.notEqual(maskId, checkpoint.player.biomaskV1.maskId);
    const refused = r.restoreCheckpoint(current.state, checkpoint, 'resume');
    assert.equal(refused.paused, true);
    assert.match(refused.message, /biomask enregistré ne correspond pas/);
    assert.equal(refused.elapsed, elapsed);
    assert.equal(refused.fieldWorkAppearanceV270, current.save.appearance);
    assert.deepEqual(plain(refused.player.biomaskV1), mask);
    assert.equal(refused.huntRites.operation, null);
  }
});

test('field work stows cosmetic hand props and removes the blade before the skull occupies that hand', () => {
  for (const [variantId, slot] of [['series03-bone-shield-spear', 'shield'], ['series03-gold-trophy-red-cape', 'held-trophy']]) {
    const f = fixture('colonial-marine', true, variantId), appearance = f.save.appearance;
    const parts = r.userHunterVariantParts(appearance), carried = parts.find(part => part.slot === slot);
    assert.ok(carried);
    appearance.userVariant.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
    const originalSelection = JSON.stringify(appearance), bank = artBank();
    for (const part of parts) bank.hunterUserVariants[part.id] = {
      fixtureId: part.id, width: 256, height: 384, complete: true, naturalWidth: 256, naturalHeight: 384,
    };
    startRite(f, 'harvest-skull');
    for (const progress of [.3, .62]) {
      while (r.currentHuntFieldWorkV112(f.state).progress < progress) f.riteTick();
      const draw = recorder();
      r.drawHunterLayeredParts(draw.context, f.state, { ...f.save.loadout, weaponIds: [], gearIds: [] }, appearance, bank, 1, true);
      assert.equal(draw.calls.some(([op, img]) => op === 'drawImage' && img?.fixtureId === carried.id), false);
      const blade = draw.paints.find(paint => paint.op === 'fillRect' && paint.args.join(',') === '-4,-2.5,7,5');
      assert.ok(blade); assert.equal(blade.alpha > 0, progress < .44, 'blade is visible for incision and stowed during lift');
      if (progress < .44) {
        const handle = draw.calls.findIndex(([op, ...args]) => op === 'fillRect' && args.join(',') === '-4,-2.5,7,5');
        const front = parts.find(part => part.slot === 'hand-front');
        const fingers = draw.calls.findLastIndex(([op, img]) => op === 'drawImage' && img?.fixtureId === front.id);
        assert.ok(fingers > handle, 'the real fingers cover the tool grip rather than the handle covering the hand');
      }
    }
    f.state.damageTaken++; f.riteTick(); assert.equal(f.state.huntRites.operation, null);
    const released = recorder();
    r.drawHunterLayeredParts(released.context, f.state, { ...f.save.loadout, weaponIds: [], gearIds: [] }, appearance, bank, 1, true);
    assert.ok(released.calls.some(([op, img]) => op === 'drawImage' && img?.fixtureId === carried.id), `${slot} returns when hands are released`);
    assert.equal(JSON.stringify(appearance), originalSelection, 'stowing does not change the selected equipment');
  }
});

test('native cutting bursts originate at the incision on the body for flaying and skull harvest', () => {
  for (const action of ['flay', 'harvest-skull']) {
    const f = fixture('colonial-marine', true, 'series03-bone-shield-spear'); startRite(f, action);
    let found = false;
    for (let i = 0; i < 30 && !found; i++) {
      const work = r.currentHuntFieldWorkV112(f.state);
      f.state.goreParticles = []; f.riteTick();
      if (!f.state.goreParticles.length) continue;
      assert.ok(f.state.goreParticles.every(p => p.x === work.incisionPoint.x && p.y === work.incisionPoint.y), action);
      assert.ok(Math.abs(work.incisionPoint.y - (f.state.huntRites.corpses[0].y - 20)) > 1, 'fixture distinguishes the anatomical point from the previous generic offset');
      found = true;
    }
    assert.equal(found, true, `${action}: real work stroke emitted`);
  }
});

test('native V272 cut accents and skull separation are independent of frame partition and tool wear', () => {
  function collect(action, seconds, condition = 100, reducedGore = false) {
    const f = fixture(); f.state.riteToolInitialConditionV112 = condition;
    f.state.reducedGore = reducedGore; startRite(f, action);
    const bursts = [], sounds = [], startedAt = f.state.elapsed;
    for (let i = 0; i < 1000 && f.state.huntRites.operation; i++) {
      const before = r.currentHuntFieldWorkV112(f.state);
      f.state.goreParticles = []; f.state.soundEvents = []; f.state.elapsed += seconds;
      r.updateHuntRitesV77(f.state, seconds);
      const currentSounds = f.state.soundEvents.filter(sound => sound === 'field-work' || sound === 'field-secure');
      sounds.push(...currentSounds);
      assert.equal(currentSounds.includes('field-work'), f.state.goreParticles.length > 0,
        'the physical cut and its quiet work sound share one simulation event');
      if (f.state.goreParticles.length) {
        assert.ok(f.state.goreParticles.every(p => Math.hypot(p.x - before.incisionPoint.x,
          p.y - before.incisionPoint.y) < 1e-8), 'all accents originate at the fixed incision');
        bursts.push({ progress: before.progress, particles: plain(f.state.goreParticles).map(p => ({
          ...p, x: +p.x.toFixed(7), y: +p.y.toFixed(7), previousX: +p.previousX.toFixed(7), previousY: +p.previousY.toFixed(7),
        })) });
      }
    }
    assert.equal(f.state.huntRites.operation, null);
    assert.equal(f.state.huntRites.completedEventIds.filter(id => id === `${action}:body`).length, 1);
    assert.equal(f.state.huntRites.specimensV112.filter(item => item.partId === 'skull').length,
      action === 'harvest-skull' ? 1 : 0);
    assert.deepEqual(sounds, ['field-work', 'field-work', 'field-work', 'field-secure']);
    f.state.goreParticles = []; f.riteTick();
    assert.equal(f.state.goreParticles.length, 0, 'settling the receipt does not repeat the separation');
    return { bursts, duration: f.state.elapsed - startedAt };
  }
  for (const action of ['flay', 'harvest-skull']) {
    const normal = collect(action, 1 / 60), coarse = collect(action, .09), worn = collect(action, .05, 20);
    const counts = action === 'harvest-skull' ? [5, 5, 22] : [5, 5, 5];
    assert.deepEqual(normal.bursts.map(burst => burst.particles.length), counts);
    assert.deepEqual(coarse.bursts.map(burst => burst.particles), normal.bursts.map(burst => burst.particles));
    assert.deepEqual(worn.bursts.map(burst => burst.particles), normal.bursts.map(burst => burst.particles));
    assert.ok(worn.duration > normal.duration * 1.4, 'tool wear slows the admitted operation, not the number of cuts');
    if (action === 'harvest-skull') assert.ok(normal.bursts.every(burst => burst.progress < .44),
      'no new blood cuts are emitted while the head is already held above the body');
    assert.deepEqual(collect(action, .05, 100, true).bursts.map(burst => burst.particles.length), [3, 3, 3]);
  }
});

test('native V272 field work freezes contacts in reduced motion and resumes without replaying cut effects', () => {
  const f = fixture(); f.state.reducedMotionV270 = true; startRite(f, 'flay');
  for (let i = 0; i < 18; i++) f.riteTick();
  const firstWork = r.currentHuntFieldWorkV112(f.state), firstFrame = plain(r.solvePlayerRigFrame(f.state));
  assert.equal(firstWork.stroke, 0);
  for (let i = 0; i < 7; i++) f.riteTick();
  const laterWork = r.currentHuntFieldWorkV112(f.state), laterFrame = plain(r.solvePlayerRigFrame(f.state));
  assert.equal(laterWork.stroke, 0);
  assert.deepEqual(laterFrame.bones.handFront, firstFrame.bones.handFront);
  assert.deepEqual(laterFrame.bones.handBack, firstFrame.bones.handBack);
  assert.deepEqual(laterFrame.bones.footFront, firstFrame.bones.footFront);
  f.state.reducedMotionV270 = false;
  assert.deepEqual(plain(r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined,
    f.save.appearance, true)).bones.handFront, laterFrame.bones.handFront,
  'an explicit renderer preference also steadies the operation');
  f.state.reducedMotionV270 = true;
  const checkpoint = r.captureCheckpoint(f.state, 'resume');
  const resumed = fixture(); resumed.state.reducedMotionV270 = true;
  resumed.state = r.restoreCheckpoint(resumed.state, checkpoint, 'resume');
  assert.equal(resumed.state.huntRites.operation.elapsed, f.state.huntRites.operation.elapsed);
  assert.deepEqual(plain(r.solvePlayerRigFrame(resumed.state)).bones.handFront, laterFrame.bones.handFront);
  resumed.state.goreParticles = [];
  r.updateHuntRitesV77(resumed.state, 0);
  assert.equal(resumed.state.goreParticles.length, 0, 'restoring the same clock emits no old cut');
  resumed.state.paused = true;
  const paused = JSON.stringify({ player: resumed.state.player, rites: resumed.state.huntRites, blood: resumed.state.goreParticles });
  resumed.tick(30);
  assert.equal(JSON.stringify({ player: resumed.state.player, rites: resumed.state.huntRites, blood: resumed.state.goreParticles }), paused);
  resumed.state.paused = false; resumed.state.damageTaken++; resumed.riteTick();
  assert.equal(resumed.state.huntRites.operation, null);
  assert.equal(resumed.state.huntRites.completedEventIds.includes('flay:body'), false);
  assert.equal(resumed.state.goreParticles.length, 0, 'an interruption cannot masquerade as a final cut');
});

test('a suspended native carcass drips from its head, then from its remaining neck after a real skull receipt', () => {
  for (const skullRemoved of [false, true]) {
    const f = fixture(); if (skullRemoved) completeRite(f, 'harvest-skull');
    completeRite(f, 'flay'); completeRite(f, 'carry'); completeRite(f, 'hang');
    const corpse = f.state.huntRites.corpses[0];
    f.state.elapsed = (Math.floor(f.state.elapsed * 1.5) + 1) / 1.5 + .001;
    const pose = r.describeSuspendedCorpseV270({ corpse, width: f.enemy.width, height: f.enemy.height, elapsed: f.state.elapsed });
    assert.ok(pose);
    const origin = skullRemoved ? pose.neck : pose.head;
    f.state.goreParticles = []; r.updateHuntRitesV77(f.state, .05);
    assert.equal(f.state.goreParticles.length, 1);
    assert.equal(f.state.goreParticles[0].x, origin.x); assert.equal(f.state.goreParticles[0].y, origin.y);
    assert.notDeepEqual(plain(pose.neck), plain(pose.head), 'the two emitters are spatially distinct');
  }
});

test('a relocated structural socket keeps the confirmed cable, body and saved anchor together without repeating the hang', () => {
  const f = fixture(); completeRite(f, 'flay'); completeRite(f, 'carry'); completeRite(f, 'hang');
  const original = plain(f.state.huntRites), oldAnchor = original.corpses[0].hangingAt;
  f.state.world.climbables[0].x += 24; f.state.world.climbables[0].y -= 18;
  r.syncCarcassTransportV112(f.state);
  const corpse = f.state.huntRites.corpses[0];
  assert.deepEqual(plain(corpse.hangingAt), { x: oldAnchor.x + 24, y: oldAnchor.y - 18 });
  assert.equal(corpse.x, corpse.hangingAt.x); assert.equal(corpse.y, corpse.hangingAt.y + 82);
  assert.equal(f.enemy.x + f.enemy.width / 2, corpse.x); assert.equal(f.enemy.y + f.enemy.height, corpse.y);
  const pose = r.describeSuspendedCorpseV270({ corpse, width: f.enemy.width, height: f.enemy.height, elapsed: f.state.elapsed });
  assert.deepEqual(plain(pose.anchor), plain(corpse.hangingAt));
  assert.equal(corpse.suspendedAtV270, original.corpses[0].suspendedAtV270);
  assert.equal(f.state.huntRites.honorDelta, original.honorDelta);
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), original.completedEventIds);
  const saved = r.captureCheckpoint(f.state, 'resume');
  // The rite ledger is restored against this authored geometry. The global
  // mission decoder intentionally rebuilds the canonical map, not our moved fixture tree.
  const restored = r.restoreRitesRuntimeV77(plain(saved.huntRites), saved.huntRites.runId, f.mission.id,
    saved.enemies, saved.elapsed, r.riteSourceLabelV77, r.riteRuntimeOptionsV112(f.state));
  assert.ok(restored); assert.deepEqual(plain(restored.corpses[0].hangingAt), plain(corpse.hangingAt));
  const stable = JSON.stringify(f.state.huntRites); r.syncCarcassTransportV112(f.state);
  assert.equal(JSON.stringify(f.state.huntRites), stable, 'reconciling the same geometry is idempotent');
});

test('native hauling pauses, cancels and resumes its saved progress before one attachment receipt', () => {
  const f = fixture(); completeRite(f, 'flay'); completeRite(f, 'carry');
  const rewards = JSON.stringify({ honor: f.state.honor, drops: f.state.regularTrophyDrops,
    specimens: f.state.huntRites.specimensV112, inventory: f.save.inventory });
  startRite(f, 'hang'); for (let i = 0; i < 15; i++) f.riteTick();
  const hauling = r.currentHuntSuspensionV271(f.state); assert.ok(hauling);
  assert.equal(hauling.duration, 2.5); assert.equal(hauling.supportId, r.riteRuntimeOptionsV112(f.state).supports[0].id);
  assert.equal(r.currentHuntFieldWorkV112(f.state), null, 'the dedicated suspension gesture owns hang');
  const pausedFrame = plain(r.solvePlayerRigFrame(f.state)); f.state.paused = true;
  const paused = JSON.stringify({ elapsed: f.state.elapsed, player: f.state.player, rites: f.state.huntRites });
  f.tick(90);
  const draw = recorder(); r.drawHunterLayeredParts(draw.context, f.state, f.save.loadout, f.save.appearance, artBank(), 1, false);
  assert.equal(JSON.stringify({ elapsed: f.state.elapsed, player: f.state.player, rites: f.state.huntRites }), paused);
  assert.deepEqual(plain(r.solvePlayerRigFrame(f.state)), pausedFrame);
  assert.equal(r.currentHuntSuspensionV271(f.state, { ...f.state.player }), null, 'a different actor cannot borrow this operation');
  const companion = { ...f.state, player: { ...f.state.player }, huntRites: { ...f.state.huntRites, operation: null } };
  assert.equal(r.currentHuntSuspensionV271(companion), null, 'the companion facade has no hauling gesture');

  f.state.paused = false; f.state.damageTaken++; f.riteTick();
  assert.equal(f.state.huntRites.operation, null); assert.equal(r.currentHuntSuspensionV271(f.state), null);
  assert.equal(f.state.huntRites.corpses[0].supportId, null); assert.equal(f.state.huntRites.corpses[0].suspendedAtV270, undefined);
  assert.equal(f.state.huntRites.completedEventIds.includes('hang:body'), false);
  startRite(f, 'hang'); for (let i = 0; i < 18; i++) f.riteTick();
  const snapshot = r.captureCheckpoint(f.state, 'resume'), beforeRestore = plain(r.solvePlayerRigFrame(f.state));
  const restored = r.restoreRitesRuntimeV77(plain(snapshot.huntRites), snapshot.huntRites.runId, f.mission.id,
    snapshot.enemies, snapshot.elapsed, r.riteSourceLabelV77, r.riteRuntimeOptionsV112(f.state));
  assert.ok(restored); f.state.huntRites = restored;
  assert.equal(f.state.huntRites.operation.elapsed, snapshot.huntRites.operation.elapsed);
  assert.deepEqual(plain(r.solvePlayerRigFrame(f.state)), beforeRestore, 'the restored operation resumes the same grip and effort');
  const elapsedAtResume = f.state.huntRites.operation.elapsed;
  let resumedSeconds = 0;
  for (let i = 0; i < 100 && f.state.huntRites.operation; i++) { f.riteTick(); resumedSeconds += .05; }
  assert.equal(f.state.huntRites.operation, null);
  assert.ok(Math.abs(elapsedAtResume + resumedSeconds - 2.5) <= .050001, 'presentation adds no time to the admitted rite');
  assert.equal(r.currentHuntSuspensionV271(f.state), null);
  assert.equal(f.state.huntRites.completedEventIds.filter(id => id === 'hang:body').length, 1);
  assert.equal(f.state.huntRites.corpses.length, 1); assert.equal(f.state.enemies.length, 1);
  assert.equal(JSON.stringify({ honor: f.state.honor, drops: f.state.regularTrophyDrops,
    specimens: f.state.huntRites.specimensV112, inventory: f.save.inventory }), rewards);
  const completed = JSON.stringify(f.state.huntRites); r.syncCarcassTransportV112(f.state);
  r.drawHunterLayeredParts(recorder().context, f.state, f.save.loadout, f.save.appearance, artBank(), 1, false);
  assert.equal(JSON.stringify(f.state.huntRites), completed, 'post-completion rendering cannot repeat the receipt');
});

test('native hauling keeps its palms and stowed props through interruption, then frees the hands after a real drop', () => {
  for (const variantId of [null, 'series03-bone-shield-spear', 'series03-gold-trophy-red-cape']) for (const facing of [-1, 1]) {
    const f = fixture('colonial-marine', true, variantId), bank = artBank(), selected = f.save.appearance;
    selected.trophyAdornmentId = 'none'; selected.skinPatternIdV146 = undefined;
    selected.chromaticsV113 = null; selected.piecesV146 = {};
    const image = id => ({ fixtureId: id, src: `fixture:${id}`, width: 256, height: 384,
      complete: true, naturalWidth: 256, naturalHeight: 384 });
    let armor, front, back, carried;
    if (variantId) {
      const parts = r.userHunterVariantParts(selected);
      selected.userVariant.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
      for (const part of parts) bank.hunterUserVariants[part.id] = image(part.id);
      const sprite = slot => bank.hunterUserVariants[parts.find(part => part.slot === slot).id];
      armor = sprite('chest'); front = sprite('hand-front'); back = sprite('hand-back');
      carried = sprite(variantId.includes('shield') ? 'shield' : 'held-trophy');
    } else {
      for (const part of Object.keys(bank.hunterBodyParts)) bank.hunterBodyParts[part] = image(part);
      bank.hunterArmor.knee = image('native-knee-plate');
      armor = bank.hunterArmor.knee; front = bank.hunterBodyParts['hand-front']; back = bank.hunterBodyParts['hand-back'];
    }
    completeRite(f, 'flay'); completeRite(f, 'carry');
    f.state.player.facing = facing;
    f.state.world.climbables[0].x += facing < 0 ? -52 : 0;
    r.syncCarcassTransportV112(f.state);
    startRite(f, 'hang'); for (let i = 0; i < 15; i++) f.riteTick();
    const suspension = r.currentHuntSuspensionV271(f.state), frame = r.solvePlayerRigFrame(f.state);
    assert.ok(suspension); assert.equal(suspension.facing, facing);
    const cable = r.huntSuspensionCableV271(suspension, frame), draw = recorder();
    const original = JSON.stringify({ player: f.state.player, rites: f.state.huntRites, selected });
    r.drawHunterLayeredParts(draw.context, f.state, { ...f.save.loadout, weaponIds: [], gearIds: [] }, selected, bank, 1, false);
    assert.equal(JSON.stringify({ player: f.state.player, rites: f.state.huntRites, selected }), original);
    const cableIndex = draw.calls.findIndex((call, index) => call[0] === 'moveTo' && call[1] === cable.anchor.x && call[2] === cable.anchor.y &&
      draw.calls[index + 1]?.[0] === 'lineTo' && draw.calls[index + 1][1] === cable.frontGrip.x && draw.calls[index + 1][2] === cable.frontGrip.y &&
      draw.calls[index + 2]?.[0] === 'lineTo' && draw.calls[index + 2][1] === cable.backGrip.x && draw.calls[index + 2][2] === cable.backGrip.y);
    const layerIndex = sprite => draw.calls.findLastIndex(([op, img]) => op === 'drawImage' && img === sprite);
    assert.ok(cableIndex > layerIndex(armor) && layerIndex(armor) >= 0, `${variantId ?? 'native'}/${facing}: cable clears the armor`);
    assert.ok(layerIndex(front) > cableIndex && layerIndex(back) > cableIndex, 'both palms cover the strand at their solved contact');
    if (carried) assert.equal(layerIndex(carried), -1, 'a shield or carried trophy cannot occupy a hauling hand');
    f.state.damageTaken++; f.riteTick();
    assert.equal(r.currentHuntSuspensionV271(f.state), null);
    assert.equal(f.state.huntRites.carryingCorpseId, 'body', 'an interrupted hoist keeps the admitted carried body');
    assert.equal(r.currentHuntCarcassCarryV278(f.state)?.corpseId, 'body', 'the transport grasp resumes after the interrupted hoist');
    const interrupted = recorder(); r.drawHunterLayeredParts(interrupted.context, f.state,
      { ...f.save.loadout, weaponIds: [], gearIds: [] }, selected, bank, 1, false);
    assert.equal(interrupted.calls.some(call => call[0] === 'moveTo' && call[1] === cable.anchor.x && call[2] === cable.anchor.y), false);
    if (carried) assert.equal(interrupted.calls.some(([op, img]) => op === 'drawImage' && img === carried), false,
      'hands still pulling the body cannot also hold a shield or trophy');
    assert.equal(f.state.huntRites.completedEventIds.includes('hang:body'), false);
    completeRite(f, 'drop');
    assert.equal(f.state.huntRites.carryingCorpseId, null);
    assert.equal(r.currentHuntCarcassCarryV278(f.state), null, 'the native drop releases both hands');
    const released = recorder(); r.drawHunterLayeredParts(released.context, f.state,
      { ...f.save.loadout, weaponIds: [], gearIds: [] }, selected, bank, 1, false);
    assert.equal(released.calls.some(call => call[0] === 'moveTo' && call[1] === cable.anchor.x && call[2] === cable.anchor.y), false);
    if (carried) assert.ok(released.calls.some(([op, img]) => op === 'drawImage' && img === carried));
    assert.equal(f.state.huntRites.completedEventIds.includes('hang:body'), false);
  }
});

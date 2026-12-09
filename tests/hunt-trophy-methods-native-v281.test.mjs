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
  huntCorpseSkullRemovedV274, huntCorpseLimbRemovedV281, drawHarvestedSkullInHandV270,
  currentHuntFieldWorkV112, currentHuntSuspensionV271, currentHuntCarcassCarryV278, solvePlayerRigFrame, drawHunterLayeredParts, restoreCheckpoint, serializeActiveHuntCheckpoint };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77, riteOperationSecondsV77 } from './systems/ritesOfHuntV77';
export { restoreRitesRuntimeV77, huntRiteMenuSnapshotV77 } from './systems/huntRitesRuntimeV77';
export { deliverHarvestV112, harvestInventoryForV112 } from './systems/harvestInventoryV112';
export { enemyTrophyGameplayForEnemyId } from './enemyTrophyGameplayV18';
export { USER_HUNTER_VARIANTS, selectUserHunterVariant, userHunterVariantParts } from './userHunterVariants';
export { describeSuspendedCorpseV270 } from './systems/huntRitualPresentationV270';
export { huntSuspensionCableV271 } from './systems/huntSuspensionPresentationV271';
export const decodeStoredCheckpoint = serialized => deserializeActiveHuntCheckpoint(JSON.parse(serialized));`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true, createElement: () => ({ width: 0, height: 0, getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = x => JSON.parse(JSON.stringify(x));
function fixture(archetype = 'colonial-marine', kill = true, variantId = null) {
  const save = r.defaultSave('2026-12-08T12:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  save.appearance = r.selectUserHunterVariant(save.appearance, variantId);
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
function startRite(f, action, methodV281) {
  const options = r.riteRuntimeOptionsV112(f.state);
  const started = r.startHuntRiteV77(f.state.huntRites, 'body', action, r.riteContextV77(f.state), { supportId: options.supports[0]?.id, methodV281 });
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

test('native quick/careful clocks, preview quality and settled specimen agree without changing the existing main trophy', () => {
  const results=[];
  for(const method of ['quick','careful']){
    const f=fixture();completeRite(f,'analyze');
    const original=plain({drops:f.state.regularTrophyDrops,honor:f.state.honor});
    const menu=r.huntRiteMenuSnapshotV77(f.state.huntRites,r.riteContextV77(f.state).actor,'body',true,r.riteRuntimeOptionsV112(f.state));
    const preview=menu.parts.find(part=>part.action==='harvest-head').methodsV281.find(entry=>entry.method===method);
    assert.equal(preview.available,true,preview.reason);startRite(f,'harvest-head',method);
    const technique=f.state.huntRites.operation.techniqueV281,startedAt=f.state.elapsed;
    while(f.state.huntRites.operation&&f.state.elapsed-startedAt<20){
      const work=r.currentHuntFieldWorkV112(f.state);assert.equal(work.methodV281,method);assert.equal(work.techniqueV281,technique);
      f.riteTick();
    }
    assert.equal(f.state.huntRites.operation,null);
    const item=f.state.huntRites.specimensV112[0];assert.equal(item.quality,preview.quality);assert.equal(item.methodV281,method);
    assert.equal(item.stage,'raw');assert.equal(item.techniqueV281,technique);
    const seconds=f.state.elapsed-startedAt;assert.ok(Math.abs(seconds-preview.seconds)<=.051,`${seconds} vs ${preview.seconds}`);
    assert.deepEqual(plain({drops:f.state.regularTrophyDrops,honor:f.state.honor}),original);
    assert.equal(r.startHuntRiteV77(f.state.huntRites,'body','harvest-skull',r.riteContextV77(f.state)).accepted,false);
    results.push({seconds,quality:item.quality});
  }
  assert.ok(results[1].seconds>results[0].seconds*2);assert.ok(results[1].quality>results[0].quality);
});

test('each native held piece and corpse mask switch together at the admitted method’s release boundary', () => {
  for(const method of ['quick','careful'])for(const action of ['harvest-skull','harvest-head','harvest-spine','harvest-limb']){
    const f=fixture(),assets=artBank();startRite(f,action,method);
    const base=r.riteOperationSecondsV77(action,'colonial-marine');
    const release=r.currentHuntFieldWorkV112(f.state).releaseProgress;
    for(const offset of [-1e-4,1e-4]){
      f.state.huntRites.operation.elapsed=(release+offset)*base;
      const work=r.currentHuntFieldWorkV112(f.state),record=recorder();
      const frame=r.solvePlayerRigFrame(f.state);
      assert.equal(r.drawHarvestedSkullInHandV270(record.context,f.state,assets,frame,work),offset>0);
      assert.equal(r.huntCorpseSkullRemovedV274(f.state,'body'),offset>0&&['harvest-skull','harvest-head'].includes(action));
      assert.equal(r.huntCorpseLimbRemovedV281(f.state,'body'),offset>0&&action==='harvest-limb');
      const draws=record.calls.filter(call=>call[0]==='drawImage');
      if(offset<0){assert.equal(draws.length,0);continue;}
      const sources=draws.map(call=>call[1].src);
      if(action==='harvest-skull'){assert.equal(sources.filter(src=>src==='separate-spine').length,8);assert.ok(sources.includes('dedicated-human-skull'));}
      if(action==='harvest-spine'){assert.equal(draws.length,8);assert.ok(sources.every(src=>src==='separate-spine'));}
      if(action==='harvest-head'||action==='harvest-limb'){
        assert.deepEqual(sources,['human-flayed']);
        assert.deepEqual(draws[0].slice(2,6),action==='harvest-head'?[410,1144,190,195]:[323,1180,112,334]);
      }
    }
  }
});

test('interrupting a careful native take cancels its hand attachment without an inventory reward or anatomical receipt', () => {
  for(const action of ['harvest-head','harvest-spine','harvest-limb']){
    const f=fixture();startRite(f,action,'careful');
    const work=r.currentHuntFieldWorkV112(f.state);
    f.state.huntRites.operation.elapsed=r.riteOperationSecondsV77(action,'colonial-marine')*(work.releaseProgress+.03);
    r.hurtPlayer(f.state,5,f.mission);f.riteTick();
    assert.equal(f.state.huntRites.operation,null);assert.equal(r.currentHuntFieldWorkV112(f.state),null);
    assert.equal(f.state.huntRites.specimensV112.length,0);
    assert.equal(f.state.huntRites.completedEventIds.includes(`${action}:body`),false);
    assert.equal(r.huntCorpseSkullRemovedV274(f.state,'body'),false);assert.equal(r.huntCorpseLimbRemovedV281(f.state,'body'),false);
  }
});

test('a saved native careful operation resumes the same method, duration, choreography and progress', () => {
  const f=fixture();startRite(f,'harvest-head','careful');for(let i=0;i<32;i++)f.riteTick();
  const before=plain(r.currentHuntFieldWorkV112(f.state));const snapshot=r.captureCheckpoint(f.state,'resume');
  const restored=r.restoreRitesRuntimeV77(plain(snapshot.huntRites),snapshot.huntRites.runId,f.mission.id,
    snapshot.enemies,snapshot.elapsed,r.riteSourceLabelV77,r.riteRuntimeOptionsV112(f.state));
  assert.ok(restored);f.state.huntRites=restored;
  assert.deepEqual(plain(r.currentHuntFieldWorkV112(f.state)),before);
  f.state.paused=true;f.tick(10);assert.deepEqual(plain(r.currentHuntFieldWorkV112(f.state)),before);
});

test('suspended careful work uses the actual neck, mirrored support side and existing world attachment', () => {
  for(const side of [-1,1]){
    const f=fixture();completeRite(f,'flay');completeRite(f,'carry');completeRite(f,'hang');
    const corpse=f.state.huntRites.corpses[0];
    f.state.player.x=corpse.x-f.state.player.width/2+side*22;
    startRite(f,'harvest-head','careful');
    const pose=r.describeSuspendedCorpseV270({corpse,width:f.enemy.width,height:f.enemy.height,elapsed:f.state.elapsed});
    const work=r.currentHuntFieldWorkV112(f.state);
    assert.deepEqual(plain(work.incisionPoint),plain(pose.neck));
    assert.equal(Math.sign(work.bracePoint.x-pose.ankles.x),side);
    assert.equal(f.state.huntRites.corpses[0].supportId,corpse.supportId);
  }
});

test('one raw native body can be carried, hung and carefully flayed in place without creating a duplicate body',()=>{
  const f=fixture(),assets=artBank(),bodyId=f.enemy.id;
  completeRite(f,'carry');assert.equal(f.state.huntRites.corpses[0].flayed,false);
  assert.ok(r.currentHuntCarcassCarryV278(f.state));
  completeRite(f,'hang');
  const corpse=f.state.huntRites.corpses[0],supportId=corpse.supportId;
  assert.ok(supportId);assert.equal(corpse.flayed,false);
  const before=recorder();r.drawHuntRiteCorpsesV77(before.context,f.state,assets);
  assert.ok(before.calls.some(call=>call[0]==='stroke'),'raw hanging body and cable are already visible');
  assert.equal(before.calls.some(call=>call[0]==='drawImage'&&call[1]===assets.flayedHumanV270),false);
  startRite(f,'flay','careful');
  let steps=0;while(f.state.huntRites.operation&&steps++<300)f.riteTick();
  assert.ok(steps<300);assert.equal(f.state.huntRites.corpses[0].flayed,true);
  assert.equal(f.state.huntRites.corpses[0].supportId,supportId);assert.equal(f.state.enemies.length,1);
  assert.equal(f.state.enemies[0].id,bodyId);assert.equal(f.state.huntRites.corpses.length,1);
  assert.equal(f.state.huntRites.completedEventIds.filter(id=>id==='flay:body').length,1);
  const after=recorder();r.drawHuntRiteCorpsesV77(after.context,f.state,assets);
  assert.ok(after.calls.some(call=>call[0]==='drawImage'&&call[1]===assets.flayedHumanV270));
  assert.equal(r.startHuntRiteV77(f.state.huntRites,'body','flay',r.riteContextV77(f.state),{methodV281:'careful'}).accepted,false);
});

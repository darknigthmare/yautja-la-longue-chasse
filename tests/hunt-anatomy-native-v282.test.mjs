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
  huntCorpseSkullRemovedV274, huntCorpseLimbRemovedV281, huntCorpseMissingPartsV282, drawHarvestedSkullInHandV270,
  currentHuntFieldWorkV112, currentHuntSuspensionV271, currentHuntCarcassCarryV278, solvePlayerRigFrame, drawHunterLayeredParts, restoreCheckpoint, serializeActiveHuntCheckpoint, currentFieldTrophyVictoryV282, drawFieldVictoryTrophyV282, cancelFieldTrophyVictoryV282, updateFieldTrophyVictoryV282, restoreFieldTrophyVictoryV282 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77, riteOperationSecondsV77 } from './systems/ritesOfHuntV77';
export { restoreRitesRuntimeV77, huntRiteMenuSnapshotV77 } from './systems/huntRitesRuntimeV77';
export { deliverHarvestV112, harvestInventoryForV112 } from './systems/harvestInventoryV112';
export { anatomyTrophyGeometryV282 } from './systems/anatomyTrophyGeometryV282';
export { huntCorpseSourceHeadSocketV282, huntCorpseSourceRegistrationV282 } from './systems/huntCorpseSourceMasksV282';
export { selectHuntTrophyVictoryV282 } from './systems/huntTrophyVictoryV282';
export { createBiomaskLifecycleV1 } from './systems/biomaskLifecycleV1';
export { enemyTrophyGameplayForEnemyId } from './enemyTrophyGameplayV18';
export { USER_HUNTER_VARIANTS, selectUserHunterVariant, userHunterVariantParts } from './userHunterVariants';
export { describeSuspendedCorpseV270 } from './systems/huntRitualPresentationV270';
export { huntSuspensionCableV271 } from './systems/huntSuspensionPresentationV271';
export const decodeStoredCheckpoint = serialized => deserializeActiveHuntCheckpoint(JSON.parse(serialized));`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, minify:true, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  URL,
  document: { hidden: false, hasFocus: () => true, createElement: () => ({ width: 0, height: 0, getContext: () => null }) },
  navigator: { getGamepads: () => [] } });
const r = mod.exports;
const plain = x => JSON.parse(JSON.stringify(x));
function fixture(archetype = 'colonial-marine', kill = true, variantId = null, encounterSeed = 7) {
  const save = r.defaultSave('2026-12-08T12:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  save.appearance = r.selectUserHunterVariant(save.appearance, variantId);
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance, false, false, encounterSeed, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [
    { id: 'j-tree-west', x: 1000, y: 248, width: 132, height: 376, kind: 'tree', routeId: 'canopy',
      climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] },
  ] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, maskOn: false,
    // Disclosed bare-face fixture: the same mask begins genuinely stowed.
    // Changing only maskOn would forge an archive with a still-worn mask.
    biomaskV1: r.createBiomaskLifecycleV1(state.player.biomaskV1?.maskId, false) });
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

function harvest(f,action,method='quick') {
  startRite(f,action,method);
  for(let i=0;i<500&&f.state.huntRites.operation;i++)f.riteTick();
  assert.equal(f.state.huntRites.operation,null,'the real operation completed');
  return f.state.huntRites.specimensV112.at(-1);
}
function celebrationFixture() {
  for(let seed=0;seed<100;seed++) {
    const f=fixture('colonial-marine',true,null,seed);
    if(r.selectHuntTrophyVictoryV282(`${f.state.huntRites.runId}:body:head`)==='raise')return f;
  }
  assert.fail('an authored celebration must be reachable');
}

test('native new anatomical choices really settle in the bag for five prey families',()=>{
  const cases=[['colonial-marine','harvest-ear','human'],['weyland-synth','harvest-head','synthetic'],
    ['xeno-drone','harvest-head','xenomorph'],['bad-blood-duelist','harvest-mandible','yautja'],
    ['hell-hound-stalker','harvest-tooth','fauna']];
  for(const [species,action,family] of cases){
    const f=fixture(species);startRite(f,action,'careful');
    const work=r.currentHuntFieldWorkV112(f.state),base=r.riteOperationSecondsV77(action,species);
    f.state.huntRites.operation.elapsed=(work.releaseProgress+.03)*base;
    const sampled=r.currentHuntFieldWorkV112(f.state),record=recorder();
    assert.equal(r.drawHarvestedSkullInHandV270(record.context,f.state,artBank(),r.solvePlayerRigFrame(f.state),sampled),true,`${species} held part`);
    for(let i=0;i<500&&f.state.huntRites.operation;i++)f.riteTick();
    const item=f.state.huntRites.specimensV112.at(-1);
    assert.ok(item?.anatomyV282,`${species}: anatomy persisted`);
    assert.equal(r.anatomyTrophyGeometryV282(item.speciesId,item.partId).family,family);
    assert.equal(f.state.huntRites.specimensV112.filter(entry=>entry.id===item.id).length,1);
  }
});

test('a child followed by its parent retains missing anatomy through field, checkpoint and preview',()=>{
  const f=fixture();const eye=harvest(f,'harvest-eye');
  r.cancelFieldTrophyVictoryV282(f.state);
  const head=harvest(f,'harvest-head');
  assert.ok(head.anatomyV282.excludedPartIds.includes('eye'));
  assert.ok(head.anatomyV282.resourceIds.every(id=>!eye.anatomyV282.resourceIds.includes(id)));
  const checkpoint=r.captureCheckpoint(f.state,'resume');
  const restored=r.restoreRitesRuntimeV77(plain(checkpoint.huntRites),checkpoint.huntRites.runId,f.mission.id,
    checkpoint.enemies,checkpoint.elapsed,r.riteSourceLabelV77,r.riteRuntimeOptionsV112(f.state));
  assert.ok(restored);assert.deepEqual(plain(restored.specimensV112),plain(f.state.huntRites.specimensV112));
  const geometry=r.anatomyTrophyGeometryV282(head.speciesId,head.partId,{excludedPartIds:head.anatomyV282.excludedPartIds});
  assert.equal(geometry.nativeHumanPart,undefined,'the intact texture cannot restore the removed eye');
  assert.equal(geometry.primitives.some(primitive=>primitive.partId==='eye'),false);
});

test('occasional native victory holds the actual received specimen and emits one audible roar',()=>{
  const f=celebrationFixture(),item=harvest(f,'harvest-head');
  const victory=f.state.fieldTrophyVictoryV282;assert.equal(victory?.variant,'raise');
  assert.equal(victory.specimenId,item.id);assert.equal(victory.elapsed,0);
  const before=plain({items:f.state.huntRites.specimensV112,events:f.state.huntRites.completedEventIds,honor:f.state.honor});
  const record=recorder();assert.equal(r.drawFieldVictoryTrophyV282(record.context,f.state,artBank(),r.solvePlayerRigFrame(f.state)),true);
  const initialNoise=f.state.noiseEvents.length,initialRoars=f.state.soundEvents.filter(s=>s==='yautja-roar').length;
  for(let i=0;i<100;i++)f.riteTick();
  assert.equal(f.state.fieldTrophyVictoryV282,null);
  assert.equal(f.state.soundEvents.filter(s=>s==='yautja-roar').length-initialRoars,1);
  assert.equal(f.state.noiseEvents.slice(initialNoise).filter(n=>n.kind==='vocalization').length,1);
  assert.deepEqual(plain({items:f.state.huntRites.specimensV112,events:f.state.huntRites.completedEventIds,honor:f.state.honor}),before);
});

test('victory presentation requires its actual grip while retaining the awarded specimen',()=>{
  const f=celebrationFixture(),item=harvest(f,'harvest-head'),assets=artBank();
  const before=plain({items:f.state.huntRites.specimensV112,events:f.state.huntRites.completedEventIds,honor:f.state.honor});
  const visual={version:1,ownerCreatedAt:f.save.createdAt,revision:1,arms:[],missingArms:['left-arm']};
  assets.hunterProstheticsVisualV1=visual;
  const absent=recorder();
  assert.equal(r.drawFieldVictoryTrophyV282(absent.context,f.state,assets,r.solvePlayerRigFrame(f.state)),false);
  assert.equal(absent.calls.length,0,'an absent front grip cannot leave a floating trophy');
  assert.equal(r.currentFieldTrophyVictoryV282(f.state)?.specimenId,item.id,'presentation does not discard the award');
  assets.hunterProstheticsVisualV1={...visual,missingArms:['right-arm']};
  assert.equal(r.drawFieldVictoryTrophyV282(recorder().context,f.state,assets,r.solvePlayerRigFrame(f.state)),true,
    'the available front hand still carries its trophy');
  assets.hunterProstheticsVisualV1={...visual,missingArms:[],arms:[{slot:'left-arm',modelId:'clan-arm',damaged:false}]};
  assert.equal(r.drawFieldVictoryTrophyV282(recorder().context,f.state,assets,r.solvePlayerRigFrame(f.state)),true,
    'reconstruction restores the visible grip');
  assert.deepEqual(plain({items:f.state.huntRites.specimensV112,events:f.state.huntRites.completedEventIds,honor:f.state.honor}),before);
});

test('pause and resume retain the same victory pose and never repeat its crossed voice marker',()=>{
  const f=celebrationFixture();harvest(f,'harvest-head');
  for(let i=0;i<18;i++)f.riteTick();
  const snapshot=r.captureCheckpoint(f.state,'resume');assert.equal(snapshot.fieldTrophyVictoryV282.roarConsumed,true);
  const encoded=r.serializeActiveHuntCheckpoint(snapshot,f.state.nextCheckpointIndex);assert.ok(encoded);
  const decoded=r.decodeStoredCheckpoint(JSON.stringify(encoded));assert.ok(decoded,'full active-checkpoint decoder accepts the saved victory');
  const restored=r.restoreCheckpoint(f.state,decoded.checkpoint,'resume');
  assert.match(restored.message,/Chasse restaurée/,'the full resume gate actually accepted the checkpoint');
  assert.ok(restored.fieldTrophyVictoryV282);
  const {entryPose:restoredPose,...restoredReceipt}=plain(restored.fieldTrophyVictoryV282);
  const {entryPose:savedPose,...savedReceipt}=plain(snapshot.fieldTrophyVictoryV282);
  assert.deepEqual(restoredReceipt,savedReceipt);
  assert.deepEqual(restoredPose.rootOffset,savedPose.rootOffset);
  // Angle normalization passes through sin/atan2; accept only floating-point
  // roundoff, not a visually different restored pose.
  assert.deepEqual(Object.keys(restoredPose.joints).sort(),Object.keys(savedPose.joints).sort());
  for(const name of Object.keys(savedPose.joints))assert.ok(Math.abs(restoredPose.joints[name]-savedPose.joints[name])<1e-12,name);
  const elapsed=restored.fieldTrophyVictoryV282.elapsed;
  r.updateFieldTrophyVictoryV282(restored,10);assert.equal(restored.fieldTrophyVictoryV282.elapsed,elapsed);
  restored.paused=false;restored.soundEvents=[];
  for(let i=0;i<80;i++)r.updateFieldTrophyVictoryV282(restored,.05);
  assert.equal(restored.soundEvents.filter(s=>s==='yautja-roar').length,0);
  const tampered={...snapshot.fieldTrophyVictoryV282,specimenId:'invented',receiptId:'invented'};
  assert.equal(r.restoreFieldTrophyVictoryV282(tampered,snapshot.huntRites),null);
});

test('movement and damage cancel presentation immediately while preserving the rewarded item',()=>{
  for(const action of ['move','damage']){
    const f=celebrationFixture(),item=harvest(f,'harvest-head');
    for(let i=0;i<18;i++)f.riteTick();
    if(action==='move'){f.input.keyboardHeld.add('right');f.tick();}
    else{r.hurtPlayer(f.state,5,f.mission);f.riteTick();}
    assert.equal(f.state.fieldTrophyVictoryV282,null);
    assert.equal(f.state.huntRites.specimensV112.filter(entry=>entry.id===item.id).length,1);
    assert.equal(f.state.cancelFieldVictoryVoiceV282,true);
    if(action==='move')assert.ok(f.state.player.velocityX>0,'movement input was not swallowed');
  }
});

test('a nearby live threat suppresses automatic celebration and forged bag identity draws nothing',()=>{
  const f=celebrationFixture();
  const watcher=r.makeEnemy('watcher','colonial-marine',f.mission.id,1190,f.state.world.width,80,10,0,1,1);
  Object.assign(watcher,{x:1190,y:564,width:40,height:60,active:true,alive:true});f.state.enemies.push(watcher);
  const item=harvest(f,'harvest-head');assert.ok(item);assert.equal(f.state.fieldTrophyVictoryV282,undefined);
  const clean=celebrationFixture();harvest(clean,'harvest-head');
  clean.state.huntRites.specimensV112=[];
  assert.equal(r.currentFieldTrophyVictoryV282(clean.state),null);
  assert.equal(r.drawFieldVictoryTrophyV282(recorder().context,clean.state,artBank(),r.solvePlayerRigFrame(clean.state)),false);
});


test('small source masks and the held part switch at the same admitted release marker',()=>{
  const f=fixture();startRite(f,'harvest-hand','careful');
  const base=r.riteOperationSecondsV77('harvest-hand','colonial-marine');
  const release=r.currentHuntFieldWorkV112(f.state).releaseProgress;
  for(const offset of [-1e-4,1e-4]){
    f.state.huntRites.operation.elapsed=(release+offset)*base;
    const work=r.currentHuntFieldWorkV112(f.state);
    assert.equal(r.huntCorpseMissingPartsV282(f.state,'body').includes('hand'),offset>0);
    assert.equal(r.drawHarvestedSkullInHandV270(recorder().context,f.state,artBank(),r.solvePlayerRigFrame(f.state),work),offset>0);
  }
  r.hurtPlayer(f.state,5,f.mission);f.riteTick();
  assert.equal(r.huntCorpseMissingPartsV282(f.state,'body').includes('hand'),false);
  assert.equal(f.state.huntRites.specimensV112.length,0);
});

test('native secondary trophies and field anatomy cannot award the same xenomorph head in either order',()=>{
  const legacyFirst=fixture('xeno-drone');
  r.interact(legacyFirst.state,legacyFirst.mission);
  assert.equal(legacyFirst.state.regularTrophyDropId,'regular-trophy-body');
  assert.ok(legacyFirst.state.trophyRitual);
  legacyFirst.state.trophyRitual.status='complete';
  r.finishTrophyExtraction(legacyFirst.state,legacyFirst.mission);
  assert.equal(legacyFirst.state.regularTrophyDrops[0].collected,true);
  const menu=r.huntRiteMenuSnapshotV77(legacyFirst.state.huntRites,r.riteContextV77(legacyFirst.state).actor,
    'body',true,r.riteRuntimeOptionsV112(legacyFirst.state));
  const head=menu.parts.find(part=>part.action==='harvest-head');
  assert.equal(head.available,false);
  assert.ok(head.methodsV281.every(method=>!method.available));
  const refused=r.startHuntRiteV77(legacyFirst.state.huntRites,'body','harvest-head',r.riteContextV77(legacyFirst.state),{methodV281:'quick'});
  assert.equal(refused.accepted,false);
  assert.equal(legacyFirst.state.huntRites.specimensV112.length,0);

  const fieldFirst=fixture('xeno-drone');const item=harvest(fieldFirst,'harvest-head');
  r.cancelFieldTrophyVictoryV282(fieldFirst.state);
  r.interact(fieldFirst.state,fieldFirst.mission);
  assert.equal(fieldFirst.state.trophyExtracting,false);
  assert.equal(fieldFirst.state.regularTrophyDrops[0].collected,false,'a lock is not a fabricated trophy receipt');
  assert.deepEqual(plain(fieldFirst.state.huntRites.specimensV112.map(entry=>entry.id)),[item.id]);
});

test('native shared anatomy rechecks the final gesture and cancels an incompatible field operation on resume',()=>{
  const f=fixture('xeno-drone');startRite(f,'harvest-head','careful');
  f.state.regularTrophyDrops[0].collected=true;
  const checkpoint=r.captureCheckpoint(f.state,'resume');
  const decoded=r.decodeStoredCheckpoint(JSON.stringify(r.serializeActiveHuntCheckpoint(checkpoint,f.state.nextCheckpointIndex)));
  assert.ok(decoded,'the archive is parsed by the real decoder in its own runtime context');
  const restored=r.restoreCheckpoint(f.state,decoded.checkpoint,'resume');
  assert.match(restored.message,/Chasse restaurée/,'the full resume gate actually accepted the checkpoint');
  assert.equal(restored.huntRites.operation,null,restored.message);
  assert.equal(restored.riteOperationDamageStart,null);
  assert.equal(restored.regularTrophyDrops[0].collected,true);
  assert.equal(restored.huntRites.specimensV112.length,0);
  const snapshot=r.captureCheckpoint(restored,'resume');
  assert.ok(r.decodeStoredCheckpoint(JSON.stringify(r.serializeActiveHuntCheckpoint(snapshot,restored.nextCheckpointIndex))),
    'the normalized interrupted operation remains serializable');
  f.riteTick();
  assert.equal(f.state.huntRites.operation,null);
  assert.equal(f.state.huntRites.specimensV112.length,0);
});

test('native historical equipment remains independent of the body anatomy it is attached to',()=>{
  const f=fixture('weyland-synth');const head=harvest(f,'harvest-head');
  r.cancelFieldTrophyVictoryV282(f.state);
  r.interact(f.state,f.mission);assert.ok(f.state.trophyRitual,'the distinct memory core stays available');
  f.state.trophyRitual.status='complete';r.finishTrophyExtraction(f.state,f.mission);
  assert.equal(f.state.regularTrophyDrops[0].collected,true);
  assert.deepEqual(plain(f.state.huntRites.specimensV112.map(entry=>entry.id)),[head.id]);
});

test('inspected human, synthetic and xenomorph death sprites keep their body and share the real cut socket',()=>{
  for(const species of ['colonial-marine','weyland-synth','xeno-drone']){
    const f=fixture(species),assets=artBank();
    const source=r.huntCorpseSourceRegistrationV282(species);
    const image={src:source.imageSrc,naturalWidth:source.imageWidth,naturalHeight:source.imageHeight};
    assets.enemyV7[species]=image;
    startRite(f,'harvest-head','quick');
    const first=r.currentHuntFieldWorkV112(f.state),corpse=f.state.huntRites.corpses.find(entry=>entry.id==='body');
    const socket=r.huntCorpseSourceHeadSocketV282({speciesId:species,corpse,width:f.enemy.width,height:f.enemy.height});
    assert.ok(socket);
    assert.ok(Math.hypot(first.incisionPoint.x-socket.x,first.incisionPoint.y-socket.y)<1e-5,
      'the animation admits the same cut point as the registered source');
    f.state.huntRites.operation.elapsed=(first.releaseProgress+.04)*r.riteOperationSecondsV77('harvest-head',species);
    const record=recorder();r.drawHuntRiteCorpsesV77(record.context,f.state,assets);
    assert.ok(record.calls.some(call=>call[0]==='drawImage'&&call[1]===image),'the original body remains visible');
    assert.ok(record.calls.some(call=>call[0]==='clip'&&call[1]==='evenodd'),'only the registered head is removed');
  }
});

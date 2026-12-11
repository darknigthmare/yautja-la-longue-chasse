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
export { makeGameState, makeEnemy, stepGame, damageEnemy, updateHuntRitesV77,
  riteContextV77, riteRuntimeOptionsV112, captureCheckpoint, currentHuntFieldWorkV112,
  restoreCheckpoint, serializeActiveHuntCheckpoint, cancelFieldTrophyVictoryV282,
  commandHunterBiomaskV1, updateHunterBiomaskV1 };
export { carcassSupportsForWorldV112, carcassFitsSocketV112, carcassSupportAccessibleV112,
  CARCASS_HANG_DROP_V112 } from './systems/carcassSupportsV112';
export { worldBlueprintFor } from './systems/worldBlueprints';
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77, riteOperationSecondsV77 } from './systems/ritesOfHuntV77';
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
// The donor and starting point are controlled; makeGameState retains the authored terrain,
// gates, supports, physics and decoder. This is a local route, not a full campaign.
function fixture(archetype = 'colonial-marine') {
  const save = r.defaultSave('2026-12-08T12:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance, false, false, 7, save.exploration);
  Object.assign(state.player, { x: 3720, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0 });
  const enemy = r.makeEnemy('body', archetype, mission.id, 3760, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 3760, y: 564, width: 40, height: 60, health: 80, maxHealth: 80, scanned: true });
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
  // An unmasked starting actor now owns a persistent physical mask. Use its
  // native removal rather than contradicting that object with a bare boolean.
  assert.equal(r.commandHunterBiomaskV1(state, { type: 'remove' }), true);
  for (let frame = 0; frame < 120; frame++) {
    state.elapsed += 1 / 60;
    r.updateHunterBiomaskV1(state, input, 1 / 60);
  }
  assert.equal(state.player.biomaskV1.location, 'stowed');
  assert.equal(state.player.biomaskV1.operation, null);
  assert.equal(state.player.maskOn, false);
  r.damageEnemy(state, mission, enemy, 80, 'melee');
  return f;
}
function startRite(f, action, methodV281) {
  const options = r.riteRuntimeOptionsV112(f.state);
  const started = r.startHuntRiteV77(f.state.huntRites, 'body', action, r.riteContextV77(f.state), { supportId: options.supports[0]?.id, methodV281 });
  assert.equal(started.accepted, true, started.message); f.state.huntRites = started.state;
  if (f.state.huntRites.operation) f.state.riteOperationDamageStart = f.state.damageTaken;
}

function pauseRoundTrip(f) {
  f.state.paused = true;
  const before = plain({elapsed:f.state.elapsed,rites:f.state.huntRites,damage:f.state.riteOperationDamageStart});
  f.tick(6);
  assert.deepEqual(plain({elapsed:f.state.elapsed,rites:f.state.huntRites,damage:f.state.riteOperationDamageStart}),before,
    'the actual paused loop freezes the operation and its receipts');
  const captured=r.captureCheckpoint(f.state,'resume');
  const encoded=r.serializeActiveHuntCheckpoint(captured,f.state.nextCheckpointIndex);
  assert.ok(encoded,'native serializer returned a bounded archive');
  const decoded=r.decodeStoredCheckpoint(JSON.stringify(encoded));
  assert.ok(decoded,'the actual decoder accepted the archive');
  const restored=r.restoreCheckpoint(f.state,decoded.checkpoint,'resume');
  assert.match(restored.message,/Chasse restaurée/,'the actual restore gate accepted the checkpoint');
  assert.equal(restored.paused,true);
  assert.deepEqual(plain(restored.huntRites),before.rites);
  assert.equal(restored.elapsed,before.elapsed);
  assert.equal(restored.riteOperationDamageStart,before.damage);
  f.state=restored;
  f.enemy=f.state.enemies.find(enemy=>enemy.id==='body');
  return restored;
}
function resume(f) {f.state.paused=false;f.input.pressed.clear();f.input.keyboardHeld.clear();}
function finish(f) {
  for(let i=0;i<800&&f.state.huntRites.operation;i++)f.riteTick();
  assert.equal(f.state.huntRites.operation,null,'the admitted native operation completed');
}
function walk(f,target) {
  for(let i=0;i<900;i++){
    const dx=target-f.state.player.x-f.state.player.width/2;
    f.input.keyboardHeld.clear();
    if(Math.abs(dx)>2)f.input.keyboardHeld.add(dx>0?'right':'left');
    f.tick();
    assert.equal(f.state.player.climbing,false);assert.equal(f.state.player.grounded,true);
    assert.ok(f.state.player.health>0);
    if(Math.abs(dx)<=2&&Math.abs(f.state.player.velocityX)<2){f.input.keyboardHeld.clear();return;}
  }
  assert.fail('the real player controller did not reach the local ground point: '+JSON.stringify({target,x:f.state.player.x,width:f.state.player.width,velocityX:f.state.player.velocityX,paused:f.state.paused,phase:f.state.phase,body:f.state.huntRites.carryingCorpseId}));
}

test('native rite checkpoints retain the stowed mask and still reject a contradictory online flag',()=>{
  const f=fixture();startRite(f,'harvest-head','careful');f.riteTick();
  const captured=r.captureCheckpoint(f.state,'resume');
  const valid=r.serializeActiveHuntCheckpoint(captured,f.state.nextCheckpointIndex);
  assert.ok(valid);assert.ok(r.decodeStoredCheckpoint(JSON.stringify(valid)));
  const altered={...captured,player:{...captured.player,maskOn:true}};
  const contradictory=r.serializeActiveHuntCheckpoint(altered,f.state.nextCheckpointIndex);
  assert.ok(contradictory,'the bounded serializer does not replace the semantic decoder');
  assert.equal(r.decodeStoredCheckpoint(JSON.stringify(contradictory)),null);
  assert.equal(f.state.player.biomaskV1.location,'stowed');assert.equal(f.state.player.maskOn,false);
});

test('native pause checkpoints preserve harvests on both sides of separation for human, synthetic and xenomorph bodies',()=>{
  const cases=[['colonial-marine','harvest-head'],['colonial-marine','harvest-finger'],['weyland-synth','harvest-component'],['xeno-drone','harvest-jaw']];
  for(const [species,action] of cases)for(const method of ['quick','careful']){
    const f=fixture(species);startRite(f,action,method);
    const duration=r.riteOperationSecondsV77(action,species),release=r.currentHuntFieldWorkV112(f.state).releaseProgress;
    for(const boundary of [release-.035,release+.035]){
      while(f.state.huntRites.operation.elapsed/duration<boundary)f.riteTick();
      const workBefore=r.currentHuntFieldWorkV112(f.state),operation=plain(f.state.huntRites.operation);
      pauseRoundTrip(f);
      assert.deepEqual(plain(f.state.huntRites.operation),operation);
      assert.equal(r.currentHuntFieldWorkV112(f.state).progress,workBefore.progress);
      assert.equal(f.state.huntRites.specimensV112.length,0);
      assert.ok(!f.state.huntRites.completedEventIds.includes(action+':body'));
      resume(f);
    }
    finish(f);
    assert.equal(f.state.huntRites.specimensV112.length,1);
    assert.equal(f.state.huntRites.completedEventIds.filter(id=>id===action+':body').length,1);
    const item=plain(f.state.huntRites.specimensV112[0]);
    pauseRoundTrip(f);resume(f);f.riteTick();
    assert.deepEqual(plain(f.state.huntRites.specimensV112),[item]);
    assert.equal(r.startHuntRiteV77(f.state.huntRites,'body',action,r.riteContextV77(f.state),{methodV281:method}).accepted,false);
  }
});

test('small part then parent retains the missing child, same quality and unique receipt through an active checkpoint',()=>{
  const f=fixture();startRite(f,'harvest-eye','quick');finish(f);
  // The actual menu cancels the optional presentation before the next gesture.
  r.cancelFieldTrophyVictoryV282(f.state);
  const eye=plain(f.state.huntRites.specimensV112[0]);
  startRite(f,'harvest-head','careful');f.riteTick();
  const claim=plain(f.state.huntRites.operation.anatomyV282);
  assert.ok(claim.excludedPartIds.includes('eye'));
  pauseRoundTrip(f);resume(f);finish(f);
  assert.equal(f.state.huntRites.specimensV112.length,2);
  assert.deepEqual(plain(f.state.huntRites.specimensV112[0]),eye);
  const head=f.state.huntRites.specimensV112[1];assert.deepEqual(plain(head.anatomyV282),claim);
  const kept=plain(f.state.huntRites.specimensV112);
  pauseRoundTrip(f);resume(f);f.riteTick();
  assert.deepEqual(plain(f.state.huntRites.specimensV112),kept);
  assert.equal(f.state.huntRites.corpses.filter(c=>c.id==='body').length,1);
});

test('the jungle retains genuine load-bearing trees beyond the replacement zone without reviving bypass platforms or vines',()=>{
  const f=fixture(),base=r.worldBlueprintFor('jungle-vey');
  const expected=['j-tree-center','j-tree-arena','feature-j-ruins-tree','feature-j-arena-tree'];
  for(const id of expected){
    const trunk=f.state.world.climbables.find(entry=>entry.id===id);
    assert.ok(trunk,id+' must remain part of the authored world');
    assert.deepEqual(plain(trunk),plain(base.climbables.find(entry=>entry.id===id)));
  }
  const supports=r.carcassSupportsForWorldV112(f.state.world);
  assert.ok(supports.some(s=>s.id==='carcass-socket:j-tree-arena'));
  assert.ok(!f.state.world.climbables.some(c=>c.id==='j-tree-west'||c.id==='feature-j-lisiere-tree'||c.id==='j-vine-west'||c.id==='j-vine-east'));
  const legacyPlatforms=new Set(base.platforms.filter(p=>p.routeId==='canopy').map(p=>p.id));
  assert.ok(!f.state.world.platforms.some(p=>legacyPlatforms.has(p.id)));
  for(const id of ['jungle-resonance-seal','jungle-canopy-hatch','jungle-pilot-right-wall'])
    assert.ok(f.state.world.platforms.some(p=>p.id===id&&p.collision==='solid'));
  assert.ok(!supports.some(s=>s.id.includes('v112-canopy-')),'48px grip routes are not load-bearing trunks');
  const occupied=supports.find(s=>s.id==='carcass-socket:feature-j-arena-tree');
  assert.ok(occupied);
  assert.equal(r.carcassFitsSocketV112(f.enemy,occupied,f.state.world),false,'the existing one-way ledge still blocks an overlapping carcass');
});

test('a real jungle ground route carries one body to its existing trunk, saves during and after hoist, and leaves it there on return',()=>{
  const f=fixture();
  const support=r.carcassSupportsForWorldV112(f.state.world).find(s=>s.id==='carcass-socket:j-tree-center');
  assert.ok(support,'an actual authored load-bearing trunk must be available');
  assert.equal(r.carcassFitsSocketV112(f.enemy,support,f.state.world),true);
  const geometry=plain({platforms:f.state.world.platforms,hazards:f.state.world.hazards,climbables:f.state.world.climbables});
  startRite(f,'carry');
  const origin=f.state.player.x+f.state.player.width/2;
  walk(f,support.x-20);
  assert.equal(f.state.huntRites.carryingCorpseId,'body');
  assert.equal(r.carcassSupportAccessibleV112(r.riteContextV77(f.state).actor,support,f.state.world),true);
  pauseRoundTrip(f);resume(f);
  startRite(f,'hang');
  for(let i=0;i<12;i++)f.riteTick();
  pauseRoundTrip(f);resume(f);finish(f);
  const corpse=f.state.huntRites.corpses.find(c=>c.id==='body');
  assert.equal(corpse.supportId,support.id);assert.equal(f.state.huntRites.carryingCorpseId,null);
  assert.equal(corpse.x,support.x);assert.equal(corpse.y,support.y+r.CARCASS_HANG_DROP_V112);
  assert.equal(f.state.huntRites.completedEventIds.filter(id=>id==='hang:body').length,1);
  pauseRoundTrip(f);resume(f);
  assert.equal(f.state.enemies.filter(e=>e.id==='body').length,1);
  assert.equal(f.state.huntRites.corpses.filter(c=>c.id==='body').length,1);
  const refused=r.startHuntRiteV77(f.state.huntRites,'body','carry',r.riteContextV77(f.state));assert.equal(refused.accepted,false);
  walk(f,origin);
  const atTree=f.state.huntRites.corpses.find(c=>c.id==='body');
  assert.equal(atTree.supportId,support.id);assert.equal(atTree.x,support.x);assert.equal(atTree.y,support.y+r.CARCASS_HANG_DROP_V112);
  assert.deepEqual(plain({platforms:f.state.world.platforms,hazards:f.state.world.hazards,climbables:f.state.world.climbables}),geometry);
  assert.equal(f.state.huntRites.specimensV112.length,0,'carrying and hanging do not manufacture a trophy');
});

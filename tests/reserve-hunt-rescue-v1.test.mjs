import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const v2 = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const tactics = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const canopy = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const rescue = source.load('app/game/systems/reserveHuntRescueV1.ts');
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const saves = source.load('app/game/save.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const habitatData = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const SCENE = 'vharuun-floodplain';

// Fixed historical geometry: the current preparation default has a separate layout.
function create({ kind = 'acolyte', enabled = true, modernHabitat = true } = {}) {
  let field = canopy.enableReserveHuntCanopyV1(habitat.enableReserveHuntHabitatV1(tactics.enableReserveHuntTacticsV1(v2.upgradeReserveHuntFieldV2(sim.createReserveHuntFieldV1({
    runId: 'rescue:unit:1', shipId: 'game-preserve-ship', draft: { ...domain.createReserveHuntV1('rescue-unit').draft, worldId: 'vharuun', headStartSeconds: 0 },
    loadout: saves.defaultSave().loadout, paidCost: 76, launchRevision: 1,
    prey: [{ id: 'prey:0', definitionId: 'sere-voss', source: 'stasis' }],
    supports: [{ id: 'support:0', kind, name: 'Soutien de recette', maxHealth: kind === 'mount' ? 180 : 100 }],
  }))), modernHabitat ? 2 : 1));
  if (enabled) field = rescue.enableReserveHuntRescueV1(field);
  return field;
}
function step(field, input = {}, count = 1) {
  for (let i = 0; i < count; i++) {
    field = sim.stepReserveHuntField(field, input);
    assert(sim.reserveHuntFieldValidV1(field), `valid snapshot at ${field.tick}: ${JSON.stringify(field.hybrid.rescue)}`);
  }
  return field;
}
function place(field, id, point, sceneId = SCENE, z = 0) {
  const scene = worlds.reserveHuntSceneV2(field.worldId, sceneId);
  const actor = id === 'player' ? field.player : [...field.supports, ...field.prey].find(actor => actor.id === id);
  const motion = id === 'player' ? field.hybrid.player : field.hybrid.actors[id];
  Object.assign(actor, { x: point.x, y: scene.mode === 'side' ? scene.height / 2 : point.y });
  Object.assign(motion, { sceneId, z, vz: 0, grounded: true, lastSafeX: actor.x, lastSafeY: actor.y,
    lastPortalTick: Math.max(0, field.tick - 30), route: [], routeGoal: '', routeTick: field.tick });
  if (id === 'player') {
    field.hybrid.sceneId = sceneId; field.hybrid.transition = null;
    if (!field.hybrid.visitedSceneIds.includes(sceneId)) field.hybrid.visitedSceneIds.push(sceneId);
  }
  return field;
}
/** Downed actors here are isolated geometry fixtures. The campaign suite causes
 * the injury with actual hostile attacks and never patches a live campaign. */
function patient(options = {}) {
  let field = create(options); field.prey[0].status = 'escaped'; field = step(field, {}, 210);
  place(field, 'player', { x: 270, y: 180 }); place(field, 'support:0', { x: 315, y: 180 });
  field.supports[0].hp = 0; field.supports[0].status = 'down';
  assert(sim.reserveHuntFieldValidV1(field)); return field;
}
const read = field => rescue.reserveHuntRescueReadoutV1(field);

test('secours choisi au départ seulement; les anciennes sorties refusent même un nouveau champ false', () => {
  const old = create({ enabled: false }), bytes = JSON.stringify(old), modern = rescue.enableReserveHuntRescueV1(old);
  assert.equal(JSON.stringify(old), bytes); assert(modern.hybrid.rescue); assert(!old.hybrid.rescue);
  assert.throws(() => rescue.enableReserveHuntRescueV1(step(old)), /lancement/);
  const withoutCanopy = structuredClone(old); delete withoutCanopy.hybrid.canopy;
  assert.throws(() => rescue.enableReserveHuntRescueV1(withoutCanopy), /canopée/);
  for (const value of [true, false]) assert.throws(() => step(old, { rescue: value }), /secours/);
  for (const value of ['true', 1, null, {}]) assert(!sim.reserveHuntInputValidV1({ rescue: value }));
});

test('portée, hauteur, appui, obstacle et mauvaise scène refusent un secours à distance', () => {
  const base = patient(); assert(read(base).canRescue); assert.equal(read(base).targetId, 'support:0');
  const cases = [
    [field => { field.player.x = 200; }, 'range'],
    [field => { field.hybrid.player.grounded = false; }, 'level'],
    [field => { field.hybrid.player.z = 58; }, 'level'],
    [field => { field.player.mounted = true; }, 'mounted'],
    [field => { field.player.cooldown = 2; }, 'cooldown'],
    [field => { field.hybrid.tactics.snaredUntil = field.tick + 20; }, 'snared'],
    [field => { field.hybrid.dodgeUntil = field.tick + 3; }, 'dodging'],
    [field => { field.phase = 'extraction'; }, 'phase'],
    [field => { field.hybrid.actors['support:0'].sceneId = 'vharuun-ring'; }, 'no-target'],
  ];
  for (const [mutate, reason] of cases) { const field = structuredClone(base); mutate(field); assert.equal(read(field).reason, reason); assert(!read(field).canRescue); }
  const blocked = patient();
  place(blocked, 'player', { x: 536, y: 225 }); place(blocked, 'support:0', { x: 570, y: 190 });
  // Both bodies fit outside the root, but the actor-width segment clips its corner.
  assert.equal(read(blocked).reason, 'blocked');
  const gap = patient(); place(gap, 'player', { x: 720, y: 120 }, 'vharuun-roots'); place(gap, 'support:0', { x: 785, y: 120 }, 'vharuun-roots');
  assert.equal(read(gap).reason, 'blocked');
});

test('60 ticks continus stabilisent partiellement sans honneur, coût, téléportation ni capture', () => {
  let field = patient(), before = structuredClone(field);
  field = step(field, { rescue: true, interact: true, capture: true, extract: true }, 59);
  assert.equal(read(field).progress, 59); assert.equal(field.supports[0].hp, 0); assert.equal(field.supports[0].status, 'down');
  assert.equal(field.phase, 'hunt');
  field = step(field, { rescue: true, interact: true });
  assert.equal(field.supports[0].hp, 20); assert.equal(field.supports[0].status, 'active');
  assert.equal(field.supports[0].x, before.supports[0].x); assert.equal(field.supports[0].y, before.supports[0].y);
  assert.deepEqual(field.hybrid.rescue.stabilizedIds, ['support:0']); assert.deepEqual(read(field).evacuatingIds, ['support:0']);
  assert.equal(field.honorIncidents, before.honorIncidents); assert.equal(field.paidCost, before.paidCost);
  assert.equal(field.prey[0].status, before.prey[0].status);
});

test('relâchement, déplacement, saut, attaque et nouvelle action interrompent la progression', () => {
  const begun = step(patient(), { rescue: true }, 24);
  for (const input of [{}, { rescue: true, move: 1 }, { rescue: true, moveY: 1 }, { rescue: true, jump: true },
    { rescue: true, attack: 'stun' }, { rescue: true, dive: 'stun' }, { rescue: true, dodge: true },
    { rescue: true, mount: true }, { rescue: true, scan: true }, { rescue: true, cloak: true }]) {
    const after = step(begun, input); assert.equal(after.hybrid.rescue.attempt, null, JSON.stringify(input));
    assert.equal(after.supports[0].hp, 0); assert.equal(after.hybrid.rescue.stabilizedIds.length, 0);
  }
  const fresh = step(step(begun), { rescue: true }); assert.equal(read(fresh).progress, 1);
});

test('dégât reçu au dernier tick annule le secours avant de rendre un seul PV', () => {
  let field = step(patient(), { rescue: true }, 59);
  // Existing terrain damage is evaluated before finalising the rescue.
  const hazard = worlds.reserveHuntSceneV2('vharuun', SCENE).hazards[0];
  place(field, 'player', { x: hazard.x + 10, y: hazard.y + 30 }); place(field, 'support:0', { x: hazard.x + 45, y: hazard.y + 30 });
  field.hybrid.rescue.attempt.origin = { x: field.player.x, y: field.player.y, z: 0 };
  const hp = field.player.hp; field = step(field, { rescue: true });
  assert(field.player.hp < hp); assert.equal(field.hybrid.rescue.attempt, null); assert.equal(field.supports[0].hp, 0);
});

test('le secours prend priorité sur une ascension proche et sur le départ de la navette', () => {
  let field = patient(); const tree = habitatData.reserveHuntHabitatSceneV1(SCENE).trees[0];
  place(field, 'player', tree); place(field, 'support:0', { x: tree.x + 30, y: tree.y });
  field = step(field, { rescue: true, interact: true, capture: true, extract: true }, 5);
  assert.equal(read(field).progress, 5); assert.equal(field.hybrid.habitat.actors.player.traversal, null);
  let atShip = patient(); const world = worlds.reserveHuntWorldV2('vharuun');
  place(atShip, 'player', world.extraction, world.entrySceneId); place(atShip, 'support:0', { x: world.extraction.x + 25, y: world.extraction.y }, world.entrySceneId);
  atShip = step(atShip, { rescue: true, interact: true, capture: true, extract: true }, 120);
  assert.equal(atShip.phase, 'hunt'); assert.equal(atShip.supports[0].status, 'extracted'); assert(atShip.hybrid.rescue.awaitRelease);
  atShip = step(atShip); assert(!atShip.hybrid.rescue.awaitRelease);
  atShip = step(atShip, { rescue: true, interact: true, extract: true }, 45); assert.equal(atShip.phase, 'returned');
});

test('reprise en cours de secours et après succès conserve exactement le futur et la garde de relâchement', () => {
  let a = step(patient(), { rescue: true }, 37), b = JSON.parse(JSON.stringify(a)); assert(sim.reserveHuntFieldValidV1(b));
  for (let i = 0; i < 80; i++) { a = step(a, { rescue: true, interact: true }); b = step(b, { rescue: true, interact: true }); assert.deepEqual(a, b); }
  assert.equal(a.hybrid.rescue.stabilizedIds.length, 1); assert.equal(a.supports[0].hp, 20);
  b = JSON.parse(JSON.stringify(a)); assert(sim.reserveHuntFieldValidV1(b));
  assert.deepEqual(step(a), step(b));
});

test('acolyte, chien et monture évacuent physiquement sans répondre à Tenir', () => {
  for (const kind of ['acolyte', 'hound', 'mount']) {
    let field = patient({ kind });
    field = step(field, { rescue: true }, 60); const origin = { ...field.supports[0] };
    field = step(field, { order: 'hold', mount: true });
    assert(!field.player.mounted); assert.notEqual(field.supports[0].x, origin.x);
    assert.equal(field.supports[0].cooldown, 0);
    const seen = new Set([field.hybrid.actors['support:0'].sceneId]); let previous = field.supports[0];
    for (let i = 0; i < 2500 && field.supports[0].status === 'active'; i++) {
      const beforeScene = field.hybrid.actors['support:0'].sceneId;
      field = step(field, { order: i % 2 ? 'track' : 'hold' });
      const at = field.hybrid.actors['support:0']; seen.add(at.sceneId);
      if (beforeScene === at.sceneId) assert(Math.hypot(previous.x - field.supports[0].x, previous.y - field.supports[0].y) <= 9);
      previous = field.supports[0];
    }
    assert.equal(field.supports[0].status, 'extracted', `${kind} returned`); assert(seen.size >= 2);
    assert.equal(field.supports[0].hp, Math.ceil(field.supports[0].maxHealth * .2));
  }
});

test('acolyte et chien stabilisés ne frappent pas une menace active pourtant à leur portée', () => {
  for (const kind of ['acolyte', 'hound']) {
    const field = step(patient({ kind }), { rescue: true }, 60);
    const prey = field.prey[0];
    place(field, prey.id, { x: 335, y: 180 });
    // This armed actor stays active in the actual AI. Its recovery prevents a
    // simultaneous hit from downing the injured support before it can retreat.
    prey.status = 'active'; prey.cooldown = 30; field.draft.preyArmament = 'original';
    assert(sim.reserveHuntFieldValidV1(field));
    const control = structuredClone(field);
    control.hybrid.rescue.stabilizedIds = []; control.hybrid.rescue.awaitRelease = false;
    const fighting = step(control, { order: 'track' });
    assert(fighting.prey[0].stun > prey.stun, `${kind}: the same encounter permits an ordinary support to hit`);
    assert(fighting.supports[0].cooldown > 0);
    const retreating = step(field, { order: 'track' });
    const actor = retreating.supports[0], target = retreating.prey[0];
    assert.equal(target.status, 'active'); assert.equal(actor.status, 'active');
    assert(Math.hypot(actor.x - target.x, actor.y - target.y) < (kind === 'hound' ? 65 : 85));
    assert.equal(target.stun, prey.stun, `${kind}: evacuation never stuns the reachable threat`);
    assert.equal(target.hp, prey.hp); assert.equal(actor.cooldown, 0);
    assert.notEqual(actor.x, field.supports[0].x, `${kind}: retreat continues despite the threat and offensive order`);
  }
});

test('les imports de secours incohérents sont refusés sans exception', () => {
  const field = step(patient(), { rescue: true }, 10);
  for (const change of [state => { state.version = 2; }, state => { state.extra = 1; }, state => { state.stabilizedIds = ['stranger']; },
    state => { state.attempt.targetId = 'stranger'; }, state => { state.attempt.progress = 60; }, state => { state.attempt.startedTick--; },
    state => { state.attempt.origin.x += 8; }, state => { state.awaitRelease = true; }, state => { state.attempt.origin = null; }]) {
    const forged = structuredClone(field); change(forged.hybrid.rescue);
    assert.doesNotThrow(() => sim.reserveHuntFieldValidV1(forged)); assert.equal(sim.reserveHuntFieldValidV1(forged), false);
  }
});

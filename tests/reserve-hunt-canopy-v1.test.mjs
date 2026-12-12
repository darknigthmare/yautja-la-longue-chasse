import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const source = homeworldSceneSsrV78();
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const v2 = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const tactics = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const canopy = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const data = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const saves = source.load('app/game/save.ts');
const catalogue = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const SCENE = 'vharuun-floodplain', terrain = data.reserveHuntHabitatSceneV1(SCENE), tree = terrain.trees[0];
// Fixed historical geometry: the current preparation default has a separate layout.
function create({ definitions = ['sere-voss'], supports = [], draft = {}, modern = true } = {}) {
  const field = habitat.enableReserveHuntHabitatV1(tactics.enableReserveHuntTacticsV1(v2.upgradeReserveHuntFieldV2(sim.createReserveHuntFieldV1({
    runId: 'canopy:unit:1', shipId: 'classic-predator-spaceship',
    draft: { ...domain.createReserveHuntV1('canopy-unit').draft, worldId: 'vharuun', headStartSeconds: 0, ...draft },
    loadout: saves.defaultSave().loadout, paidCost: 64, launchRevision: 1,
    prey: definitions.map((definitionId, i) => ({ id: `prey:${i}`, definitionId, source: 'stasis' })), supports }))));
  return modern ? canopy.enableReserveHuntCanopyV1(field) : field;
}
function step(field, input = {}, count = 1) {
  for (let i = 0; i < count; i++) {
    field = sim.stepReserveHuntField(field, input);
    assert(sim.reserveHuntFieldValidV1(field), `snapshot valide à ${field.tick}: ${JSON.stringify(field.hybrid.canopy)}`);
  }
  return field;
}
function ready(options = {}) { const field = create(options); for (const prey of field.prey) prey.status = 'escaped'; return step(field, {}, 210); }
function place(field, point, id = 'player', sceneId = SCENE) {
  field = structuredClone(field);
  const actor = id === 'player' ? field.player : [...field.prey, ...field.supports].find(actor => actor.id === id);
  const at = id === 'player' ? field.hybrid.player : field.hybrid.actors[id];
  Object.assign(actor, { x: point.x, y: point.y });
  Object.assign(at, { sceneId, z: 0, vz: 0, grounded: true, lastSafeX: point.x, lastSafeY: point.y, lastPortalTick: Math.max(0, field.tick - 30), route: [], routeGoal: '', routeTick: field.tick });
  Object.assign(field.hybrid.habitat.actors[id], { perchId: null, traversal: null, exposedUntil: 0, movingUntil: 0, canopyUntil: 0, shelter: null });
  if (id === 'player') {
    field.hybrid.sceneId = sceneId; field.hybrid.transition = null; at.previousInteract = false; at.previousJump = false;
    if (!field.hybrid.visitedSceneIds.includes(sceneId)) field.hybrid.visitedSceneIds.push(sceneId);
  } else if ('definitionId' in actor) {
    actor.status = 'active'; actor.hp = catalogue.reservePreyV1(actor.definitionId).maxHealth;
    Object.assign(field.hybrid.tactics.prey[id], { intent: 'unaware', alert: 0, lastKnown: null, attack: null, phaseUntil: 0,
      revealedUntil: 0, lookX: -1, lookY: 0, home: { sceneId, x: point.x, y: point.y, z: 0 } });
  }
  assert(sim.reserveHuntFieldValidV1(field)); return field;
}
function perched(options = {}, useTree = tree) {
  let field = place(ready(options), useTree); field = step(field, { interact: true }); return step(field, {}, 43);
}
function encounter(options = {}, recover = true) {
  let field = perched(options); field = place(field, { x: tree.x + 55, y: tree.y }, 'prey:0');
  if (recover) { field.prey[0].cooldown = 48; field.hybrid.tactics.prey['prey:0'].intent = 'recover'; field.hybrid.tactics.prey['prey:0'].phaseUntil = field.tick + 48; }
  return field;
}
function finishAction(field, input = {}) { const end = field.hybrid.canopy.dive.finishTick; return step(field, input, end - field.tick); }

test('habitat-v2 est explicite et les sorties anciennes refusent les nouvelles commandes', () => {
  const old = create({ modern: false }), bytes = JSON.stringify(old), modern = canopy.enableReserveHuntCanopyV1(old);
  assert.equal(JSON.stringify(old), bytes); assert.equal(modern.hybrid.canopy.version, 1);
  assert(sim.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(modern))));
  assert.throws(() => canopy.enableReserveHuntCanopyV1(step(old)), /lancement/);
  assert.throws(() => step(old, { dive: 'stun' }), /embuscade/);
  const noHabitat = structuredClone(old); delete noHabitat.hybrid.habitat;
  assert.throws(() => canopy.enableReserveHuntCanopyV1(noHabitat), /lancement/);
  assert(sim.reserveHuntInputValidV1({ dive: 'stun' })); assert(sim.reserveHuntInputValidV1({ dive: 'lethal' }));
  for (const dive of [true, 'teleport', 1, null]) assert(!sim.reserveHuntInputValidV1({ dive }));
});

test('le readout refuse sol, énergie, filet, récupération, cible cachée, profondeur et mains nues létales', () => {
  assert.equal(canopy.reserveHuntDiveReadoutV1(ready(), 'stun').reason, 'perch');
  const field = encounter(); assert(canopy.reserveHuntDiveReadoutV1(field, 'stun').canStart);
  const check = (change, reason, kind = 'stun') => { const f = structuredClone(field); change(f); assert.equal(canopy.reserveHuntDiveReadoutV1(f, kind).reason, reason); };
  check(f => { f.player.energy = 17; }, 'energy'); check(f => { f.hybrid.tactics.snaredUntil = f.tick + 20; }, 'snared');
  check(f => { f.player.cooldown = 8; }, 'cooldown'); check(f => { f.draft.equipment = 'unarmed'; }, 'equipment', 'lethal');
  check(f => { f.prey[0].y += 100; }, 'depth'); check(f => { f.prey[0].status = 'captured'; }, 'no-target');
  let hidden = perched({ definitions: ['vek-thaar'] }); hidden = place(hidden, { x: 540, y: tree.y }, 'prey:0'); hidden.hybrid.scanUntil = hidden.tick + 80;
  assert.equal(tactics.reserveHuntTacticalContactsV1(hidden)[0].visibility, 'outline'); assert.equal(canopy.reserveHuntDiveReadoutV1(hidden, 'stun').targetId, null);
});

test('le corridor d’un corps est plus large que le rayon de visée depuis une branche', () => {
  let field = perched({}, terrain.trees[4]); field.player.x = 1070;
  field = place(field, { x: 1004, y: 450 }, 'prey:0');
  assert(tactics.reserveHuntTacticalContactsV1(field).some(contact => contact.id === 'prey:0' && contact.visibility === 'visible'));
  assert.equal(canopy.reserveHuntDiveReadoutV1(field, 'stun').reason, 'blocked');
  field = step(field, { dive: 'stun' }); assert.equal(field.hybrid.canopy.dive, null);
});

test('préparation, vol, coût unique, impact et récupération suivent les mêmes échéances', () => {
  let field = encounter(); const energy = field.player.energy, start = { x: field.player.x, y: field.player.y, z: field.hybrid.player.z };
  field = step(field, { dive: 'stun' }); const action = structuredClone(field.hybrid.canopy.dive), landing = { ...action.landing };
  assert.equal(field.player.energy, energy - 18); assert.equal(action.launchTick - action.startedTick, 12);
  field = step(field, { dive: 'stun', move: -1, moveY: 1 }, 11);
  assert.deepEqual({ x: field.player.x, y: field.player.y, z: field.hybrid.player.z }, start);
  field = step(field, { dive: 'stun' }); assert.equal(canopy.reserveHuntDiveReadoutV1(field, 'stun').phase, 'dive');
  field = step(field, { dive: 'stun' }, 8); assert(field.player.x > start.x && field.player.x < landing.x); assert(field.hybrid.player.z > 0 && field.hybrid.player.z < start.z);
  assert.deepEqual(field.hybrid.canopy.dive.landing, landing);
  field = step(field, { dive: 'stun' }, action.impactTick - field.tick);
  assert.equal(field.hybrid.canopy.dive.hit, true); assert.equal(field.prey[0].stun, 56); assert.equal(field.prey[0].captureTicks, 0);
  assert.equal(canopy.reserveHuntDiveReadoutV1(field, 'stun').phase, 'recover'); assert.equal(field.player.cooldown, 18);
  const hit = field.prey[0].stun; field = step(field, { dive: 'stun', capture: true, interact: true }, 29);
  assert.equal(field.prey[0].stun, hit); assert.equal(field.prey[0].captureTicks, 0);
  assert.equal(field.hybrid.canopy.dive.startedTick, action.startedTick);
  field = step(field, { dive: 'stun' }); assert.equal(field.hybrid.canopy.dive, null); assert(field.player.energy > energy - 18);
});

test('une proie consciente évite réellement le point annoncé, sans poursuite téléguidée', () => {
  let field = encounter({}, false); field.hybrid.tactics.prey['prey:0'].alert = 100;
  field = step(field, { dive: 'stun' }); const action = structuredClone(field.hybrid.canopy.dive);
  field = step(field, {}, action.impactTick - field.tick);
  assert.deepEqual(field.hybrid.canopy.dive.landing, action.landing);
  assert.equal(field.player.x, action.landing.x); assert.equal(field.player.y, action.landing.y);
  assert(Math.hypot(field.prey[0].x - action.landing.x, field.prey[0].y - action.landing.y) > 54);
  assert.equal(canopy.reserveHuntDiveFeedbackV1(field).reason, 'evaded'); assert.equal(field.prey[0].stun, 0);
});

test('une cible capturée ou sortie de scène ne reçoit pas de dommage à distance', () => {
  for (const change of [f => { f.prey[0].status = 'captured'; }, f => {
    const target = worlds.reserveHuntSceneV2('vharuun', 'vharuun-landing');
    f.prey[0].x = target.spawn.x; f.prey[0].y = target.spawn.y;
    Object.assign(f.hybrid.actors['prey:0'], { sceneId: target.id, lastSafeX: target.spawn.x, lastSafeY: target.spawn.y });
  }]) {
    let field = encounter(); field = step(field, { dive: 'lethal' }); const locked = structuredClone(field.hybrid.canopy.dive), hp = field.prey[0].hp;
    change(field); field = step(field, {}, locked.impactTick - field.tick);
    assert.equal(field.prey[0].hp, hp); assert.equal(canopy.reserveHuntDiveFeedbackV1(field).reason, 'target-lost');
    assert.equal(field.player.x, locked.landing.x); assert.equal(field.player.y, locked.landing.y);
  }
});

test('les dégâts létaux et l’honneur restent distincts de la neutralisation et de la capture', () => {
  let field = encounter({ draft: { doctrine: 'clan', preyArmament: 'disarmed' } });
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  const hp = field.prey[0].hp; field = step(field, { dive: 'lethal' }); const impact = field.hybrid.canopy.dive.impactTick;
  field = step(field, {}, impact - field.tick);
  assert.equal(field.prey[0].hp, Math.max(0, hp - 55)); assert.equal(field.honorIncidents, 1); assert.equal(field.prey[0].captureTicks, 0);
  let unarmed = encounter({ draft: { equipment: 'unarmed' } }); unarmed = step(unarmed, { dive: 'lethal' }); assert.equal(unarmed.hybrid.canopy.dive, null);
  unarmed = step(unarmed); unarmed = step(unarmed, { dive: 'stun' }); assert(unarmed.hybrid.canopy.dive);
  unarmed = step(unarmed, {}, unarmed.hybrid.canopy.dive.impactTick - unarmed.tick); assert.equal(unarmed.prey[0].stun, 40);
});

test('le readout et le corps du chasseur se tournent vers une cible située derrière lui', () => {
  let field = perched(); field = place(field, { x: tree.x - 55, y: tree.y }, 'prey:0');
  field.player.facing = 1; field = step(field, { dive: 'stun' });
  assert.equal(field.player.facing, -1); assert.equal(field.hybrid.player.aimX, -1);
  assert.equal(canopy.reserveHuntDiveReadoutV1(field, 'lethal').kind, 'stun');
});

test('reprise en préparation, en vol et en récupération rejoue exactement le même avenir', () => {
  for (const elapsed of [5, 20, 35]) {
    let field = step(encounter(), { dive: 'stun' }); field = step(field, {}, elapsed);
    let reloaded = JSON.parse(JSON.stringify(field)); assert(sim.reserveHuntFieldValidV1(reloaded));
    for (let i = 0; i < 50; i++) {
      const input = { move: i % 3 ? 0 : -1, attack: 'stun', capture: true };
      field = step(field, input); reloaded = step(reloaded, input); assert.deepEqual(reloaded, field);
    }
  }
});

test('la récupération bloque le montage, les actions normales et la capture jusqu’au vrai retour d’appui', () => {
  let field = encounter({ supports: [{ id: 'mount:one', kind: 'mount', name: 'Cendre', maxHealth: 180 }] });
  field = place(field, { x: tree.x + 55, y: tree.y }, 'mount:one'); field.hybrid.order = 'hold'; field.hybrid.holdPosition = { x: tree.x + 55, y: tree.y, sceneId: SCENE };
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  field = step(field, { dive: 'stun' }); field = step(field, {}, field.hybrid.canopy.dive.impactTick - field.tick);
  const scan = field.hybrid.scanUntil;
  field = step(field, { mount: true, cloak: true, scan: true, capture: true, extract: true, interact: true, jump: true, dodge: true, order: 'track', attack: 'lethal', move: 1 });
  assert.equal(field.player.mounted, false); assert.equal(field.player.cloak, false); assert.equal(field.hybrid.scanUntil, scan); assert.equal(field.hybrid.order, 'hold');
  assert.equal(field.prey[0].captureTicks, 0); assert.equal(v2.reserveHuntCanCaptureV2(field, 'prey:0'), false);
  field = finishAction(field); field = step(field, { capture: true }); assert.equal(field.prey[0].captureTicks, 1);
});

test('la capture habitat-v2 ne traverse pas un coin solide tandis que le contrat historique reste exact', () => {
  for (const modern of [false, true]) {
    let field = place(ready({ modern }), { x: 540, y: 245 }); field = place(field, { x: 590, y: 195 }, 'prey:0');
    field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
    assert.equal(v2.reserveHuntCanCaptureV2(field, 'prey:0'), !modern);
    field = step(field, { capture: true, interact: true }, 45); assert.equal(field.prey[0].status, modern ? 'stunned' : 'captured');
    if (modern) { field = place(field, { x: 540, y: 190 }); field = step(field, { capture: true }, 45); assert.equal(field.prey[0].status, 'captured'); }
  }
});

test('les retours visuels expirent aussi pendant une extraction prolongée', () => {
  let field = encounter({ supports: [{ id: 'mount:one', kind: 'mount', name: 'Cendre', maxHealth: 180 }] });
  field = step(field, { dive: 'stun' }); field = finishAction(field); assert(field.hybrid.canopy.feedback);
  field = place(field, { x: 180, y: 530 }, 'player', 'vharuun-landing');
  field = place(field, { x: 840, y: 700 }, 'mount:one', 'vharuun-deep');
  field.phase = 'extraction'; field = step(field, {}, 100); assert.equal(field.hybrid.canopy.feedback, null);
});

test('les rivaux empruntent les deux liaisons puis redescendent sans ping-pong ni cible omnisciente', () => {
  let field = place(ready({ definitions: ['khar-vek'] }), { x: 1460, y: 510 }); field.player.cloak = true;
  field = place(field, tree, 'prey:0');
  field.hybrid.tactics.prey['prey:0'].lastKnown = { x: 650, y: 115, z: 0, sceneId: SCENE, tick: field.tick - 60, source: 'vision', targetId: 'player' };
  const path = [], points = [], original = { x: field.player.x, y: field.player.y };
  for (let i = 0; i < 310; i++) {
    field = step(field); const move = field.hybrid.habitat.actors['prey:0'].traversal;
    if (move?.kind === 'leap' && !path.includes(move.toPerchId)) path.push(move.toPerchId);
    points.push({ x: field.prey[0].x, y: field.prey[0].y });
    assert(field.hybrid.canopy.rivals['prey:0'].leaps <= 2);
  }
  assert.deepEqual(path, [terrain.perches[1].id, terrain.perches[2].id]);
  assert(points.every((point, i) => !i || Math.hypot(point.x - points[i - 1].x, point.y - points[i - 1].y) < 20));
  assert.equal(field.hybrid.actors['prey:0'].z, 0); assert.deepEqual({ x: field.player.x, y: field.player.y }, original);
});

test('un traqueur qui reprend le contact conserve sa fenêtre de reposition puis choisit la descente utile', () => {
  let field = place(ready({ definitions: ['vek-thaar'] }), { x: 1460, y: 510 }); field = place(field, tree, 'prey:0');
  field.hybrid.tactics.prey['prey:0'].lastKnown = { x: 650, y: 115, z: 0, sceneId: SCENE, tick: field.tick - 60, source: 'vision', targetId: 'player' };
  field = step(field, {}, 43); assert(field.hybrid.habitat.actors['prey:0'].perchId);
  field = place(field, { x: 600, y: 115 }); field.hybrid.tactics.prey['prey:0'].alert = 100;
  field = step(field, {}, 30); assert(field.hybrid.habitat.actors['prey:0'].perchId, 'le contact ne supprime pas immédiatement la fenêtre de bond');
  let sawLeap = false;
  for (let i = 0; i < 190; i++) { field = step(field); sawLeap ||= field.hybrid.habitat.actors['prey:0'].traversal?.kind === 'leap'; }
  assert(sawLeap); assert.equal(field.hybrid.actors['prey:0'].z, 0);
});

test('données forgées et références étrangères sont refusées sans perdre les checkpoints valides', () => {
  const field = step(step(encounter(), { dive: 'stun' }), {}, 20);
  const bad = change => { const next = structuredClone(field); change(next); assert.equal(sim.reserveHuntFieldValidV1(next), false); };
  bad(f => { f.hybrid.canopy.version = 2; }); bad(f => { f.hybrid.canopy.dive.targetId = 'ghost'; });
  bad(f => { f.hybrid.canopy.dive.fromPerchId = terrain.perches[4].id; });
  bad(f => { f.hybrid.canopy.dive.impactTick++; }); bad(f => { f.hybrid.canopy.dive.resolved = true; });
  bad(f => { f.player.x += 1; }); bad(f => { f.hybrid.player.z += 1; });
  bad(f => { f.hybrid.canopy.rivals['prey:0'].leaps = 3; });
  bad(f => { f.phase = 'insertion'; }); bad(f => { f.player.mounted = true; });
  bad(f => { delete f.hybrid.habitat; });
});

test('une incapacité en vol conserve sa pose datée et le prochain step est strictement immuable', () => {
  let field = step(step(encounter(), { dive: 'stun' }), {}, 20); field.player.hp = 0; field = step(field);
  assert.equal(field.phase, 'incapacitated'); const loaded = JSON.parse(JSON.stringify(field)); assert(sim.reserveHuntFieldValidV1(loaded));
  assert.equal(sim.stepReserveHuntField(loaded, { dive: 'lethal', move: 1 }), loaded);
});

test('l’import lie le retour d’impact à l’action résolue et les anciens appuis au secteur du rival', () => {
  let field = step(encounter({ definitions: ['sere-voss', 'ilya-rhen'] }), { dive: 'stun' });
  field = step(field, {}, field.hybrid.canopy.dive.impactTick - field.tick);
  assert(field.hybrid.canopy.dive.resolved); assert(sim.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(field))));
  for (const mutate of [f => { f.hybrid.canopy.feedback = null; }, f => { f.hybrid.canopy.feedback.targetId = 'prey:1'; },
    f => { f.hybrid.canopy.feedback.point.x++; }, f => { f.hybrid.canopy.feedback.kind = 'lethal'; },
    f => { f.hybrid.canopy.feedback.hit = false; f.hybrid.canopy.feedback.reason = 'evaded'; }]) {
    const next = structuredClone(field); mutate(next); assert.equal(sim.reserveHuntFieldValidV1(next), false);
  }
  const rival = place(ready({ definitions: ['khar-vek'] }), tree, 'prey:0');
  rival.hybrid.canopy.rivals['prey:0'] = { nextLeapTick: rival.tick + 45, previousPerchId: tree.entryPerchId, leaps: 0 };
  assert(sim.reserveHuntFieldValidV1(rival));
  const wrongScene = structuredClone(rival);
  wrongScene.hybrid.canopy.rivals['prey:0'].previousPerchId = data.reserveHuntHabitatSceneV1('vharuun-ring').perches[0].id;
  assert.equal(sim.reserveHuntFieldValidV1(wrongScene), false);
  rival.hybrid.canopy.rivals['prey:0'].previousPerchId = null; rival.hybrid.canopy.rivals['prey:0'].leaps = 1;
  assert.equal(sim.reserveHuntFieldValidV1(rival), false);
});

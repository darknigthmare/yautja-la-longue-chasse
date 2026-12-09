import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHuntDriverV2 } from './helpers/reserve-hunt-driver-v2.mjs';

const source = homeworldSceneSsrV78();
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const hybrid = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const tactics = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const canopy = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const data = source.load('app/game/systems/reserveHuntHabitatWorldsV2.ts');
const geometry = source.load('app/game/systems/reserveHuntHabitatGeometryV2.ts');
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const saves = source.load('app/game/save.ts');
const catalogue = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function create(worldId = 'vharuun', definitionId = 'ilya-rhen', version = 3) {
  return canopy.enableReserveHuntCanopyV1(habitat.enableReserveHuntHabitatV1(tactics.enableReserveHuntTacticsV1(hybrid.upgradeReserveHuntFieldV2(sim.createReserveHuntFieldV1({
    runId: 'habitat:all-sectors:3', shipId: 'classic-predator-spaceship',
    draft: { ...domain.createReserveHuntV1('habitat-all-sectors').draft, worldId, headStartSeconds: 0 },
    loadout: saves.defaultSave().loadout, paidCost: 64, launchRevision: 1,
    prey: [{ id: 'prey:0', definitionId, source: 'stasis' }], supports: [],
  }))), version));
}
function step(field, input = {}, count = 1) {
  for (let i = 0; i < count; i++) {
    field = sim.stepReserveHuntField(field, input);
    assert(sim.reserveHuntFieldValidV1(field), `checkpoint valide ${field.hybrid.sceneId} tick${field.tick}, z${field.hybrid.player.z}`);
  }
  return field;
}
function quiet(worldId = 'vharuun', definitionId = 'ilya-rhen', version = 3) {
  const field = create(worldId, definitionId, version); field.prey[0].status = 'escaped';
  return step(field, {}, 210);
}
/** Local collision fixtures below deliberately start in a selected scene. The
 * four navigation scenarios never call this helper or alter a live position. */
function place(field, sceneId, point, id = 'player', z = 0) {
  field = structuredClone(field);
  const actor = id === 'player' ? field.player : field.prey.find(p => p.id === id);
  const motion = id === 'player' ? field.hybrid.player : field.hybrid.actors[id];
  const scene = worlds.reserveHuntSceneV2(field.worldId, sceneId);
  Object.assign(actor, { x: point.x, y: point.y });
  const safe = geometry.reserveHuntHabitatSupportedV2(scene, { ...point, z: 0 }) ? point : scene.spawn;
  Object.assign(motion, { sceneId, z, vz: 0, grounded: true, lastSafeX: safe.x, lastSafeY: safe.y,
    lastPortalTick: Math.max(0, field.tick - 30), route: [], routeGoal: '', routeTick: field.tick });
  Object.assign(field.hybrid.habitat.actors[id], { perchId: null, traversal: null, exposedUntil: 0, movingUntil: 0, canopyUntil: 0, shelter: null });
  if (id === 'player') {
    field.hybrid.sceneId = sceneId; field.hybrid.transition = null; motion.previousInteract = false; motion.previousJump = false;
    if (!field.hybrid.visitedSceneIds.includes(sceneId)) field.hybrid.visitedSceneIds.push(sceneId);
  } else {
    actor.status = 'active'; actor.hp = catalogue.reservePreyV1(actor.definitionId).maxHealth;
    Object.assign(field.hybrid.tactics.prey[id], { intent: 'unaware', alert: 0, lastKnown: null, attack: null,
      phaseUntil: 0, revealedUntil: 0, lookX: -1, lookY: 0, home: { sceneId, x: point.x, y: point.y, z: 0 } });
    Object.assign(field.hybrid.canopy.rivals[id], { nextLeapTick: 0, previousPerchId: null, leaps: 0 });
  }
  return field;
}
function perched(sceneId, index = 0, definitionId = 'ilya-rhen') {
  const tree = data.reserveHuntHabitatSceneForRulesV1(sceneId, 3).trees[index];
  return step(step(place(quiet('vharuun', definitionId), sceneId, tree), { interact: true }), {}, 42);
}

for (const world of worlds.RESERVE_HUNT_WORLDS_V2) test(`${world.id} : les cinq nouveaux secteurs se jouent depuis la dépose et se sauvegardent`, () => {
  let field = quiet(world.id), played = 0;
  const pilot = reserveHuntDriverV2(worlds);
  const until = (condition, input, maximum = 5500) => {
    for (let tick = 0; tick < maximum && !condition(); tick++) {
      field = step(field, input()); played++;
      if (played % 137 === 0) field = JSON.parse(JSON.stringify(field));
    }
    assert(condition(), `trajet joué atteint dans ${field.hybrid.sceneId}: ${field.player.x},${field.player.y}`);
  };
  for (const scene of world.scenes.filter(s => s.mode !== 'belt')) {
    until(() => field.hybrid.sceneId === scene.id, () => pilot.travel(field, scene.id));
    field = step(field, {}, 20);
    const terrain = data.reserveHuntHabitatSceneForRulesV1(scene.id, 3), cover = terrain.covers.find(c => c.kind !== 'canopy' && c.minZ === 0);
    const center = { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 };
    until(() => distance(field.player, center) < 12 && field.hybrid.player.grounded, () => pilot.toward(field, center));
    field = step(field, {}, 30);
    assert.equal(habitat.reserveHuntActorCoverV1(field, 'player')?.id, cover.id, 'cachette rejointe avec les contrôles du jeu');
    if (!terrain.trees.length) continue;
    const tree = terrain.trees[0];
    until(() => distance(field.player, tree) < 30 && field.hybrid.player.grounded, () => pilot.toward(field, tree));
    field = step(field, { interact: true }); assert.equal(field.hybrid.habitat.actors.player.traversal?.kind, 'climb');
    field = step(field, {}, 13);
    const restored = step(JSON.parse(JSON.stringify(field)), {}, 29); field = step(field, {}, 29);
    assert.deepEqual(restored, field, 'reprise exacte pendant la montée');
    const perch = terrain.perches.find(p => p.id === field.hybrid.habitat.actors.player.perchId);
    assert(perch);
    const before = worlds.reserveSceneProjectV2(scene, field.player, field.hybrid.player.z);
    field = step(field, { move: 1 }, 8);
    const after = worlds.reserveSceneProjectV2(scene, field.player, field.hybrid.player.z);
    assert(after.x > before.x && Math.abs(after.y - before.y) < .00001, 'droite écran garde les pieds sur le même segment');
    field = step(field, { move: -1 }, 8);
    const target = terrain.perches.find(p => p.id === habitat.reserveHuntHabitatReadoutV1(field).leapTargets[0].perchId);
    field = step(field, { jump: true, move: 1 }); assert.equal(field.hybrid.habitat.actors.player.traversal?.toPerchId, target.id);
    field = step(field, {}, 42); assert.equal(field.hybrid.habitat.actors.player.perchId, target.id);
    const targetTree = terrain.trees.find(t => t.id === target.treeId), landing = geometry.reserveHuntHabitatLandingPointV2(scene, targetTree, target.z);
    field = step(step(field, { interact: true }), {}, 32);
    assert.equal(field.hybrid.habitat.actors.player.perchId, null); assert.equal(field.hybrid.player.z, landing.z);
    assert.equal(field.player.x, landing.x); assert.equal(field.player.y, landing.y);
  }
  assert(played > 300, 'la navigation réelle a émis des contrôles entre les scènes');
});

for (const definition of ['ilya-rhen', 'marek-toll', 'sere-voss']) test(`${definition} : marche lente, hauteur et arrêt restent perceptibles dans un nouveau couvert iso`, () => {
  const sceneId = 'vharuun-landing', cover = data.reserveHuntHabitatSceneForRulesV1(sceneId, 3).covers.find(c => c.id.endsWith(':idol-brush'));
  const point = { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 };
  let field = place(place(quiet('vharuun', definition), sceneId, { x: 40, y: 650 }), sceneId, point, 'prey:0');
  const observer = { x: point.x - 230, y: point.y };
  assert(habitat.reserveHuntHabitatCanSeeV1(field, observer, 150, 'prey:0'));
  const before = field; field = step(field);
  assert(distance(field.prey[0], before.prey[0]) > .5 && distance(field.prey[0], before.prey[0]) < 2, `déplacement IA lent réel : ${distance(field.prey[0], before.prey[0])}`);
  assert.equal(habitat.reserveHuntActorCoverV1(field, 'prey:0').reason, 'moving');
  assert(habitat.reserveHuntHabitatCanSeeV1(field, observer, 150, 'prey:0'), 'le mouvement ne supprime pas l’avantage de hauteur');
  assert.equal(habitat.reserveHuntHabitatCanSeeV1(field, observer, 0, 'prey:0'), false);
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  let loaded = JSON.parse(JSON.stringify(field));
  for (let tick = 0; tick < 6; tick++) { field = step(field); loaded = step(loaded); assert.deepEqual(loaded, field); }
  assert.equal(habitat.reserveHuntActorCoverV1(field, 'prey:0').reason, 'hidden');
});

for (const [sceneId, treeIndex, target, z] of [
  ['vharuun-landing', 0, { x: 330, y: 430 }, 0],
  ['vharuun-roots', 1, { x: 620, y: 120 }, 116],
]) test(`${sceneId} : plongée, réception au vrai z et reprise conservent un impact unique`, () => {
  let field = place(perched(sceneId, treeIndex), sceneId, target, 'prey:0', z);
  field.prey[0].cooldown = 65; field.hybrid.tactics.prey['prey:0'].intent = 'recover'; field.hybrid.tactics.prey['prey:0'].phaseUntil = field.tick + 100;
  assert(canopy.reserveHuntDiveReadoutV1(field, 'stun').canStart, JSON.stringify(canopy.reserveHuntDiveReadoutV1(field, 'stun')));
  const safe = { x: field.hybrid.player.lastSafeX, y: field.hybrid.player.lastSafeY };
  field = step(field, { dive: 'stun' }); const action = structuredClone(field.hybrid.canopy.dive);
  assert.equal(action.landing.z, z);
  field = step(field, {}, 18); let loaded = JSON.parse(JSON.stringify(field));
  for (let tick = field.tick; tick <= action.finishTick; tick++) { field = step(field); loaded = step(loaded); assert.deepEqual(loaded, field); }
  assert.equal(field.hybrid.player.z, z); assert.equal(field.prey[0].stun, 56); assert.equal(field.hybrid.canopy.dive, null);
  if (z > 0) assert.deepEqual({ x: field.hybrid.player.lastSafeX, y: field.hybrid.player.lastSafeY }, safe, 'le palier ne remplace pas le dernier sol sûr');
});

test('la plongée refuse un trou, un bord sans réception complète et une plateforme à traverser', () => {
  const field = perched('vharuun-roots', 1);
  for (const [point, z, reason] of [[{ x: 620, y: 120 }, 0, 'blocked'], [{ x: 537, y: 120 }, 116, 'landing'], [{ x: 787.5, y: 120 }, 0, 'landing']]) {
    const candidate = place(field, 'vharuun-roots', point, 'prey:0', z);
    assert.equal(canopy.reserveHuntDiveReadoutV1(candidate, 'stun').reason, reason);
    if (point.x === 537) assert(sim.reserveHuntFieldValidV1(candidate), 'le bord réellement supporté reste importable');
    if (point.x === 787.5) assert.equal(sim.reserveHuntFieldValidV1(candidate), false, 'un faux grounded dans le vide est refusé');
  }
});

test('un rival monte depuis un vrai palier, jamais depuis un saut, et redescend sur ce palier', () => {
  const sceneId = 'vharuun-roots', tree = data.reserveHuntHabitatSceneForRulesV1(sceneId, 3).trees[1];
  const base = place(quiet('vharuun', 'khar-vek'), sceneId, tree, 'prey:0', 116);
  const memory = { sceneId, x: 365, y: 120, tick: base.tick - 60 };
  const airborne = structuredClone(base); airborne.hybrid.actors['prey:0'].z = 130; airborne.hybrid.actors['prey:0'].grounded = false; airborne.hybrid.actors['prey:0'].vz = 50;
  assert.equal(habitat.updateReserveHuntHabitatPreyV1(airborne, airborne.prey[0], memory, false, () => {}), false);
  assert.equal(airborne.hybrid.habitat.actors['prey:0'].traversal, null);
  assert(habitat.updateReserveHuntHabitatPreyV1(base, base.prey[0], memory, false, () => {}));
  assert.equal(base.hybrid.habitat.actors['prey:0'].traversal.from.z, 116);
  let field = step(base, {}, 42); assert(field.hybrid.habitat.actors['prey:0'].perchId);
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  field = step(field, {}, 33); assert.equal(field.hybrid.habitat.actors['prey:0'].perchId, null); assert.equal(field.hybrid.actors['prey:0'].z, 116);
});

test('un rival iso suit une liaison réellement jouée puis retrouve le sol, sans lire une cible cachée', () => {
  const sceneId = 'vharuun-landing', terrain = data.reserveHuntHabitatSceneForRulesV1(sceneId, 3), tree = terrain.trees[0];
  let field = place(place(quiet('vharuun', 'khar-vek'), sceneId, { x: 850, y: 610 }), sceneId, tree, 'prey:0');
  field.hybrid.tactics.prey['prey:0'].lastKnown = { x: 600, y: 390, z: 0, sceneId, tick: field.tick - 60, source: 'vision', targetId: 'player' };
  const path = new Set(); let crossedBlocker = false;
  for (let i = 0; i < 310; i++) {
    const previous = field.prey[0]; field = step(field);
    const traversal = field.hybrid.habitat.actors['prey:0'].traversal;
    if (traversal?.kind === 'leap') path.add(traversal.toPerchId);
    if (traversal && !worlds.reserveScenePointClearV2(worlds.reserveHuntSceneV2(field.worldId, sceneId), field.prey[0], 18)) crossedBlocker = true;
    assert(distance(previous, field.prey[0]) < 20); assert(field.hybrid.canopy.rivals['prey:0'].leaps <= 2);
  }
  assert(path.has(terrain.perches[1].id)); assert(crossedBlocker, 'la trajectoire légitime du rival passe réellement au-dessus de la racine');
  assert.equal(field.hybrid.actors['prey:0'].z, 0);
});

test('un air natif forgé au-dessus d’une racine est refusé pour le joueur et la proie sans exception d’import', () => {
  const base = place(quiet('vharuun', 'khar-vek'), 'vharuun-landing', { x: 120, y: 530 }, 'prey:0');
  assert(sim.reserveHuntFieldValidV1(base));
  const forge = id => {
    const field = structuredClone(base), actor = id === 'player' ? field.player : field.prey[0];
    const motion = id === 'player' ? field.hybrid.player : field.hybrid.actors[id];
    Object.assign(actor, { x: 390, y: 220 }); Object.assign(motion, { z: 150, vz: -400, grounded: false });
    return field;
  };
  for (const id of ['player', 'prey:0']) {
    const field = forge(id);
    assert(geometry.reserveHuntHabitatBodyClearV2(worlds.reserveHuntSceneV2('vharuun', 'vharuun-landing'), { x: 390, y: 220, z: 150 }));
    assert.equal(sim.reserveHuntFieldValidV1(field), false, `${id} ne possède aucun appui ni trajet qui justifie cette hauteur`);
  }
  for (const mutate of [f => { f.hybrid.habitat.actors = null; }, f => { f.hybrid.habitat.actors.player = null; },
    f => { f.hybrid.habitat.actors.player.perchId = 'inconnu'; }, f => { f.hybrid.habitat.actors.player.traversal = {}; },
    f => { f.hybrid.canopy = null; }, f => { f.hybrid.canopy.dive = {}; }]) {
    const field = forge('player'); mutate(field);
    assert.doesNotThrow(() => assert.equal(sim.reserveHuntFieldValidV1(field), false));
  }
});

test('un vrai bond du joueur au-dessus de la racine reste importable et reprend sa trajectoire exacte', () => {
  const sceneId = 'vharuun-landing', scene = worlds.reserveHuntSceneV2('vharuun', sceneId);
  let field = step(perched(sceneId), { move: 1, jump: true }), crossedBlocker = false;
  assert.equal(field.hybrid.habitat.actors.player.traversal?.kind, 'leap');
  for (let tick = 0; tick < 42; tick++) {
    if (!worlds.reserveScenePointClearV2(scene, field.player, 18)) {
      crossedBlocker = true;
      assert.equal(field.hybrid.habitat.actors.player.traversal?.kind, 'leap');
      const restored = step(JSON.parse(JSON.stringify(field)));
      field = step(field); assert.deepEqual(restored, field);
    } else field = step(field);
  }
  assert(crossedBlocker, 'le contrôle positif ne reste pas à côté de l’obstacle');
  assert.equal(field.hybrid.habitat.actors.player.perchId, data.reserveHuntHabitatSceneForRulesV1(sceneId, 3).perches[1].id);
});

test('imports refusés pour géométrie étrangère, appui inventé et branche iso décalée', () => {
  const field = perched('vharuun-landing');
  for (const mutate of [f => { f.hybrid.habitat.version = 2; }, f => { f.player.y += 1; },
    f => { f.hybrid.habitat.actors.player.perchId = data.reserveHuntHabitatSceneForRulesV1('vharuun-roots', 3).perches[0].id; },
    f => { f.hybrid.habitat.actors.player.perchId = null; }]) {
    const forged = structuredClone(field); mutate(forged); assert.equal(sim.reserveHuntFieldValidV1(forged), false);
  }
  const side = perched('vharuun-roots');
  for (const mutate of [f => { f.hybrid.player.lastSafeX = 787.5; }, f => { f.hybrid.player.lastSafeY = 121; }]) {
    const forged = structuredClone(side); mutate(forged); assert.equal(sim.reserveHuntFieldValidV1(forged), false);
  }
});

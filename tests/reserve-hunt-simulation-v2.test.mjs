import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHuntDriverV2 } from './helpers/reserve-hunt-driver-v2.mjs';

const source = homeworldSceneSsrV78();
const v1 = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const v2 = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const terrain = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const api = source.load('app/game/systems/reserveHuntV1.ts');
const saves = source.load('app/game/save.ts');
const tactics = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const canopy = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const world = id => terrain.reserveHuntWorldV2(id);
const scene = (field, id = field.hybrid.sceneId) => terrain.reserveHuntSceneV2(field.worldId, id);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Fixed historical geometry: the current preparation default has a separate layout.
function create(options = {}) {
  const draft = { ...api.createReserveHuntV1('simulation-owner').draft, worldId: 'vharuun', headStartSeconds: 0, preyArmament: 'disarmed', ...options.draft };
  const base = v1.createReserveHuntFieldV1({ runId: 'hybrid:simulation:1', shipId: 'classic-predator-spaceship', draft,
    loadout: options.loadout ?? saves.defaultSave().loadout, paidCost: 64, launchRevision: 1,
    prey: options.prey ?? [{ id: 'prey:one', definitionId: 'sere-voss', source: 'stasis' }], supports: options.supports ?? [] });
  if (options.legacy) return base;
  const field = v2.upgradeReserveHuntFieldV2(base);
  return options.canopy ? canopy.enableReserveHuntCanopyV1(habitat.enableReserveHuntHabitatV1(tactics.enableReserveHuntTacticsV1(field))) : field;
}
function step(field, input = {}, count = 1) {
  let result = field;
  for (let n = 0; n < count; n += 1) {
    result = v1.stepReserveHuntField(result, input);
    assert(v1.reserveHuntFieldValidV1(result), `snapshot valide à ${result.tick} (${result.hybrid?.sceneId ?? 'legacy'})`);
  }
  return result;
}
function ready(options = {}) { return step(create(options), {}, 210); }
function quiet(field) {
  const result = structuredClone(field);
  for (const prey of result.prey) prey.status = 'escaped';
  return result;
}
function place(field, id, point, actorId = 'player') {
  const result = structuredClone(field), target = scene(result, id);
  const actor = actorId === 'player' ? result.player : [...result.prey, ...result.supports].find(value => value.id === actorId);
  const motion = actorId === 'player' ? result.hybrid.player : result.hybrid.actors[actorId];
  actor.x = point.x; actor.y = target.mode === 'side' ? target.height / 2 : point.y;
  Object.assign(motion, { sceneId: id, z: 0, vz: 0, grounded: true, lastSafeX: actor.x, lastSafeY: actor.y,
    lastPortalTick: Math.max(0, result.tick - 30), route: [], routeGoal: '', routeTick: result.tick });
  if (actorId === 'player') {
    result.hybrid.sceneId = id; result.hybrid.transition = null; motion.previousInteract = false; motion.previousJump = false;
    if (!result.hybrid.visitedSceneIds.includes(id)) result.hybrid.visitedSceneIds.push(id);
  }
  assert(v1.reserveHuntFieldValidV1(result), `fixture géométriquement valide ${id}:${actorId}`);
  return result;
}
function assertNoSolid(field, actor, state, radius = 18) {
  assert(terrain.reserveScenePointClearV2(scene(field, state.sceneId), actor, radius), 'aucun corps ne traverse une empreinte solide');
}

test('la conversion au lancement conserve manifeste, charge, doctrine, équipement et identité sans modifier V1', () => {
  const base = create({ legacy: true }), before = JSON.stringify(base), field = v2.upgradeReserveHuntFieldV2(base);
  assert.equal(JSON.stringify(base), before);
  assert(!base.hybrid);
  for (const key of ['runId', 'shipId', 'paidCost', 'launchRevision', 'loadout', 'draft']) assert.deepEqual(field[key], base[key]);
  assert.deepEqual(field.prey.map(prey => prey.id), base.prey.map(prey => prey.id));
  assert(v1.reserveHuntFieldValidV1(field));
  assert(v1.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(field))));
  assert.equal(field.hybrid.preyEscapeTick, field.player.landTick + 14400);
  assert.throws(() => v2.upgradeReserveHuntFieldV2(step(base)), /conserve son terrain/);
  const old = step(base, {}, 121);
  assert(!old.hybrid); assert.equal(old.player.y, 438);
});

test('les nouvelles entrées sont bornées et les anciennes restent utilisables', () => {
  for (const input of [{}, { move: -1 }, { moveY: 1, jump: true, interact: false, dodge: true, scan: true, order: 'hold' }]) assert(v1.reserveHuntInputValidV1(input));
  for (const input of [{ moveY: .5 }, { move: 2 }, { order: 'teleport' }, { sceneId: 'vharuun-hub' }, { jump: 1 }, { scan: null }]) assert(!v1.reserveHuntInputValidV1(input));
  assert.throws(() => v2.stepReserveHuntFieldV2(create(), { moveY: 2 }), /invalides/);
});

test('la descente utilise z et laisse les coordonnées au sol intactes', () => {
  const start = create(), midway = step(start, {}, 75), landed = step(midway, {}, 50);
  assert.deepEqual({ x: midway.player.x, y: midway.player.y }, { x: start.player.x, y: start.player.y });
  assert(midway.hybrid.player.z > 0 && midway.hybrid.player.z < 420);
  assert.equal(landed.hybrid.player.z, 0); assert.equal(landed.phase, 'hunt');
  assert.equal(landed.prey[0].status, 'active');
});

test('la direction écran isométrique devient un vrai mouvement du sol, sans accélération diagonale', () => {
  const field = quiet(ready()), right = step(field, { move: 1 }), down = step(field, { moveY: 1 }), diagonal = step(field, { move: 1, moveY: 1 });
  assert(right.player.x > field.player.x && right.player.y < field.player.y);
  assert(down.player.x > field.player.x && down.player.y > field.player.y);
  assert(Math.abs(distance(right.player, field.player) - distance(diagonal.player, field.player)) < .001);
  assertNoSolid(right, right.player, right.hybrid.player);
});

test('les 74 passages nécessitent leur proximité physique et conservent les mêmes acteurs', () => {
  let count = 0;
  for (const reserve of terrain.RESERVE_HUNT_WORLDS_V2) {
    const initial = quiet(ready({ draft: { worldId: reserve.id } }));
    const remote = step(initial, { interact: true });
    assert.equal(remote.hybrid.sceneId, initial.hybrid.sceneId);
    for (const sector of reserve.scenes) for (const portal of sector.portals) {
      const field = place(initial, sector.id, portal);
      const ids = field.prey.map(prey => prey.id), result = step(field, { interact: true });
      assert.equal(result.hybrid.sceneId, portal.targetSceneId);
      assert.deepEqual(result.prey.map(prey => prey.id), ids);
      assert.equal(result.prey[0].status, 'escaped');
      const destination = scene(result), arrival = destination.portals.find(candidate => candidate.id === portal.targetPortalId);
      assert.equal(result.player.x, arrival.spawn.x); assert.equal(result.player.y, arrival.spawn.y);
      const held = step(result, { interact: true }, 32);
      assert.equal(held.hybrid.sceneId, result.hybrid.sceneId, 'maintenir Interaction ne renvoie pas en boucle');
      count += 1;
    }
  }
  assert(count >= 70);
});

test('le passage étroit bloque une monture montée; la traversée large conserve son cavalier', () => {
  let field = quiet(ready({ supports: [{ id: 'mount:one', kind: 'mount', name: 'Sillage', maxHealth: 140 }] }));
  const sector = world(field.worldId).scenes.find(sector => sector.portals.some(portal => portal.clearance === 'footOnly') && sector.portals.some(portal => portal.clearance === 'wide'));
  for (const clearance of ['footOnly', 'wide']) {
    const portal = sector.portals.find(candidate => candidate.clearance === clearance);
    field = place(field, sector.id, portal);
    field = place(field, sector.id, portal, 'mount:one');
    field.player.mounted = true;
    const next = step(field, { interact: true });
    if (clearance === 'footOnly') { assert.equal(next.hybrid.sceneId, sector.id); assert.match(next.lastEvent, /Passage étroit/); }
    else { assert.equal(next.hybrid.sceneId, portal.targetSceneId); assert.equal(next.hybrid.actors['mount:one'].sceneId, next.hybrid.sceneId); }
  }
});

test('le saut latéral monte sur les plateformes et ne se répète pas à touche maintenue', () => {
  let field = quiet(ready()), sector = world(field.worldId).scenes.find(sector => sector.mode === 'side');
  const platform = [...sector.platforms].sort((a, b) => a.z - b.z)[0];
  field = place(field, sector.id, { x: platform.x + platform.width / 2, y: 120 });
  field = step(field, { jump: true }); let highest = field.hybrid.player.z;
  for (let n = 0; n < 60; n += 1) { field = step(field, { jump: true }); highest = Math.max(highest, field.hybrid.player.z); }
  assert(highest >= 80 && highest < 100, 'impulsion mesurée suffisante pour les paliers de58');
  assert.equal(field.hybrid.player.z, platform.z); assert(field.hybrid.player.grounded);
  assert.equal(field.player.y, 120);
});

test('les fossés sont franchissables par le saut réel et les chutes reviennent au dernier appui avec blessure', () => {
  const initial = quiet(ready()), sector = world(initial.worldId).scenes.find(sector => sector.mode === 'side' && sector.gaps.length);
  const gap = sector.gaps[0];
  let field = place(initial, sector.id, { x: gap.x - 30, y: 120 });
  field = step(field, { move: 1, jump: true });
  field = step(field, { move: 1 }, 28);
  assert(field.player.x > gap.x + gap.width + 10, 'la trajectoire a dépassé le bord opposé'); assert.equal(field.player.hp, 100);
  const safe = gap.x - 50;
  field = place(initial, sector.id, { x: safe, y: 120 }); field.player.x = gap.x + gap.width / 2;
  field = step(field, {}, 30);
  assert.equal(field.player.x, safe); assert.equal(field.player.hp, 88); assert.equal(field.hybrid.player.z, 0);
});

test('en beat’em up, un adversaire sur une autre profondeur ne reçoit pas un coup de mêlée', () => {
  let field = ready({ draft: { equipment: 'blades' } }), sector = world(field.worldId).scenes.find(sector => sector.mode === 'belt');
  const point = sector.spawn;
  field = place(field, sector.id, point);
  const enemyPoint = { x: point.x + 62, y: point.y + 100 };
  field = place(field, sector.id, enemyPoint, field.prey[0].id); field.prey[0].status = 'active';
  let next = step(field, { attack: 'stun' }); assert.equal(next.prey[0].stun, 0);
  next.player.cooldown = 0;
  next = place(next, sector.id, { x: point.x + 62, y: point.y + 15 }, next.prey[0].id);
  next = step(next, { attack: 'stun' }); assert(next.prey[0].stun > 0); assert.equal(next.hybrid.lastAttack.targetId, next.prey[0].id);
  assert(!v2.reserveHybridCanHitV2(sector, point, 0, { x: point.x + 40, y: point.y }, 150, 100));
});

test('les obstacles arrêtent les tirs et le chemin local contourne leurs empreintes', () => {
  const sector = terrain.RESERVE_HUNT_WORLDS_V2[0].scenes.find(sector => sector.mode === 'isometric' && sector.obstacles.length);
  const rect = sector.obstacles[0], a = { x: rect.x - 45, y: rect.y + rect.height / 2 }, b = { x: rect.x + rect.width + 45, y: a.y };
  assert(!v2.reserveHybridCanHitV2(sector, a, 0, b, 0, 1000));
  const route = v2.reserveHybridPathV2(sector, a, b, 18);
  assert(route.length > 1, 'le contour contient de vrais changements de direction');
  for (const point of route) assert(terrain.reserveScenePointClearV2(sector, point, 18));
  assert.deepEqual(route.at(-1), b);
});

test('le pilote repart d’un sol légal après esquive et rejoint sa marge de navigation sans déplacer le checkpoint', () => {
  let field = place(quiet(ready()), 'vharuun-floodplain', { x: 539, y: 348 });
  field.tick = 983;
  const sector = scene(field), target = sector.portals.find(portal => portal.targetSceneId === 'vharuun-confluence');
  const pilot = reserveHuntDriverV2(terrain);
  assert(terrain.reserveScenePointClearV2(sector, field.player, 18));
  assert(!terrain.reserveScenePointClearV2(sector, field.player, 30), 'repro : le vrai corps passe, sa marge de guidage ne passe pas');
  let rejoined = false, skirted = false;
  for (let tick = 0; tick < 600 && distance(field.player, target) > 15; tick += 1) {
    const before = JSON.stringify(field), previous = { x: field.player.x, y: field.player.y };
    const input = pilot.toward(field, target);
    assert.equal(JSON.stringify(field), before, 'le pilote émet des commandes sans corriger la position');
    field = step(field, input);
    assert.equal(field.hybrid.sceneId, sector.id);
    assert(distance(field.player, previous) <= 220 / 30 + .001, 'la reprise conserve la vitesse physique de marche');
    assertNoSolid(field, field.player, field.hybrid.player);
    rejoined ||= terrain.reserveScenePointClearV2(sector, field.player, 30);
    if (field.player.x >= 560 && field.player.x <= 725) {
      skirted = true;
    }
  }
  assert(rejoined && skirted, 'le pilote rejoint la grille et contourne réellement l’îlot');
  assert(distance(field.player, target) <= 15, 'le portail reste joignable par les commandes normales');
  // A 50-unit opening admits the real collider but not the 60-unit steering
  // envelope. Recovering a start must not silently widen this grid's routes.
  const narrow = { ...sector, width: 400, height: 300, obstacles: [
    { ...sector.obstacles[0], x: 180, y: 0, width: 40, height: 125 },
    { ...sector.obstacles[1], x: 180, y: 175, width: 40, height: 125 },
  ] };
  assert(terrain.reserveScenePointClearV2(narrow, { x: 200, y: 150 }, 18));
  assert(!terrain.reserveScenePointClearV2(narrow, { x: 200, y: 150 }, 30));
  const constrained = reserveHuntDriverV2({ ...terrain, reserveHuntSceneV2: () => narrow });
  assert.throws(() => constrained.toward({ ...field, player: { ...field.player, x: 60, y: 150 } }, { x: 340, y: 150 }), /No physical route/);
});

test('le pilote approche et capture près du couvert sans imposer le centre de la proie comme destination', () => {
  let field = place(quiet(ready()), 'vharuun-deep', { x: 220, y: 660 });
  const sector = scene(field), pilot = reserveHuntDriverV2(terrain), id = field.prey[0].id;
  field = place(field, sector.id, { x: 524, y: 302 }, id);
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  assert(v1.reserveHuntFieldValidV1(field));
  assert(!terrain.reserveScenePointClearV2(sector, field.prey[0], 30));
  // A narrower target footprint is also approachable; it never becomes a
  // destination through which the player's larger collider must pass.
  const narrowTarget = { ...field.prey[0], x: 522 };
  assert(terrain.reserveScenePointClearV2(sector, narrowTarget, 16));
  assert(!terrain.reserveScenePointClearV2(sector, narrowTarget, 18));
  assert.doesNotThrow(() => pilot.toward(field, narrowTarget));
  let changed = false;
  for (let tick = 0; tick < 350 && field.prey[0].status !== 'captured'; tick += 1) {
    // Reuse the same pilot after a real target-position change; its approach
    // must follow the new side of the cover instead of keeping a stale goal.
    if (tick === 12) { field = place(field, sector.id, { x: 524, y: 365 }, id); changed = true; }
    const before = JSON.stringify(field), previous = { x: field.player.x, y: field.player.y };
    const input = pilot.toward(field, field.prey[0]);
    assert.equal(JSON.stringify(field), before);
    field = step(field, { ...input, capture: true });
    assert(distance(field.player, previous) <= 220 / 30 + .001);
    assertNoSolid(field, field.player, field.hybrid.player);
  }
  assert(changed);
  assert.equal(field.prey[0].status, 'captured', 'la bonne approche permet le vrai maintien de capture');
  assert(distance(field.player, field.prey[0]) <= 85);
  assert(distance(field.player, field.prey[0]) > 5, 'le centre de la proie ne sert pas de point final');
});

test('les alliés suivent les passages étroits physiquement et la monture rejoint le débouché par la route large', () => {
  const supports = [{ id: 'karhek', kind: 'acolyte', name: 'Kar’hek', maxHealth: 180 }, { id: 'mount:one', kind: 'mount', name: 'Sillage', maxHealth: 180 }];
  let field = quiet(ready({ supports }));
  const side = world(field.worldId).scenes.find(sector => sector.mode === 'side');
  const entry = side.portals[0], approach = scene(field, entry.targetSceneId).portals.find(portal => portal.id === entry.targetPortalId);
  field = place(field, approach.targetSceneId, side.spawn);
  // Place the hunter near the far end, both allies at the original entrance.
  const exit = side.portals.find(portal => portal.id !== entry.id);
  field = place(field, side.id, { x: exit.x < side.width / 2 ? 200 : side.width - 200, y: 120 });
  field = place(field, entry.targetSceneId, approach.spawn, 'karhek');
  field = place(field, entry.targetSceneId, approach.spawn, 'mount:one');
  let entered = false, progressed = false;
  for (let n = 0; n < 3500; n += 1) {
    field = step(field);
    if (field.hybrid.actors.karhek.sceneId === side.id) { entered = true; if (distance(field.supports[0], field.player) < 120) progressed = true; }
    if (progressed && field.hybrid.actors['mount:one'].sceneId === exit.targetSceneId) break;
  }
  assert(entered, 'l’acolyte emprunte l’entrée'); assert(progressed, 'l’acolyte traverse les fossés et rejoint le joueur');
  assert.equal(field.hybrid.actors['mount:one'].sceneId, exit.targetSceneId);
  assert.notEqual(field.hybrid.actors['mount:one'].sceneId, side.id);
});

test('les proies continuent leur fuite hors écran, sans disparition avant la fenêtre du transport', () => {
  for (const reserve of terrain.RESERVE_HUNT_WORLDS_V2) {
    let field = ready({ draft: { worldId: reserve.id, dropZoneId: 'far' } });
    const identity = field.prey[0].id, entered = new Set([field.hybrid.actors[identity].sceneId]);
    for (let n = 0; n < 3000; n += 1) {
      field = step(field); entered.add(field.hybrid.actors[identity].sceneId);
      if (field.hybrid.actors[identity].sceneId === reserve.escape.sceneId && distance(field.prey[0], reserve.escape) <= reserve.escape.radius) break;
    }
    assert(entered.size > 1); assert.equal(field.hybrid.actors[identity].sceneId, reserve.escape.sceneId);
    assert.equal(field.prey[0].status, 'active');
    field.tick = field.hybrid.preyEscapeTick - 1;
    field = step(field); assert.equal(field.prey[0].status, 'escaped'); assert.equal(field.prey[0].id, identity);
  }
});

test('Capture reste un maintien local; un changement de secteur ne respawn pas le captif', () => {
  let field = ready(); const prey = field.prey[0];
  field = place(field, field.hybrid.sceneId, { x: field.player.x + 50, y: field.player.y }, prey.id);
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  field = step(field, { capture: true }, 44); assert.equal(field.prey[0].status, 'stunned');
  field = step(field, { capture: true }); assert.equal(field.prey[0].status, 'captured');
  const portal = scene(field).portals[0]; field = place(field, field.hybrid.sceneId, portal);
  field = step(field, { interact: true }); assert.equal(field.prey[0].status, 'captured'); assert.equal(field.prey[0].id, prey.id);
});

test('la capture habitat-v2 ne traverse pas un angle de racine et reprend du côté libre', () => {
  let field = ready({ canopy: true }); const identity = field.prey[0].id, sector = 'vharuun-landing';
  field = place(field, sector, { x: 326, y: 195 });
  field = place(field, sector, { x: 385, y: 136 }, identity);
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  assert(distance(field.player, field.prey[0]) < 85, 'la cible est proche mais derrière la racine');
  assert(!v2.reserveHybridCanHitV2(scene(field), field.player, 0, field.prey[0], 0, 90));
  field = step(field, { capture: true }, 45);
  assert.equal(field.prey[0].status, 'stunned');
  assert.equal(field.prey[0].captureTicks, 0, 'le maintien ne ferme pas un caisson à travers le décor');

  field = place(field, sector, { x: 325, y: 136 });
  field = step(field, { capture: true }, 44);
  assert.equal(field.prey[0].status, 'stunned'); assert.equal(field.prey[0].captureTicks, 44);
  field = step(field, { capture: true });
  assert.equal(field.prey[0].status, 'captured'); assert.equal(field.prey[0].captureTicks, 45);
  assert.equal(field.prey[0].id, identity, 'le contournement capture le même individu');
});

test('esquive, scan et ordres consomment leur propre état et respectent les verrous d’équipement', () => {
  let field = quiet(ready()); const start = field.player.energy;
  field = step(field, { dodge: true, scan: true, order: 'hold' });
  assert(field.player.energy < start - 19); assert(field.hybrid.dodgeUntil > field.tick); assert(field.hybrid.scanUntil > field.tick);
  assert.equal(field.hybrid.order, 'hold'); const paid = field.player.energy;
  field = step(field, { dodge: true, scan: true }, 2); assert(field.player.energy > paid, 'maintenir ne répète pas les dépenses');
  const naked = step(quiet(ready({ draft: { equipment: 'unarmed' } })), { cloak: true, scan: true, attack: 'lethal' });
  assert(!naked.player.cloak); assert.equal(naked.hybrid.scanUntil, 0); assert.equal(naked.hybrid.lastAttack, null);
});

test('le rappel attend les alliés encore en descente, puis les récupère au vrai point d’extraction', () => {
  let field = step(create({ supports: [{ id: 'mount:one', kind: 'mount', name: 'Sillage', maxHealth: 150 }] }), {}, 120);
  field = quiet(field); field = step(field, { extract: true }, 45);
  assert.equal(field.phase, 'extraction'); assert.equal(field.supports[0].status, 'descending');
  for (let n = 0; n < 180 && field.phase !== 'returned'; n += 1) field = step(field);
  assert.equal(field.phase, 'returned'); assert.equal(field.supports[0].status, 'extracted');
  const terminal = field; assert.equal(v1.stepReserveHuntField(field), terminal);
});

test('les snapshots, entrées et chemins persistés rejouent de manière déterministe après rechargement', () => {
  let a = quiet(ready()), b = JSON.parse(JSON.stringify(a));
  for (let n = 0; n < 240; n += 1) {
    const input = { move: n % 80 < 40 ? 1 : -1, moveY: n % 100 < 50 ? 1 : -1, jump: n === 30, scan: n === 55, dodge: n === 120 };
    const before = JSON.stringify(a); const next = v1.stepReserveHuntField(a, input); assert.equal(JSON.stringify(a), before);
    a = next; b = v1.stepReserveHuntField(b, input); assert.deepEqual(a, b);
  }
  assert(v1.reserveHuntFieldValidV1(a));
});

test('validation refuse les scènes inconnues, acteurs fantômes, chemins non bornés et coordonnées incohérentes', () => {
  const good = ready();
  const mutations = [
    field => { field.hybrid.sceneId = 'ghost'; },
    field => { field.hybrid.player.sceneId = 'other'; },
    field => { field.hybrid.actors.ghost = structuredClone(field.hybrid.player); },
    field => { delete field.hybrid.actors[field.prey[0].id]; },
    field => { field.hybrid.actors[field.prey[0].id].route = [{ x: Infinity, y: 120 }]; },
    field => { field.hybrid.player.z = Number.NaN; },
    field => { field.hybrid.player.route = [{ x: 120, y: 120, targetSceneId: 'ghost' }]; },
    field => { field.hybrid.preyEscapeTick += 1; },
    field => { field.hybrid.transition = { fromSceneId: field.hybrid.sceneId, toSceneId: 'ghost', tick: field.tick }; },
    field => { field.player.x = -1; },
  ];
  for (const mutate of mutations) { const field = structuredClone(good); mutate(field); assert(!v1.reserveHuntFieldValidV1(field)); }
});

test('les huit passages latéraux se traversent dans les deux sens avec les commandes de course et de saut', () => {
  for (const reserve of terrain.RESERVE_HUNT_WORLDS_V2) {
    const initial = quiet(ready({ draft: { worldId: reserve.id } }));
    for (const sector of reserve.scenes.filter(sector => sector.mode === 'side')) for (const direction of [1, -1]) {
      let field = place(initial, sector.id, { x: direction > 0 ? 80 : sector.width - 80, y: 120 });
      const target = direction > 0 ? sector.width - 80 : 80;
      let crossed = false, previousX = field.player.x;
      for (let n = 0; n < 800; n += 1) {
        const impending = sector.gaps.some(gap => direction > 0 ? gap.x - field.player.x >= 0 && gap.x - field.player.x < 36
          : field.player.x - gap.x - gap.width >= 0 && field.player.x - gap.x - gap.width < 36);
        field = step(field, { move: direction, jump: field.hybrid.player.grounded && impending });
        assert((field.player.x - previousX) * direction >= -.001, `${sector.id}: aucune remise au dernier appui pendant le trajet`);
        previousX = field.player.x;
        if ((field.player.x - target) * direction >= 0) { crossed = true; break; }
      }
      assert(crossed, `${sector.id} traversé vers ${direction > 0 ? 'droite' : 'gauche'}`);
    }
  }
});

test('la tolérance de bord et le tampon de saut absorbent un appui légèrement tardif ou anticipé', () => {
  const initial = quiet(ready()), sector = world(initial.worldId).scenes.find(sector => sector.mode === 'side' && sector.gaps.length), gap = sector.gaps[0];
  let field = place(initial, sector.id, { x: gap.x - 3, y: 120 });
  field = step(field, { move: 1 }); assert(!field.hybrid.player.grounded);
  field = step(field, { move: 1, jump: true }); assert(field.hybrid.player.vz > 300, 'saut accepté une trame après le bord');
  field = place(initial, sector.id, { x: 190, y: 120 });
  field.hybrid.player.z = 8; field.hybrid.player.vz = -170; field.hybrid.player.grounded = false; field.hybrid.player.coyoteUntil = 0;
  field = step(field, { jump: true });
  assert.equal(field.hybrid.player.jumpBufferUntil, field.tick + 4);
  field = step(field, {}, 2); assert(field.hybrid.player.vz > 300, 'saut anticipé déclenché à l’atterrissage');
});

test('une proie immobilisée ou un allié à terre poursuit sa chute sans état hp/statut incohérent', () => {
  const initial = ready({ supports: [{ id: 'karhek', kind: 'acolyte', name: 'Kar’hek', maxHealth: 100 }] });
  const sector = world(initial.worldId).scenes.find(sector => sector.mode === 'side' && sector.gaps.length), gap = sector.gaps[0];
  let field = place(initial, sector.id, { x: gap.x + 30, y: 120 }, initial.prey[0].id);
  const prey = field.prey[0], preyState = field.hybrid.actors[prey.id];
  prey.status = 'stunned'; prey.hp = 5; prey.stunnedUntil = field.tick + 450; prey.stun = 100;
  preyState.lastSafeX = gap.x - 50; preyState.lastSafeY = 120;
  field = place(field, sector.id, { x: 190, y: 120 }, 'karhek');
  const support = field.supports[0], at = field.hybrid.actors.karhek;
  support.hp = 0; support.status = 'down'; at.z = 70; at.grounded = false;
  field = step(field, {}, 40);
  assert.equal(field.prey[0].status, 'dead'); assert.equal(field.prey[0].hp, 0);
  assert.equal(field.hybrid.actors.karhek.z, 0); assert.equal(field.supports[0].status, 'down');
});

test('la touche contextuelle privilégie le caisson proche avant le portail et le rappel', () => {
  let field = ready(); const portal = scene(field).portals[0];
  field = place(field, field.hybrid.sceneId, portal);
  field = place(field, field.hybrid.sceneId, { x: portal.x - 30, y: portal.y }, field.prey[0].id);
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  const originalScene = field.hybrid.sceneId;
  field = step(field, { interact: true, capture: true, extract: true }, 45);
  assert.equal(field.hybrid.sceneId, originalScene); assert.equal(field.prey[0].status, 'captured');
  field = step(field); field = step(field, { interact: true, capture: true, extract: true });
  assert.equal(field.hybrid.sceneId, portal.targetSceneId);
});

test('Tenir conserve le point du groupe; Suivre le rejoint ensuite par déplacement continu', () => {
  let field = quiet(ready({ supports: [{ id: 'karhek', kind: 'acolyte', name: 'Kar’hek', maxHealth: 180 }] }));
  field = step(field, { order: 'hold' }); const held = { ...field.hybrid.holdPosition };
  field = step(field, { move: 1 }, 95);
  assert(distance(field.supports[0], held) < 70); assert(distance(field.supports[0], field.player) > 180);
  const far = distance(field.supports[0], field.player);
  field = step(field, { order: 'follow' });
  for (let n = 0; n < 180; n += 1) {
    const before = field.supports[0], previousScene = field.hybrid.actors.karhek.sceneId;
    field = step(field);
    if (previousScene === field.hybrid.actors.karhek.sceneId) assert(distance(before, field.supports[0]) <= 205 / 30 + .001);
  }
  assert(distance(field.supports[0], field.player) < far / 2);
});

test('une capture sur une plateforme exige la bonne élévation et garde le caisson sur son appui', () => {
  let field = ready(); const sector = world(field.worldId).scenes.find(sector => sector.mode === 'side');
  const platform = [...sector.platforms].sort((a, b) => a.z - b.z)[0], point = { x: platform.x + platform.width / 2, y: 120 };
  field = place(field, sector.id, point);
  field = place(field, sector.id, { x: point.x + 15, y: 120 }, field.prey[0].id);
  const prey = field.prey[0]; prey.status = 'stunned'; prey.stun = 100; prey.stunnedUntil = field.tick + 450;
  field.hybrid.actors[prey.id].z = platform.z;
  field = step(field, { capture: true }, 12); assert.equal(field.prey[0].captureTicks, 0, 'le sol ne capture pas à travers la plateforme');
  field = step(field, { jump: true, capture: true });
  field = step(field, { capture: true }, 65);
  assert.equal(field.prey[0].status, 'captured'); assert.equal(field.hybrid.actors[prey.id].z, platform.z);
  assert.equal(field.hybrid.player.z, platform.z);
});

test('monter près d’un obstacle ou du bord ne crée jamais un corps large dans une zone interdite', () => {
  const supports = [{ id: 'mount:one', kind: 'mount', name: 'Sillage', maxHealth: 180 }];
  const initial = quiet(ready({ supports })), id = 'vharuun-landing';
  for (const positions of [
    { hunter: { x: 490, y: 370 }, mount: { x: 430, y: 370 } },
    { hunter: { x: 18, y: 530 }, mount: { x: 60, y: 530 } },
  ]) {
    let field = place(initial, id, positions.hunter);
    field = place(field, id, positions.mount, 'mount:one');
    assert(v1.reserveHuntFieldValidV1(field));
    const before = JSON.stringify(field), next = step(field, { mount: true });
    assert.equal(JSON.stringify(field), before, 'le refus ne modifie pas le checkpoint source');
    assert(!next.player.mounted); assert.match(next.lastEvent, /davantage d’espace/);
    assert.deepEqual({ x: next.player.x, y: next.player.y }, positions.hunter);
    assert(distance(next.supports[0], positions.mount) <= 260 / 30 + .001, 'la monture continue sa marche sans être déplacée dans l’obstacle');
    const reloaded = JSON.parse(JSON.stringify(next)); assert(v1.reserveHuntFieldValidV1(reloaded));
    assert.deepEqual(v1.stepReserveHuntField(field, { mount: true }), next, 'le lot refusé dans le jeu reste rejouable et sauvegardable');
  }
  let field = place(initial, id, { x: 180, y: 530 });
  field = place(field, id, { x: 215, y: 530 }, 'mount:one');
  field = step(field, { mount: true }); assert(field.player.mounted, 'un dégagement suffisant autorise le montage');
  field = step(field); field = step(field, { mount: true }); assert(!field.player.mounted, 'descendre reste possible');
});

test('le montage attend un appui stable commun au chasseur et à son animal', () => {
  let field = quiet(ready({ supports: [{ id: 'mount:one', kind: 'mount', name: 'Sillage', maxHealth: 180 }] }));
  field = place(field, field.hybrid.sceneId, { x: field.player.x + 45, y: field.player.y }, 'mount:one');
  field = step(field, { jump: true });
  assert(!field.hybrid.player.grounded);
  field = step(field, { mount: true }); assert(!field.player.mounted); assert.match(field.lastEvent, /même niveau/);
  field = step(field, {}, 35);
  field = step(field, { mount: true }); assert(field.player.mounted, 'le montage redevient possible une fois au sol');
});

test('deux appuis libres autour d’un angle ne permettent pas de monter à travers le mur', () => {
  let field = quiet(ready({ supports: [{ id: 'mount:one', kind: 'mount', name: 'Sillage', maxHealth: 180 }] }));
  field = place(field, 'vharuun-landing', { x: 515, y: 285 });
  field = place(field, 'vharuun-landing', { x: 470, y: 330 }, 'mount:one');
  assert(terrain.reserveScenePointClearV2(scene(field), field.player, 34));
  assert(distance(field.player, field.supports[0]) < 95);
  field = step(field, { mount: true });
  assert(!field.player.mounted); assert.match(field.lastEvent, /obstacle te sépare/);
  assertNoSolid(field, field.supports[0], field.hybrid.actors['mount:one'], 34);
});

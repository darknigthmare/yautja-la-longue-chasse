import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const v1 = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const v2 = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const tactics = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const data = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const saves = source.load('app/game/save.ts');
const catalogue = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const BELT = 'vharuun-floodplain';
const terrain = data.reserveHuntHabitatSceneV1(BELT);
function create({ worldId = 'vharuun', definitions = ['sere-voss'], supports = [], draft = {}, enabled = true } = {}) {
  const field = tactics.enableReserveHuntTacticsV1(v2.upgradeReserveHuntFieldV2(v1.createReserveHuntFieldV1({
    runId: 'habitat:unit:1', shipId: 'classic-predator-spaceship',
    draft: { ...domain.createReserveHuntV1('habitat-unit').draft, worldId, headStartSeconds: 0, ...draft },
    loadout: saves.defaultSave().loadout, paidCost: 64, launchRevision: 1,
    prey: definitions.map((definitionId, index) => ({ id: `prey:${index}`, definitionId, source: 'stasis' })), supports })));
  return enabled ? habitat.enableReserveHuntHabitatV1(field) : field;
}
function step(field, input = {}, count = 1) {
  for (let i = 0; i < count; i++) {
    field = v1.stepReserveHuntField(field, input);
    assert(v1.reserveHuntFieldValidV1(field), `snapshot valide à ${field.tick}: ${JSON.stringify(field.hybrid.habitat)}`);
  }
  return field;
}
function ready(options = {}) {
  const field = create(options);
  for (const prey of field.prey) prey.status = 'escaped';
  return step(field, {}, 210);
}
function place(field, point, id = 'player', sceneId = BELT) {
  field = structuredClone(field);
  const actor = id === 'player' ? field.player : [...field.prey, ...field.supports].find(actor => actor.id === id);
  const motion = id === 'player' ? field.hybrid.player : field.hybrid.actors[id];
  Object.assign(actor, { x: point.x, y: point.y });
  Object.assign(motion, { sceneId, z: 0, vz: 0, grounded: true, lastSafeX: point.x, lastSafeY: point.y, lastPortalTick: Math.max(0, field.tick - 30), route: [], routeGoal: '', routeTick: field.tick });
  Object.assign(field.hybrid.habitat.actors[id], { perchId: null, traversal: null, exposedUntil: 0, movingUntil: 0, canopyUntil: 0, shelter: null });
  if (id === 'player') {
    field.hybrid.sceneId = sceneId; field.hybrid.transition = null; motion.previousInteract = false; motion.previousJump = false;
    if (!field.hybrid.visitedSceneIds.includes(sceneId)) field.hybrid.visitedSceneIds.push(sceneId);
  } else if ('definitionId' in actor) {
    actor.status = 'active'; actor.hp = catalogue.reservePreyV1(actor.definitionId).maxHealth;
    Object.assign(field.hybrid.tactics.prey[id], { intent: 'unaware', alert: 0, lastKnown: null, attack: null, phaseUntil: 0,
      revealedUntil: 0, lookX: -1, lookY: 0, home: { sceneId, x: point.x, y: point.y, z: 0 } });
  }
  assert(v1.reserveHuntFieldValidV1(field)); return field;
}
function climb(field, tree = terrain.trees[0], sceneId = BELT) {
  field = place(field, tree, 'player', sceneId);
  field = step(field, { interact: true, capture: true, extract: true });
  assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'climb');
  field = step(field, { interact: true }, 42);
  assert.equal(field.hybrid.habitat.actors.player.perchId, tree.entryPerchId);
  return step(field);
}
function until(field, predicate, decide = () => ({}), max = 600) {
  for (let i = 0; i < max && !predicate(field); i++) field = step(field, decide(field));
  assert(predicate(field), `condition atteinte: ${field.lastEvent}`); return field;
}

test('habitat est une extension immuable choisie au lancement tactique seulement', () => {
  const old = create({ enabled: false }), bytes = JSON.stringify(old), modern = habitat.enableReserveHuntHabitatV1(old);
  assert.equal(JSON.stringify(old), bytes); assert(!old.hybrid.habitat); assert.equal(modern.hybrid.habitat.version, 1);
  assert(v1.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(modern))));
  assert.throws(() => habitat.enableReserveHuntHabitatV1(step(old)), /lancement/);
  const withoutTactics = structuredClone(old); delete withoutTactics.hybrid.tactics;
  assert.throws(() => habitat.enableReserveHuntHabitatV1(withoutTactics), /lancement/);
});

test('les 24 arbres se montent et se descendent physiquement sans changer le plan au sol', () => {
  for (const sector of data.RESERVE_HABITAT_SCENES_V1.filter(sector => sector.trees.length)) {
    const world = worlds.RESERVE_HUNT_WORLDS_V2.find(world => world.scenes.some(scene => scene.id === sector.sceneId));
    const base = ready({ worldId: world.id });
    for (const tree of sector.trees) {
      let field = place(base, tree, 'player', sector.sceneId);
      field = step(field, { interact: true }); assert.equal(field.hybrid.player.z, 0);
      field = step(field, {}, 21);
      assert(field.hybrid.player.z > 0 && field.hybrid.player.z < sector.perches.find(perch => perch.id === tree.entryPerchId).z);
      assert.equal(field.player.y, tree.y);
      field = step(field, { interact: true }, 21);
      assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'perch');
      field = step(field, { interact: true }, 8); assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'perch', 'E maintenu ne redescend pas');
      field = step(field); field = step(field, { interact: true });
      assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'descend');
      field = step(field, {}, 32); assert.equal(field.hybrid.player.z, 0); assert.equal(field.player.y, tree.y);
      assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'ground');
    }
  }
});

test('les 16 liaisons se parcourent dans les deux sens et un saut tenu ne chaîne pas les branches', () => {
  for (const sector of data.RESERVE_HABITAT_SCENES_V1.filter(sector => sector.trees.length)) {
    const world = worlds.RESERVE_HUNT_WORLDS_V2.find(world => world.scenes.some(scene => scene.id === sector.sceneId));
    const base = ready({ worldId: world.id });
    for (const link of sector.links) for (const [fromId, toId] of [[link.fromPerchId, link.toPerchId], [link.toPerchId, link.fromPerchId]]) {
      const from = sector.perches.find(perch => perch.id === fromId), to = sector.perches.find(perch => perch.id === toId);
      let field = climb(base, sector.trees.find(tree => tree.id === from.treeId), sector.sceneId);
      const dir = to.x > from.x ? 1 : -1;
      field = step(field, { jump: true, move: dir });
      assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'leap');
      const start = field.player.x;
      field = step(field, { jump: true, move: dir }, 10); assert(Math.abs(field.player.x - start) > 20); assert.notEqual(field.player.x, to.x);
      field = step(field, { jump: true, move: dir }, 90);
      assert.equal(field.hybrid.habitat.actors.player.perchId, to.id); assert.equal(field.player.y, to.y);
      assert(field.player.x >= to.x - to.width / 2 + 18 && field.player.x <= to.x + to.width / 2 - 18);
    }
  }
});

test('un arbre exige son vrai plan et un cavalier reste au sol', () => {
  const tree = terrain.trees[0];
  let field = place(ready(), { x: tree.x, y: tree.y + 150 });
  field = step(field, { interact: true }); assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'ground');
  let mount = ready({ supports: [{ id: 'mount:one', kind: 'mount', name: 'Cendre', maxHealth: 180 }] });
  mount = place(mount, tree); mount = place(mount, tree, 'mount:one');
  mount = step(mount, { mount: true }); assert(mount.player.mounted);
  mount = step(mount, { interact: true }); assert.equal(habitat.reserveHuntHabitatReadoutV1(mount).mode, 'ground');
  assert.match(habitat.reserveHuntHabitatReadoutV1(mount).prompt, /monture/);
});

test('capture prioritaire et commandes bloquées pendant un appui en cours', () => {
  let field = place(ready(), terrain.trees[0]); field = place(field, field.player, 'prey:0');
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  field = step(field, { interact: true, capture: true, extract: true });
  assert.equal(field.prey[0].captureTicks, 1); assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'ground');
  field.prey[0].status = 'escaped'; field = step(field); field = step(field, { interact: true, attack: 'lethal' });
  assert.equal(habitat.reserveHuntHabitatReadoutV1(field).mode, 'climb'); assert.equal(field.hybrid.lastAttack, null);
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'lethal').reason, 'traversal');
  const before = field.player.x; field = step(field, { move: 1, moveY: 1, dodge: true, attack: 'lethal', capture: true }, 10);
  assert.equal(field.player.x, before); assert.equal(field.hybrid.lastAttack, null); assert.equal(field.extractionTicks, 0);
});

test('un rechargement au milieu d’une ascension ou d’un bond conserve exactement le futur', () => {
  let field = place(ready(), terrain.trees[0]); field = step(field, { interact: true }); field = step(field, {}, 19);
  let restored = JSON.parse(JSON.stringify(field)); assert(v1.reserveHuntFieldValidV1(restored));
  for (let i = 0; i < 30; i++) { field = step(field); restored = step(restored); assert.deepEqual(restored, field); }
  field = step(field, { jump: true, move: 1 }); field = step(field, {}, 11); restored = JSON.parse(JSON.stringify(field));
  for (let i = 0; i < 35; i++) { field = step(field, { move: -1 }); restored = step(restored, { move: -1 }); assert.deepEqual(restored, field); }
});

test('la végétation masque les deux camps, avec proximité, point de vue élevé et plans distincts', () => {
  const cover = terrain.covers.find(cover => cover.kind === 'fern'), center = { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 };
  let field = place(ready(), { x: center.x - 180, y: center.y }); field = place(field, center, 'prey:0');
  assert.equal(habitat.reserveHuntActorCoverV1(field, 'prey:0').reason, 'hidden');
  assert.equal(tactics.reserveHuntTacticalContactsV1(field).length, 0); assert.equal(v2.reserveHuntAttackReadoutV2(field, 'stun').targetId, null);
  assert(habitat.reserveHuntHabitatCanSeeV1(field, { x: center.x - 30, y: center.y }, 0, 'prey:0'));
  assert(habitat.reserveHuntHabitatCanSeeV1(field, field.player, 150, 'prey:0'));
  field = place(field, center); field = place(field, { x: center.x + 160, y: center.y }, 'prey:0');
  field = step(field); assert.equal(field.hybrid.tactics.prey['prey:0'].lastKnown, null, 'le chasseur caché ne livre pas sa position');
  field = place(field, { x: center.x, y: center.y - 100 }); assert.equal(habitat.reserveHuntActorCoverV1(field, 'player'), null);
});

test('le scanner révèle une silhouette sans intentions ni jauges et ne traverse pas un couvert solide', () => {
  const cover = terrain.covers.find(cover => cover.kind === 'fern'), center = { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 };
  let field = place(ready(), { x: center.x - 180, y: center.y }); field = place(field, center, 'prey:0');
  field.hybrid.scanUntil = field.tick + 100;
  const contact = tactics.reserveHuntTacticalContactsV1(field)[0]; assert.equal(contact.visibility, 'outline'); assert.equal(contact.intent, 'unaware'); assert.equal(contact.alert, 0); assert.equal(contact.windup, null);
  field = place(field, { x: 505, y: 270 }); field = place(field, { x: 790, y: 270 }, 'prey:0');
  assert.equal(tactics.reserveHuntTacticalContactsV1(field).length, 0);
});

test('mouvement, bruit, tir et impact ouvrent la cache avant son retour au calme', () => {
  const tree = terrain.trees[0]; let field = place(ready(), tree);
  assert.equal(habitat.reserveHuntActorCoverV1(field, 'player').reason, 'hidden');
  field = step(field, { move: 1 }); assert.equal(habitat.reserveHuntActorCoverV1(field, 'player').reason, 'moving');
  field = step(field, {}, 6); assert.equal(habitat.reserveHuntActorCoverV1(field, 'player').reason, 'hidden');
  field = step(field, { attack: 'stun' }); assert.equal(habitat.reserveHuntActorCoverV1(field, 'player').reason, 'exposed');
  assert.equal(field.hybrid.tactics.noises.at(-1).kind, 'weapon');
  field = step(field, {}, 89); assert.equal(habitat.reserveHuntActorCoverV1(field, 'player').reason, 'exposed');
  field = step(field); assert.equal(habitat.reserveHuntActorCoverV1(field, 'player').reason, 'hidden');
  field = climb(field); const noises = field.hybrid.tactics.noises;
  assert(noises.some(noise => noise.kind === 'step' && noise.z > 0), 'le tronc conserve des bruits à leur vraie hauteur');
  assert(noises.some(noise => noise.kind === 'landing' && noise.z > 0), 'la réception est audible');
});

test('le tir du chasseur atteint le sol depuis une branche mais les lames gardent leur portée verticale', () => {
  let field = climb(ready()); field = place(field, { x: 470, y: terrain.trees[0].y }, 'prey:0');
  field.loadout.weaponIds = ['plasma-caster', 'wristblades']; field.loadout.gearIds = ['netgun', 'motion-sensor'];
  const hp = field.prey[0].hp;
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'lethal').reason, 'ready');
  field = step(field, { attack: 'lethal' }); assert(field.prey[0].hp < hp);
  field.draft.equipment = 'blades'; field.player.cooldown = 0;
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'lethal').reason, 'height');
});

test('tir humain et filet menacent la canopée tandis qu’une frappe de sol reste au sol', () => {
  for (const definition of ['sere-voss', 'khar-vek', 'cryo-slate']) {
    let field = climb(ready({ definitions: [definition] }));
    field = place(field, { x: 425, y: terrain.trees[0].y }, 'prey:0');
    habitat.exposeReserveHuntHabitatActorV1(field, 'player', 150);
    field.hybrid.tactics.prey['prey:0'].alert = 100;
    field = step(field, {}, 45);
    if (definition === 'cryo-slate') { assert.equal(field.player.hp, 100); assert.equal(field.hybrid.tactics.feedback.length, 0); }
    else { assert(field.player.hp < 100); assert(field.hybrid.tactics.feedback.some(event => event.hitPlayer)); }
  }
});

test('une proie se replie physiquement dans un couvert puis cesse de s’y arrêter avant la fuite', () => {
  let field = place(ready({ draft: { preyArmament: 'disarmed' } }), { x: 1460, y: 510 }); field.player.cloak = true;
  field = place(field, { x: 500, y: 120 }, 'prey:0');
  field.hybrid.tactics.prey['prey:0'].lastKnown = { x: 630, y: 120, z: 0, sceneId: BELT, tick: field.tick, source: 'vision', targetId: 'player' };
  const start = field.prey[0].x;
  field = until(field, f => habitat.reserveHuntActorCoverV1(f, 'prey:0')?.concealed, () => ({}), 160);
  assert.notEqual(field.prey[0].x, start); assert(field.hybrid.habitat.actors['prey:0'].shelter);
  assert.equal(field.hybrid.tactics.prey['prey:0'].lastKnown.x, 630);
  const position = { x: field.prey[0].x, y: field.prey[0].y };
  field = step(field, {}, 220); assert.equal(field.hybrid.habitat.actors['prey:0'].shelter, null);
  assert(Math.hypot(field.prey[0].x - position.x, field.prey[0].y - position.y) > 20);
});

test('un rival Yautja utilise le tronc après perte de contact et revient au sol même neutralisé', () => {
  let field = place(ready({ definitions: ['khar-vek'] }), { x: 1460, y: 510 }); field.player.cloak = true;
  field = place(field, terrain.trees[0], 'prey:0');
  field.hybrid.tactics.prey['prey:0'].lastKnown = { x: 650, y: 115, z: 0, sceneId: BELT, tick: field.tick - 60, source: 'vision', targetId: 'player' };
  field = step(field); assert.equal(field.hybrid.habitat.actors['prey:0'].traversal.kind, 'climb');
  field = step(field, {}, 42); assert.equal(field.hybrid.habitat.actors['prey:0'].perchId, terrain.trees[0].entryPerchId);
  field.prey[0].status = 'stunned'; field.prey[0].stun = 100; field.prey[0].stunnedUntil = field.tick + 450;
  field = step(field, {}, 33); assert.equal(field.hybrid.actors['prey:0'].z, 0); assert.equal(field.hybrid.habitat.actors['prey:0'].perchId, null);
  assert.equal(field.prey[0].status, 'stunned');
});

test('l’odorat proche reste utile contre une silhouette cachée dans les herbes', () => {
  let field = place(ready({ definitions: ['hound-obsidian'] }), terrain.trees[0]); field.player.cloak = true;
  field = place(field, { x: 480, y: terrain.trees[0].y }, 'prey:0');
  assert.equal(habitat.reserveHuntActorCoverV1(field, 'player').reason, 'hidden');
  field = step(field); assert.equal(field.hybrid.tactics.prey['prey:0'].lastKnown.source, 'scent');
});

test('un troisième coup au bord d’une branche conserve l’appui du rival et son recul de combat', () => {
  let field = place(ready({ definitions: ['khar-vek'], draft: { preyArmament: 'disarmed', equipment: 'blades' } }), { x: 1460, y: 510 });
  field = place(field, terrain.trees[0], 'prey:0');
  field.hybrid.tactics.prey['prey:0'].lastKnown = { x: 650, y: 115, z: 0, sceneId: BELT, tick: field.tick - 60, source: 'vision', targetId: 'player' };
  field = step(field, {}, 43); assert(field.hybrid.habitat.actors['prey:0'].perchId);
  field = climb(field);
  const perch = terrain.perches[0]; field.prey[0].x = perch.x + perch.width / 2 - 18;
  field.hybrid.combo = 2; field.hybrid.comboUntil = field.tick + 42; field.player.facing = 1;
  field = step(field, { attack: 'stun' });
  assert(field.prey[0].stun > 0); assert(field.prey[0].cooldown >= 19);
  assert.equal(field.prey[0].x, perch.x + perch.width / 2 - 18);
  assert.equal(field.hybrid.actors['prey:0'].z, perch.z);
});

test('le validateur refuse faux appuis, liaisons forgées, coordonnées et échéances impossibles', () => {
  let moving = place(ready(), terrain.trees[0]); moving = step(moving, { interact: true }); moving = step(moving, {}, 10);
  const bad = change => { const candidate = structuredClone(moving); change(candidate); assert.equal(v1.reserveHuntFieldValidV1(candidate), false); };
  bad(f => { f.hybrid.habitat.version = 99; });
  bad(f => { f.hybrid.habitat.actors.ghost = structuredClone(f.hybrid.habitat.actors.player); });
  bad(f => { f.hybrid.habitat.actors.player.traversal.treeId = 'ghost'; });
  bad(f => { f.hybrid.habitat.actors.player.traversal.toPerchId = terrain.perches.at(-1).id; });
  bad(f => { f.hybrid.habitat.actors.player.traversal.finishTick += 1; });
  bad(f => { f.player.x += 1; });
  bad(f => { f.hybrid.habitat.actors.player.exposedUntil = f.tick + 151; });
  bad(f => { f.hybrid.habitat.actors.player.shelter = { sceneId: BELT, coverId: 'ghost', until: f.tick + 50 }; });
  const unsupported = place(ready(), terrain.trees[0]); unsupported.hybrid.player.z = 132;
  assert.equal(v1.reserveHuntFieldValidV1(unsupported), false);
});

test('une incapacité en cours d’ascension fige un checkpoint valide sans rejouer la traversée', () => {
  let field = place(ready(), terrain.trees[0]); field = step(field, { interact: true }); field = step(field, {}, 10);
  field.player.hp = 0; field = step(field); assert.equal(field.phase, 'incapacitated');
  const loaded = JSON.parse(JSON.stringify(field)); assert(v1.reserveHuntFieldValidV1(loaded));
  assert.equal(v1.stepReserveHuntField(loaded, { interact: true, jump: true }), loaded);
});

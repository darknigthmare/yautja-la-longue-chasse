import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const v2 = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const tactics = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const catalogue = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const terrain = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const saves = source.load('app/game/save.ts');
const BELT = 'vharuun-floodplain';
const scene = (field, id = field.hybrid.sceneId) => terrain.reserveHuntSceneV2(field.worldId, id);
// Fixed historical geometry: the current preparation default has a separate layout.
function create({ definitions = ['sere-voss'], supports = [], draft = {}, tactical = true } = {}) {
  const field = v2.upgradeReserveHuntFieldV2(sim.createReserveHuntFieldV1({ runId: 'tactics:unit:1', shipId: 'classic-predator-spaceship',
    draft: { ...domain.createReserveHuntV1('tactics-unit').draft, worldId: 'vharuun', headStartSeconds: 0, ...draft }, loadout: saves.defaultSave().loadout,
    paidCost: 64, launchRevision: 1, prey: definitions.map((definitionId, index) => ({ id: `prey:${index}`, definitionId, source: 'stasis' })), supports }));
  return tactical ? tactics.enableReserveHuntTacticsV1(field) : field;
}
function step(field, input = {}, count = 1) {
  let next = field;
  for (let n = 0; n < count; n += 1) {
    next = sim.stepReserveHuntField(next, input);
    assert(sim.reserveHuntFieldValidV1(next), `snapshot valide à ${next.tick}: ${JSON.stringify(next.hybrid.tactics)}`);
  }
  return next;
}
function ready(options = {}) {
  const field = create(options);
  for (const prey of field.prey) prey.status = 'escaped';
  return step(field, {}, 210);
}
function place(field, id, point, actorId = 'player', z = 0) {
  const next = structuredClone(field), sector = scene(next, id);
  const actor = actorId === 'player' ? next.player : [...next.prey, ...next.supports].find(actor => actor.id === actorId);
  const at = actorId === 'player' ? next.hybrid.player : next.hybrid.actors[actorId];
  actor.x = point.x; actor.y = sector.mode === 'side' ? sector.height / 2 : point.y;
  Object.assign(at, { sceneId: id, z, vz: 0, grounded: true, lastSafeX: actor.x, lastSafeY: actor.y, lastPortalTick: Math.max(0, next.tick - 30), route: [], routeGoal: '', routeTick: next.tick });
  if (actorId === 'player') {
    next.hybrid.sceneId = id; next.hybrid.transition = null;
    if (!next.hybrid.visitedSceneIds.includes(id)) next.hybrid.visitedSceneIds.push(id);
  } else if ('definitionId' in actor) {
    actor.status = 'active'; actor.hp = catalogue.reservePreyV1(actor.definitionId).maxHealth;
    const t = next.hybrid.tactics?.prey[actorId];
    if (t) Object.assign(t, { intent: 'unaware', alert: 0, lastKnown: null, attack: null, phaseUntil: 0,
      revealedUntil: 0, lookX: 1, lookY: 0, home: { sceneId: id, x: actor.x, y: actor.y, z: 0 } });
  }
  assert(sim.reserveHuntFieldValidV1(next));
  return next;
}
function encounter(definition = 'sere-voss', playerPoint = { x: 360, y: 120 }, enemyPoint = { x: 200, y: 120 }, options = {}) {
  let field = ready({ definitions: [definition], ...options });
  field = place(field, BELT, playerPoint);
  return place(field, BELT, enemyPoint, field.prey[0].id);
}
function until(field, predicate, decide = () => ({}), max = 600) {
  for (let n = 0; n < max && !predicate(field); n += 1) field = step(field, decide(field));
  assert(predicate(field), `condition atteinte en ${max} ticks`);
  return field;
}

// The opt-in must not rewrite a recorded launch or change an already started hunt.
test('la tactique est une extension explicite au départ et V2 conserve son ancien état sans extension', () => {
  const old = create({ tactical: false }), before = JSON.stringify(old), modern = tactics.enableReserveHuntTacticsV1(old);
  assert.equal(JSON.stringify(old), before); assert(!old.hybrid.tactics); assert.equal(modern.hybrid.tactics.version, 1);
  assert(sim.reserveHuntFieldValidV1(modern)); assert(sim.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(modern))));
  assert(!step(old, {}, 180).hybrid.tactics);
  assert.throws(() => tactics.enableReserveHuntTacticsV1(step(old)), /lancement/);
});

test('une position perdue reste datée et ne suit pas le chasseur devenu invisible ou parti ailleurs', () => {
  let field = encounter(); field.prey[0].cooldown = 65;
  field = step(field); const seen = structuredClone(field.hybrid.tactics.prey['prey:0'].lastKnown);
  assert.equal(seen.source, 'vision'); assert.equal(seen.x, 360);
  field = place(field, BELT, { x: 1450, y: 500 }); field.player.cloak = true;
  field = step(field, {}, 45);
  assert.deepEqual(field.hybrid.tactics.prey['prey:0'].lastKnown, seen);
  assert.notEqual(field.hybrid.tactics.prey['prey:0'].lastKnown.x, field.player.x);
  assert(['investigate', 'search'].includes(field.hybrid.tactics.prey['prey:0'].intent));
});

test('la vue respecte les obstacles et le camouflage, tandis qu’une bête proche peut retrouver une odeur', () => {
  let human = encounter(); human.player.cloak = true;
  human = step(human, {}, 3); assert.equal(human.hybrid.tactics.prey['prey:0'].lastKnown, null);
  let beast = encounter('hound-obsidian'); beast.player.cloak = true;
  beast = step(beast); assert.equal(beast.hybrid.tactics.prey['prey:0'].lastKnown.source, 'scent');
  let blocked = encounter('sere-voss', { x: 790, y: 270 }, { x: 505, y: 270 });
  assert(!tactics.reserveTacticalSightLineV1(scene(blocked), blocked.player, blocked.prey[0]));
  blocked = step(blocked); assert.equal(blocked.hybrid.tactics.prey['prey:0'].lastKnown, null);
});

test('un bruit fait examiner son lieu d’émission sans suivre la position cachée de son auteur', () => {
  let field = encounter(); field.hybrid.tactics.prey['prey:0'].lookX = -1; field.player.cloak = true; field.hybrid.player.aimX = -1; field.hybrid.player.aimY = 0; field.player.facing = -1;
  field = step(field, { attack: 'stun' }); const origin = { x: field.player.x, y: field.player.y };
  assert.equal(field.hybrid.tactics.noises.at(-1).kind, 'weapon');
  // The strike breaks cloak; restore cloak before the next sensing tick to isolate hearing.
  field.player.cloak = true; field = step(field);
  assert.equal(field.hybrid.tactics.prey['prey:0'].lastKnown.source, 'noise');
  field = place(field, BELT, { x: 1450, y: 500 }); field.player.cloak = true;
  field = step(field, {}, 15);
  assert.equal(field.hybrid.tactics.prey['prey:0'].lastKnown.x, origin.x);
  assert.equal(field.hybrid.tactics.prey['prey:0'].lastKnown.y, origin.y);
});

test('le télégraphe verrouille un point et un déplacement en profondeur esquive réellement le tir', () => {
  let field = until(encounter(), f => !!f.hybrid.tactics.prey['prey:0'].attack);
  const attack = structuredClone(field.hybrid.tactics.prey['prey:0'].attack), hp = field.player.hp;
  assert.equal(attack.kind, 'burst'); assert(attack.resolveTick - field.tick >= 18);
  assert.equal(tactics.reserveHuntTacticalContactsV1(field)[0].windup.target.y, 120);
  while (field.tick < attack.resolveTick) {
    field = step(field, { moveY: 1 });
    if (field.hybrid.tactics.prey['prey:0'].attack) assert.deepEqual(field.hybrid.tactics.prey['prey:0'].attack.target, attack.target);
  }
  assert.equal(field.player.hp, hp); assert(field.player.y > 220);
  assert.equal(field.hybrid.tactics.feedback.at(-1).hitPlayer, false);
  assert.equal(field.hybrid.tactics.prey['prey:0'].intent, 'recover');
});

test('rester dans la zone annoncée reçoit un seul impact suivi d’une vraie récupération', () => {
  let field = until(encounter(), f => !!f.hybrid.tactics.prey['prey:0'].attack);
  const at = field.hybrid.tactics.prey['prey:0'].attack.resolveTick, hp = field.player.hp;
  field = step(field, {}, at - field.tick - 1); assert.equal(field.player.hp, hp);
  field = step(field); assert(field.player.hp < hp); const after = field.player.hp;
  field = step(field, {}, 20); assert.equal(field.player.hp, after);
  assert.equal(field.hybrid.tactics.feedback.filter(event => event.hitPlayer).length, 1);
});

test('une charge déplace vraiment la bête vers son point annoncé et ne la téléporte pas sur une cible qui esquive', () => {
  let field = until(encounter('hound-obsidian', { x: 410, y: 120 }), f => !!f.hybrid.tactics.prey['prey:0'].attack);
  const attack = structuredClone(field.hybrid.tactics.prey['prey:0'].attack), startX = field.prey[0].x, hp = field.player.hp;
  field = until(field, f => f.hybrid.tactics.feedback.length > 0, () => ({ moveY: 1 }), 100);
  assert.equal(attack.kind, 'charge'); assert(field.prey[0].x > startX + 80);
  assert.equal(field.hybrid.tactics.feedback[0].target.y, attack.target.y); assert.equal(field.player.hp, hp);
});

test('le maître-filet ralentit brièvement et un saut ou une esquive rompt les liens sans bloquer la sauvegarde', () => {
  for (const action of ['jump', 'dodge']) {
    let field = until(encounter('khar-vek'), f => f.hybrid.tactics.snaredUntil > f.tick);
    assert(field.hybrid.tactics.snaredUntil <= field.tick + 45);
    const before = field.player.y; field = step(field, { moveY: 1 });
    assert(field.player.y - before < 4, 'le filet ralentit le déplacement');
    field = step(field, { [action]: true, moveY: 1 });
    assert(field.hybrid.tactics.snaredUntil <= field.tick);
    assert(sim.reserveHuntFieldValidV1(JSON.parse(JSON.stringify(field))));
  }
});

test('le traqueur Yautja est dissimulé, le scanner le révèle en contour et son attaque le rend visible', () => {
  let field = encounter('vek-thaar', { x: 430, y: 120 });
  assert.equal(tactics.reserveHuntTacticalContactsV1(field).length, 0);
  field = step(field, { scan: true });
  assert.equal(tactics.reserveHuntTacticalContactsV1(field)[0].visibility, 'outline');
  field = until(field, f => !!f.hybrid.tactics.prey['prey:0'].attack, () => ({}), 500);
  const visible = tactics.reserveHuntTacticalContactsV1(field)[0];
  assert.equal(visible.visibility, 'visible'); assert.equal(visible.windup.kind, 'blade');
});

test('un contour perçu de près conserve une source visuelle distincte du scanner', () => {
  const passive = encounter('vek-thaar', { x: 350, y: 120 });
  assert(passive.hybrid.scanUntil <= passive.tick, 'aucun scan n’a été activé');
  assert.equal(tactics.reserveHuntTacticalContactsV1(passive)[0].visibility, 'outline');
  tactics.observeReserveHuntTacticsV1(passive);
  const checkpoint = JSON.parse(JSON.stringify(passive));
  assert(sim.reserveHuntFieldValidV1(checkpoint));
  assert.equal(checkpoint.hybrid.tactics.observations['prey:0'].source, 'vision');

  let scanned = encounter('vek-thaar', { x: 430, y: 120 });
  assert.equal(tactics.reserveHuntTacticalContactsV1(scanned).length, 0);
  scanned = step(scanned, { scan: true });
  assert.equal(tactics.reserveHuntTacticalContactsV1(scanned)[0].visibility, 'outline');
  assert.equal(scanned.hybrid.tactics.observations['prey:0'].source, 'scan');
});

test('la période d’arrivée protège le joueur et le rappel protège uniquement le chasseur déjà à bord', () => {
  let field = encounter(); field.hybrid.transition = { fromSceneId: 'vharuun-landing', toSceneId: BELT, tick: field.tick };
  const hp = field.player.hp;
  field = step(field, {}, 17); assert.equal(field.player.hp, hp); assert.equal(field.hybrid.tactics.prey['prey:0'].lastKnown, null);
  field = step(field); assert(field.hybrid.tactics.prey['prey:0'].lastKnown);
  field = until(field, f => !!f.hybrid.tactics.prey['prey:0'].attack);
  field.phase = 'extraction'; field = step(field); assert.equal(field.player.hp, hp);
  // A distant active support keeps the extraction open and remains a physical target.
  let escort = encounter('sere-voss', { x: 360, y: 120 }, { x: 200, y: 120 }, { supports: [{ id: 'karhek', kind: 'acolyte', name: 'Kar’hek', maxHealth: 180 }] });
  escort = place(escort, BELT, { x: 350, y: 120 }, 'karhek');
  escort.hybrid.order = 'hold'; escort.hybrid.holdPosition = { sceneId: BELT, x: 350, y: 120 };
  escort = until(escort, f => f.hybrid.tactics.prey['prey:0'].attack?.targetId === 'karhek');
  const impact = escort.hybrid.tactics.prey['prey:0'].attack.resolveTick, initialHp = escort.supports[0].hp;
  escort = step(escort, {}, impact - escort.tick - 1);
  escort.phase = 'extraction'; escort = step(escort);
  assert.equal(escort.player.hp, 100); assert(escort.supports[0].hp < initialHp);
});

test('une frappe de sol ne touche pas une plateforme haute et perdre son appui annule la portée verticale', () => {
  let field = ready({ definitions: ['cryo-slate'] });
  const sector = terrain.reserveHuntWorldV2('vharuun').scenes.find(sector => sector.id === 'vharuun-roots');
  const platform = sector.platforms.find(platform => platform.z === 116);
  field = place(field, sector.id, { x: platform.x + platform.width / 2, y: 120 }, 'player', 116);
  field = place(field, sector.id, { x: field.player.x - 70, y: 120 }, 'prey:0');
  field.hybrid.tactics.prey['prey:0'].alert = 70;
  field = step(field, {}, 50); assert.equal(field.player.hp, 100); assert.equal(field.hybrid.tactics.feedback.length, 0);
  // Arm a strike on a shared platform, then let only the attacking body fall.
  field = place(field, sector.id, { x: platform.x + 80, y: 120 }, 'player', 116);
  field = place(field, sector.id, { x: platform.x + 35, y: 120 }, 'prey:0', 116);
  field.hybrid.tactics.prey['prey:0'].alert = 70;
  field = until(field, f => !!f.hybrid.tactics.prey['prey:0'].attack);
  field.hybrid.actors['prey:0'].z = 0; field.hybrid.actors['prey:0'].grounded = true;
  field = until(field, f => f.hybrid.tactics.feedback.length > 0);
  assert.equal(field.player.hp, 100); assert.equal(field.hybrid.tactics.feedback.at(-1).hitPlayer, false);
});

test('Pister ne choisit pas une trace globale jamais découverte dans un autre secteur', () => {
  const supports = [{ id: 'hound:one', kind: 'hound', name: 'Silex', maxHealth: 120 }];
  let field = ready({ supports }); const id = 'prey:0', deep = 'vharuun-deep';
  field = place(field, deep, { x: 840, y: 700 }, id);
  field.hybrid.tracks = [{ actorId: id, sceneId: deep, x: 840, y: 700, facing: 1, tick: field.tick }];
  assert.equal(tactics.reserveHuntKnownTrailV1(field), null);
  field = step(field, { order: 'track' }, 120);
  assert.equal(field.hybrid.actors['hound:one'].sceneId, field.hybrid.sceneId);
  assert.equal(tactics.reserveHuntKnownTrailV1(field), null);
  const trail = { actorId: id, sceneId: field.hybrid.sceneId, x: field.player.x + 100, y: field.player.y, facing: 1, tick: field.tick };
  field.hybrid.tracks.push(trail); field = step(field);
  assert.deepEqual(tactics.reserveHuntKnownTrailV1(field), { x: trail.x, y: trail.y, sceneId: trail.sceneId });
});

test('le readout choisit le même coup et explique profondeur, hauteur, portée, dos, obstacle et équipement', () => {
  let field = encounter('sere-voss', { x: 300, y: 120 }, { x: 360, y: 220 }, { draft: { equipment: 'blades' } });
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'stun').reason, 'depth');
  field = place(field, BELT, { x: 360, y: 135 }, 'prey:0');
  let readout = v2.reserveHuntAttackReadoutV2(field, 'stun'); assert(readout.canHit); const stun = field.prey[0].stun;
  field = step(field, { attack: 'stun' }); assert.equal(field.hybrid.lastAttack.targetId, readout.targetId); assert.equal(field.prey[0].stun - stun, readout.stunGain);
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'stun').reason, 'cooldown');
  field.player.cooldown = 0; field.hybrid.actors['prey:0'].z = 100;
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'stun').reason, 'height');
  field.hybrid.actors['prey:0'].z = 0; field = place(field, BELT, { x: 600, y: 120 }, 'prey:0');
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'stun').reason, 'range');
  field = place(field, BELT, { x: 245, y: 120 }, 'prey:0'); field.player.facing = 1;
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'stun').reason, 'facing');
  field.draft.equipment = 'unarmed'; assert.equal(v2.reserveHuntAttackReadoutV2(field, 'lethal').reason, 'equipment');
  field = encounter('sere-voss', { x: 790, y: 270 }, { x: 505, y: 270 }); field.player.facing = -1; field.hybrid.scanUntil = field.tick + 180;
  assert.equal(v2.reserveHuntAttackReadoutV2(field, 'lethal').reason, 'blocked');
});

test('les nouvelles mémoires et attaques se rejouent exactement après sérialisation sans modifier le checkpoint', () => {
  let field = encounter('khar-vek'), copy = JSON.parse(JSON.stringify(field));
  for (let n = 0; n < 180; n += 1) {
    const input = { moveY: n % 60 < 30 ? 1 : -1, scan: n === 30, jump: n === 90, attack: n % 40 === 0 ? 'stun' : undefined };
    const before = JSON.stringify(field); const next = sim.stepReserveHuntField(field, input);
    assert.equal(JSON.stringify(field), before); field = next; copy = sim.stepReserveHuntField(copy, input); assert.deepEqual(field, copy);
    assert(sim.reserveHuntFieldValidV1(field));
  }
  assert(field.hybrid.tactics.noises.length <= 16); assert(field.hybrid.tactics.knownTracks.length <= 24); assert(field.hybrid.tactics.feedback.length <= 12);
});

test('le validateur refuse horloges impossibles, points hors monde et identités inconnues dans la tactique', () => {
  const field = until(encounter(), f => !!f.hybrid.tactics.prey['prey:0'].attack);
  const mutations = [
    f => { f.hybrid.tactics.version = 2; },
    f => { f.hybrid.tactics.prey.ghost = structuredClone(f.hybrid.tactics.prey['prey:0']); },
    f => { delete f.hybrid.tactics.observations['prey:0']; },
    f => { f.hybrid.tactics.prey['prey:0'].attack.resolveTick += 1; },
    f => { f.hybrid.tactics.prey['prey:0'].attack.targetId = 'unknown'; },
    f => { f.hybrid.tactics.prey['prey:0'].attack.target.sceneId = 'vharuun-deep'; },
    f => { f.hybrid.tactics.prey['prey:0'].lastKnown.tick = f.tick + 1; },
    f => { f.hybrid.tactics.prey['prey:0'].lastKnown.x = Number.NaN; },
    f => { f.hybrid.tactics.snaredUntil = f.tick + 46; },
    f => { f.hybrid.tactics.knownTracks = [{ actorId: 'unknown', sceneId: BELT, x: 100, y: 100, tick: f.tick, facing: 1 }]; },
  ];
  for (const mutate of mutations) { const forged = structuredClone(field); mutate(forged); assert(!sim.reserveHuntFieldValidV1(forged)); }
});

test('parseSaveImport refuse une définition de proie inconnue dans une campagne tactique sans lever d’exception', () => {
  const owner = '2026-12-10T12:00:00.000Z', context = { shipId: 'classic-predator-spaceship', personalShipAvailable: true };
  let save = saves.defaultSave(owner), serial = 0;
  save.profile = { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  const act = payload => {
    const result = domain.runReserveHuntCommand(save, { ...payload, ownerCreatedAt: owner, expectedRevision: save.reserveHuntV1?.revision ?? 0, commandId: `parse-tactics:${++serial}` }, context);
    assert(result.ok, result.message); save = { ...save, ...result.update };
  };
  act({ type: 'buy', offerId: domain.getReserveHuntView(save, context).offers[0].id });
  act({ type: 'configure', draft: { ...save.reserveHuntV1.draft, preyIds: [save.reserveHuntV1.captives[0].id], headStartSeconds: 0 } });
  act({ type: 'launch', layout: 'hybrid-v2', encounterRules: 'tactics-v1' });
  assert(saves.parseSaveImport(JSON.stringify(save)).save);
  for (const definition of ['unknown-prey', null, 42, {}]) {
    const forged = structuredClone(save); forged.reserveHuntV1.active.prey[0].definitionId = definition;
    let decoded; assert.doesNotThrow(() => { decoded = saves.parseSaveImport(JSON.stringify(forged)); });
    assert.equal(decoded.save, null); assert.equal(decoded.failure, 'invalid-save');
  }
});

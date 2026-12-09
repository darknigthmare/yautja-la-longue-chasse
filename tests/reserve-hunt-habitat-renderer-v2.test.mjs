import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave } = source.load('app/game/save.ts');
const { createReserveHuntV1 } = source.load('app/game/systems/reserveHuntV1.ts');
const { createReserveHuntFieldV1, stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { upgradeReserveHuntFieldV2 } = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const { enableReserveHuntTacticsV1 } = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const { enableReserveHuntHabitatV1, reserveHuntHabitatReadoutV1 } = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const { enableReserveHuntCanopyV1 } = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const { RESERVE_HABITAT_ADDITIONAL_SCENES_V2, reserveHuntHabitatSceneForRulesV1 } = source.load('app/game/systems/reserveHuntHabitatWorldsV2.ts');
const { reserveHuntHabitatPerchSegmentV2 } = source.load('app/game/systems/reserveHuntHabitatGeometryV2.ts');
const { RESERVE_HUNT_WORLDS_V2, reserveSceneProjectV2 } = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const { HUNTER_RIG_CANVAS } = source.load('app/game/hunterRig.ts');
const { reserveHuntHabitatAssetsV1, reserveHuntHabitatLinkDirectionV2 } = source.load('app/game/ReserveHuntHabitatLayerV1.tsx');
const FIELD = 'app/game/ReserveHuntFieldV2.tsx', LAYER = 'app/game/ReserveHuntHabitatLayerV1.tsx', OVERLAY = 'app/game/ReserveHuntCanopyOverlayV1.tsx';
const OWNER = '2026-12-09T15:00:00.000Z';

/** SSR checks production geometry and components. These fixtures never enter
 * campaign storage and do not claim browser layout, hydration or physical input. */
function fixture(sceneId = 'vharuun-landing', version = 3) {
  const world = RESERVE_HUNT_WORLDS_V2.find(world => world.scenes.some(scene => scene.id === sceneId));
  const scene = world.scenes.find(scene => scene.id === sceneId), save = defaultSave(OWNER), state = createReserveHuntV1(OWNER);
  save.profile.hunterName = 'Darknigthmare';
  save.loadout = { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['netgun', 'motion-sensor'] };
  const draft = { ...state.draft, worldId: world.id, equipment: 'standard', headStartSeconds: 0, dropZoneId: 'near', preyIds: ['stasis:1:sere-voss'] };
  const base = createReserveHuntFieldV1({ runId: `reserve:${OWNER}:1`, shipId: 'game-preserve-ship', draft,
    loadout: save.loadout, paidCost: 52, launchRevision: 1,
    prey: [{ id: 'stasis:1:sere-voss', definitionId: 'sere-voss', source: 'stasis' }], supports: [] });
  const active = enableReserveHuntCanopyV1(enableReserveHuntHabitatV1(enableReserveHuntTacticsV1(upgradeReserveHuntFieldV2(base)), version));
  active.phase = 'hunt'; active.tick = 240;
  Object.assign(active.player, scene.spawn);
  Object.assign(active.hybrid.player, { sceneId, z: 0, vz: 0, grounded: true, lastSafeX: scene.spawn.x, lastSafeY: scene.spawn.y });
  active.hybrid.sceneId = sceneId;
  active.hybrid.visitedSceneIds = [...new Set([world.entrySceneId, sceneId])];
  const prey = active.prey[0], remote = world.scenes.find(candidate => candidate.id !== sceneId);
  Object.assign(prey, { ...remote.spawn, status: 'active' });
  Object.assign(active.hybrid.actors[prey.id], { sceneId: remote.id, z: 0, vz: 0, grounded: true });
  save.reserveHuntV1 = { ...state, draft, active };
  return { save, active, world, scene, prey };
}
function renderField(item) {
  item.save.reserveHuntV1.active = item.active;
  return source.render(FIELD, { save: item.save, onCommand() { assert.fail('Le rendu ne doit pas écrire.'); }, onExit() { assert.fail('Le rendu ne doit pas quitter.'); } });
}
const renderLayer = item => source.render(LAYER, { field: item.active, scene: item.scene, readout: reserveHuntHabitatReadoutV1(item.active) });
const step = (item, input = {}) => { item.active = stepReserveHuntField(item.active, input); return item.active; };
function climb(item, treeIndex = 0) {
  const habitat = reserveHuntHabitatSceneForRulesV1(item.scene.id, 3), tree = habitat.trees[treeIndex];
  Object.assign(item.active.player, { x: tree.x, y: tree.y });
  step(item, { interact: true });
  for (let tick = 0; tick < 45 && !item.active.hybrid.habitat.actors.player.perchId; tick++) step(item);
  assert.equal(item.active.hybrid.habitat.actors.player.perchId, tree.entryPerchId);
  return habitat.perches.find(perch => perch.id === tree.entryPerchId);
}
const attr = (html, name) => html.match(new RegExp(`${name}="([^"]*)"`))?.[1];

test('les vingt nouveaux secteurs rendent leurs habitats uniquement avec le contrat 3', () => {
  assert.equal(RESERVE_HABITAT_ADDITIONAL_SCENES_V2.length, 20);
  for (const habitat of RESERVE_HABITAT_ADDITIONAL_SCENES_V2) {
    const item = fixture(habitat.sceneId), before = structuredClone(item.active), html = renderLayer(item);
    for (const cover of habitat.covers) assert(html.includes(`data-reserve-cover="${cover.id}"`), cover.id);
    for (const perch of habitat.perches) assert(html.includes(`data-perch-support="${perch.id}"`), perch.id);
    if (['iskhel', 'khar-duun'].includes(item.world.id)) assert(!html.includes('data-reserve-tree='));
    assert.deepEqual(item.active, before);
    for (const version of [1, 2]) assert.equal(renderLayer(fixture(habitat.sceneId, version)), '', 'Une ancienne sortie garde son habitat enregistré.');
  }
});

test('le préchargement suit le catalogue enregistré, y compris les paliers de glace nouvellement couverts', () => {
  for (const world of RESERVE_HUNT_WORLDS_V2) {
    const assets = reserveHuntHabitatAssetsV1(world, 3);
    for (const scene of world.scenes) for (const cover of reserveHuntHabitatSceneForRulesV1(scene.id, 3).covers) {
      assert(assets.includes(cover.art), `couvert chargé avant son arrivée : ${cover.id}`);
    }
    assert.deepEqual(reserveHuntHabitatAssetsV1(world), reserveHuntHabitatAssetsV1(world, 1));
    assert.deepEqual(reserveHuntHabitatAssetsV1(world, 1), reserveHuntHabitatAssetsV1(world, 2));
  }
  const ice = RESERVE_HUNT_WORLDS_V2.find(world => world.id === 'iskhel');
  const shelf = '/game/assets/v19/biome-decor/ice/plt/plt-glacier-shelf-01-low-wide.webp';
  assert(!reserveHuntHabitatAssetsV1(ice, 2).includes(shelf));
  assert(reserveHuntHabitatAssetsV1(ice, 3).includes(shelf));
});

test('les branches iso projettent leur support physique sans incliner le sprite natif', () => {
  for (const habitat of RESERVE_HABITAT_ADDITIONAL_SCENES_V2) {
    const item = fixture(habitat.sceneId);
    if (item.scene.mode !== 'isometric') continue;
    const html = renderLayer(item);
    for (const perch of habitat.perches) {
      const { from, to } = reserveHuntHabitatPerchSegmentV2(perch);
      const a = reserveSceneProjectV2(item.scene, from, from.z), b = reserveSceneProjectV2(item.scene, to, to.z);
      assert(Math.abs(a.y - b.y) < 1e-8, 'Le support dessiné horizontal est également horizontal après projection physique.');
      assert(html.includes(`data-support-from-x="${a.x}" data-support-from-y="${a.y}" data-support-to-x="${b.x}" data-support-to-y="${b.y}"`));
      assert(!html.includes('skew(') && !html.includes('rotate('), 'Le dessin vertical existant garde ses proportions.');
    }
  }
});

test('marcher sur une branche iso garde les pieds sur le support et les indications dans le repère des commandes', () => {
  const item = fixture(), perch = climb(item), height = reserveSceneProjectV2(item.scene, perch, perch.z).y;
  for (const move of [-1, 1, 1, -1]) {
    const before = reserveSceneProjectV2(item.scene, item.active.player, item.active.hybrid.player.z);
    step(item, { move });
    const foot = reserveSceneProjectV2(item.scene, item.active.player, item.active.hybrid.player.z);
    assert((foot.x - before.x) * move > 0, 'La commande déplace réellement le chasseur dans la direction affichée.');
    assert(Math.abs(foot.y - height) < 1e-8);
  }
  const html = renderField(item);
  assert.match(html, /data-habitat-rules="3"/);
  assert.match(html, /data-canopy-mode="perch"/);
  assert.match(html, /Directions des branches reliées/);
  assert.match(html, /→ DROITE/);
  assert(!/PLAN (ARRIÈRE|AVANT|CENTRAL)/.test(html));
});

test('les directions de liaison suivent les axes écran, sans changer avec la hauteur de destination', () => {
  const item = fixture(), from = { x: 400, y: 400 };
  assert.equal(reserveHuntHabitatLinkDirectionV2(item.scene, from, { x: 500, y: 300, z: 230 }), '→ DROITE');
  assert.equal(reserveHuntHabitatLinkDirectionV2(item.scene, from, { x: 300, y: 500, z: 120 }), '← GAUCHE');
  assert.equal(reserveHuntHabitatLinkDirectionV2(item.scene, from, { x: 500, y: 500 }), '↓ BAS');
  assert.equal(reserveHuntHabitatLinkDirectionV2(item.scene, from, { x: 500, y: 400 }), '↘ BAS + DROITE');
});

test('les couverts latéraux gardent une seule ligne et le niveau réel de leurs plateformes', () => {
  for (const world of RESERVE_HUNT_WORLDS_V2) {
    const scene = world.scenes.find(scene => scene.mode === 'side'), item = fixture(scene.id), habitat = reserveHuntHabitatSceneForRulesV1(scene.id, 3);
    const raisedCover = habitat.covers.find(cover => cover.minZ > 0 && cover.kind !== 'canopy');
    assert(raisedCover);
    Object.assign(item.active.player, { x: raisedCover.x + raisedCover.width / 2, y: scene.height / 2 });
    Object.assign(item.active.hybrid.player, { z: raisedCover.minZ, grounded: true });
    const html = renderField(item);
    assert.match(html, /data-habitat-mode="platform"/);
    assert.match(html, /APPUI STABLE/);
    assert(html.includes(`data-cover-base-z="${raisedCover.minZ}"`));
    assert(!/data-cover-row="[1-9]/.test(html));
    assert(!/data-habitat-plane="(front|back|middle)"/.test(html));
    assert(!/PLAN (ARRIÈRE|AVANT|CENTRAL)/.test(html));
    assert.match(html, /aria-label="Se déplacer vers le haut" disabled="" data-reserve-control="up"/);
  }
});

test('un accès depuis une plateforme place son repère au niveau du chasseur', () => {
  const item = fixture('vharuun-roots'), tree = reserveHuntHabitatSceneForRulesV1(item.scene.id, 3).trees[1];
  const platform = item.scene.platforms.find(platform => tree.x >= platform.x + 18 && tree.x <= platform.x + platform.width - 18);
  assert(platform);
  Object.assign(item.active.player, { x: tree.x, y: item.scene.height / 2 });
  Object.assign(item.active.hybrid.player, { z: platform.z, grounded: true });
  const html = renderLayer(item);
  assert(html.includes(`data-access-z="${platform.z}"`));
  assert(html.includes(`bottom:${30 + platform.z}px`));
});

test('une descente bloquée au bout de branche explique le retour au tronc avant de proposer l’action', () => {
  const item = fixture('vharuun-roots');
  climb(item);
  for (let tick = 0; tick < 20; tick++) step(item, { move: 1 });
  const readout = reserveHuntHabitatReadoutV1(item.active), html = renderField(item);
  assert.equal(readout.mode, 'perch'); assert.equal(readout.canInteract, false);
  assert.equal(readout.prompt, 'Rejoins le tronc pour descendre sur un appui libre');
  assert(html.includes('data-context-action="descent-blocked"'));
  assert.match(html, /aria-label="Descente bloquée" disabled="" data-reserve-control="interact"/);
  assert.match(html, /title="Rejoins le tronc pour descendre sur un appui libre"/);
  assert(!html.includes('Interagir pour descendre · Sauter + direction'));
  assert(html.includes(`<span>${readout.prompt}</span>`));
  for (let tick = 0; tick < 16; tick++) step(item, { move: -1 });
  assert.equal(reserveHuntHabitatReadoutV1(item.active).canInteract, true);
  const control = renderField(item).match(/<button[^>]*data-reserve-control="interact"[^>]*>/)[0];
  assert(control.includes('aria-label="Descendre"'));
  assert(!control.includes('Rejoins le tronc'), 'Le motif d’indisponibilité disparaît une fois revenu sur la colonne libre.');
});

test('le cadrage initial de canopée inclut le rig et les deux extrémités de la montée', () => {
  const item = fixture(), tree = reserveHuntHabitatSceneForRulesV1(item.scene.id, 3).trees[0];
  Object.assign(item.active.player, { x: tree.x, y: tree.y });
  step(item, { interact: true });
  const traversal = item.active.hybrid.habitat.actors.player.traversal;
  assert(traversal);
  const html = renderField(item), scale = Number(attr(html, 'data-field-scale')), cameraY = Number(attr(html, 'data-field-camera-y'));
  assert.equal(attr(html, 'data-field-focus'), 'canopy');
  const rigHeight = 132 * HUNTER_RIG_CANVAS.height / HUNTER_RIG_CANVAS.width;
  for (const point of [traversal.from, traversal.to]) {
    const foot = reserveSceneProjectV2(item.scene, point, point.z);
    assert((foot.y - rigHeight - cameraY) * scale >= 142 - 1e-8, 'Rig dans la marge haute SSR, avant mesure navigateur du HUD.');
    assert((foot.y + 48 - cameraY) * scale <= 496 + 1e-8, 'Réception au-dessus de la marge basse SSR.');
  }
});

const readoutAt = (scene, point, locked = false) => ({ enabled: true, kind: 'stun', canStart: !locked, reason: locked ? 'busy' : 'ready', targetId: 'known-contact',
  targetPoint: { ...point, sceneId: scene.id }, energyCost: 18, windupTicks: 12, diveTicks: 18, recoveryTicks: 30,
  phase: locked ? 'windup' : 'idle', progress: .5, locked, stunGain: 56 });
function overlay(scene, point, expandedHabitat = true, locked = false) {
  return source.render(OVERLAY, { scene, player: { x: point.x - 100, y: point.y }, z: 210, readout: readoutAt(scene, point, locked),
    feedback: null, tick: 270, reducedMotion: true, preview: true, expandedHabitat, viewScale: .6 });
}
test('la réception latérale est ancrée au palier engagé sans inventer une profondeur', () => {
  const { scene } = fixture('vharuun-roots'), platform = scene.platforms[1], point = { x: platform.x + platform.width / 2, y: scene.height / 2, z: platform.z };
  const html = overlay(scene, point, true, true), foot = reserveSceneProjectV2(scene, point, point.z);
  assert(html.includes(`d="M${foot.x - 39} ${foot.y}L${foot.x + 39} ${foot.y}" class="footprint" data-footprint-mode="side"`));
  assert(html.includes(`data-dive-point-z="${platform.z}"`));
  assert(!html.includes('<ellipse'));
});

test('l’empreinte iso suit la projection du sol et le rendu historique garde sa forme', () => {
  const { scene } = fixture(), point = { x: 500, y: 400, z: 0 }, html = overlay(scene, point);
  const path = html.match(/<path d="([^"]+)" class="footprint" data-footprint-mode="isometric"/)[1];
  const numbers = path.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g).map(Number), xs = numbers.filter((_n, i) => i % 2 === 0), ys = numbers.filter((_n, i) => i % 2 === 1);
  assert(Math.abs((Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys)) - 2) < 1e-8);
  assert.match(overlay(scene, point, false), /rx="39" ry="16" class="footprint"/);
});

test('une entrée est proposée seulement au retour sur son appui réel', () => {
  const item = fixture('vharuun-roots'), portal = item.scene.portals[0];
  Object.assign(item.active.player, { x: portal.x, y: portal.y });
  Object.assign(item.active.hybrid.player, { z: 30, grounded: false });
  assert(!renderField(item).includes('data-context-action="portal"'));
  Object.assign(item.active.hybrid.player, { z: 0, grounded: true });
  assert(renderField(item).includes('data-context-action="portal"'));
});

test('dans la zone commune d’un portail et d’un tronc, le bouton et le hint suivent la priorité physique V3', () => {
  const item = fixture('avar-underwood'), point = { x: 1040, y: 95 };
  Object.assign(item.active.player, point);
  const readout = reserveHuntHabitatReadoutV1(item.active), html = renderField(item);
  assert.equal(readout.treeId, null); assert.equal(readout.canInteract, false); assert.equal(readout.prompt, null);
  const control = html.match(/<button[^>]*data-reserve-control="interact"[^>]*>/)[0];
  assert(control.includes('aria-label="Entrer"'));
  assert(html.includes('data-context-action="portal"'));
  assert(!html.includes('data-tree-near="true"'));
  step(item, { interact: true });
  assert.equal(item.active.hybrid.sceneId, 'avar-crowns', 'La commande annoncée franchit vraiment le portail.');
  const previous = fixture('avar-underwood', 2); Object.assign(previous.active.player, point);
  assert.equal(reserveHuntHabitatReadoutV1(previous.active).treeId, 'avar-underwood:back-east');
  step(previous, { interact: true });
  assert.equal(previous.active.hybrid.sceneId, 'avar-underwood');
  assert.equal(reserveHuntHabitatReadoutV1(previous.active).mode, 'climb', 'La priorité historique reste inchangée.');
});

test('les nouvelles sorties minérales décrivent leurs vrais couverts dans l’aide', () => {
  for (const sceneId of ['khar-landing', 'iskhel-landing']) {
    const html = renderField(fixture(sceneId));
    assert.match(html, /aria-label="Couverts du territoire"/);
    assert.match(html, /Rompre la ligne de vue/);
    assert(!html.includes('aria-label="Embuscade depuis une branche"'));
    assert(!html.includes('Les arbres marqués se rejoignent'));
  }
});

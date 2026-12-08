import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave } = source.load('app/game/save.ts');
const { createReserveHuntV1 } = source.load('app/game/systems/reserveHuntV1.ts');
const { createReserveHuntFieldV1, stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { upgradeReserveHuntFieldV2 } = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const { enableReserveHuntTacticsV1 } = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const { enableReserveHuntHabitatV1 } = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const { reserveHuntHabitatSceneV1, RESERVE_HABITAT_SCENES_V1 } = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const { RESERVE_HUNT_WORLDS_V2, reserveSceneProjectV2 } = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const FIELD = 'app/game/ReserveHuntFieldV2.tsx';
const { createReserveHuntControlPulseV2 } = source.load(FIELD);
const OWNER = '2026-12-08T14:00:00.000Z';

/** Render-only fixtures never enter campaign storage. The production actor and
 * world factories run; CSS class names are the only SSR substitution. */
function fixture(worldId = 'vharuun', mode = 'isometric', equipment = 'standard', tactics = false, habitat = false) {
  const save = defaultSave(OWNER);
  save.profile.hunterName = 'Darknigthmare';
  save.loadout = { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['netgun', 'motion-sensor'] };
  const state = createReserveHuntV1(OWNER);
  const draft = { ...state.draft, worldId, equipment, headStartSeconds: 0, dropZoneId: 'near', preyIds: ['stasis:1:sere-voss'] };
  const base = createReserveHuntFieldV1({ runId: `reserve:${OWNER}:1`, shipId: 'game-preserve-ship', draft,
    loadout: save.loadout, paidCost: 52, launchRevision: 1,
    prey: [{ id: 'stasis:1:sere-voss', definitionId: 'sere-voss', source: 'stasis' }], supports: [] });
  const upgraded = upgradeReserveHuntFieldV2(base);
  const encounter = tactics || habitat ? enableReserveHuntTacticsV1(upgraded) : upgraded;
  const active = habitat ? enableReserveHuntHabitatV1(encounter) : encounter, world = RESERVE_HUNT_WORLDS_V2.find(item => item.id === worldId);
  const scene = world.scenes.find(item => item.mode === mode);
  active.phase = 'hunt'; active.tick = 240;
  Object.assign(active.player, scene.spawn); Object.assign(active.hybrid.player, { sceneId: scene.id, z: 0, vz: 0, grounded: true });
  active.hybrid.sceneId = scene.id;
  active.hybrid.visitedSceneIds = [...new Set([world.entrySceneId, scene.id])];
  const prey = active.prey[0]; Object.assign(prey, { x: scene.spawn.x + 120, y: scene.spawn.y, status: 'active' });
  Object.assign(active.hybrid.actors[prey.id], { sceneId: scene.id, z: 0, vz: 0, grounded: true });
  save.reserveHuntV1 = { ...state, draft, active };
  return { save, active, world, scene, prey };
}
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.freeze(value); Object.values(value).forEach(freeze); }
  return value;
}
function render(save, extra = {}) {
  return source.render(FIELD, { save, ...extra, onCommand() { assert.fail('Le rendu initial ne doit pas écrire dans la campagne.'); }, onExit() { assert.fail('Le rendu initial ne doit pas quitter.'); } });
}

for (const mode of ['isometric', 'side', 'belt']) {
  test(`les quatre réserves rendent leur vrai terrain ${mode} et leur projection au sol`, () => {
    for (const world of RESERVE_HUNT_WORLDS_V2) {
      const { save, active, scene } = fixture(world.id, mode), before = structuredClone(save);
      const html = render(freeze(save)), point = reserveSceneProjectV2(scene, active.player);
      assert(html.includes(`data-field-mode="${mode}"`));
      assert(html.includes(`data-field-scene="${scene.id}"`));
      assert(html.includes(`data-terrain-mode="${mode}"`));
      assert(html.includes(`left:${point.x}px;top:${point.y}px;z-index:${100 + Math.round(point.depth)}`), 'Le pied du chasseur utilise la projection commune au terrain.');
      for (const prop of scene.props) assert(html.includes(`src="${prop.art}"`), `Décor natif ${prop.id} présent.`);
      for (const portal of scene.portals) assert(html.includes(`data-portal-target="${portal.targetSceneId}"`), 'Chaque liaison physique a un repère visible.');
      assert.deepEqual(save, before, 'Afficher une caméra ne déplace aucun acteur et ne réinitialise pas la chasse.');
    }
  });
}

test('la vue latérale expose les rebords praticables et les vraies brèches', () => {
  const { save, scene } = fixture('vharuun', 'side'), html = render(freeze(save));
  for (const platform of scene.platforms) {
    assert(html.includes(`data-reserve-platform="${platform.id}"`));
    if (platform.z >= 116) assert(html.includes(`data-reserve-platform-support="${platform.id}"`), 'Une branche haute garde un appui natif jusque dans le sol.');
    assert(html.includes(`x="${140 + platform.x}" y="${480 - platform.z}" width="${platform.width}"`), 'Le rebord supérieur visible utilise l’élévation du collider.');
  }
  for (const gap of scene.gaps) assert(html.includes(`data-reserve-gap="${gap.id}"`));
  assert.match(html, /data-reserve-control="jump"/);
  assert.match(html, /aria-label="Se déplacer vers le haut" disabled="" data-reserve-control="up"/);
});

test('les acteurs hors secteur ne sont pas dessinés et une élévation ne décale pas leur ombre au sol', () => {
  const { save, active, scene, prey } = fixture('avar-kesh', 'belt');
  const before = render(save);
  assert(before.includes(`data-prey-id="${prey.id}"`));
  active.hybrid.actors[prey.id].sceneId = 'avar-nest';
  const hidden = render(save);
  assert(!hidden.includes(`data-prey-id="${prey.id}"`), 'Le même individu reste dans sa scène, aucun clone local n’est dessiné.');
  active.hybrid.player.z = 78; active.hybrid.player.vz = 80; active.hybrid.player.grounded = false;
  const html = render(freeze(save)), point = reserveSceneProjectV2(scene, active.player);
  assert(html.includes(`left:${point.x}px;top:${point.y}px;z-index:${100 + Math.round(point.depth)}`));
  assert.match(html, /class="actorArt" style="bottom:78px"/);
  assert.match(html, /data-pose="jump"/);
  assert.match(html, /data-field-z="78"/);
});

test('les restrictions de paquetage restent visibles dans les trois caméras', () => {
  for (const [mode, equipment] of [['isometric', 'standard'], ['side', 'blades'], ['belt', 'unarmed']]) {
    const { save } = fixture('vharuun', mode, equipment), html = render(freeze(save));
    const slots = new Set([...html.matchAll(/data-rig-slot="([^"]+)"/g)].map(match => match[1]));
    assert(slots.has('body-torso') && slots.has('body-head'));
    if (equipment === 'standard') {
      for (const slot of ['armor-chest-classic', 'gauntlet-base', 'mask-jungle', 'caster-cannon', 'gear-netgun']) assert(slots.has(slot));
    } else {
      assert.deepEqual([...slots].filter(slot => /^(armor-|gauntlet-|mask-|caster-|weapon-|gear-)/.test(slot)), []);
      assert.equal(slots.has('wristblades'), equipment === 'blades');
      assert.match(html, /data-mask="off"/);
    }
  }
});

test('interagir reste une commande physique contextuelle; la carte n’offre aucun téléporteur', () => {
  const { save, active, scene } = fixture();
  Object.assign(active.player, { x: scene.portals[0].x, y: scene.portals[0].y });
  const html = render(freeze(save));
  assert.match(html, /data-portal-near="true"/);
  assert.match(html, /data-reserve-control="interact"[^>]*><span>Entrer<\/span>/);
  for (const action of ['left', 'right', 'up', 'down', 'jump', 'dodge', 'scan', 'order', 'stun', 'lethal']) assert(html.includes(`data-reserve-control="${action}"`));
  assert.match(html, /Liaisons physiques entre secteurs/);
  assert(!/button[^>]*data-portal/.test(html));
});

test('le rendu démarre en pause, honore les mouvements réduits et garde les atlas six cellules', () => {
  const { save } = fixture('khar-duun', 'belt'), html = render(freeze(save), { reducedMotion: true });
  assert.match(html, /data-field-paused="true"/);
  assert.match(html, /data-reduced-motion="true"/);
  assert.match(html, /background-size:600% 100%/);
  assert.match(html, /background-position:0% 0/);
  assert.match(html, /aria-label="Pause de chasse"/);
  assert.match(html, /Sauvegarder et quitter/);
});

test('le sol prélève une seule matière native, avec projection unique et lisière progressive', () => {
  for (const [worldId, crop] of [['vharuun', '836 0 418 627'], ['avar-kesh', '836 0 418 627'], ['khar-duun', '418 0 418 627'], ['iskhel', '0 627 418 627']]) {
    const { save, scene } = fixture(worldId), html = render(freeze(save));
    assert(html.includes(`viewBox="${crop}"`), 'Une cellule de matière est prélevée sans exposer l’atlas entier.');
    assert.match(html, /patternTransform="matrix\(\.72 \.36 -\.72 \.36 /);
    assert(html.includes(`mask="url(#reserve-floor-${scene.id}-natural-edge)"`));
    assert(!html.includes('stroke="#77846b"'), 'Le contour de plateau flottant a disparu.');
    assert.match(html, /class="framing"/);
  }
});

test('un impact à distance relie les acteurs projetés et respecte l’arme du manifeste', () => {
  for (const [kind, weapon, attack] of [['net', 'plasma-caster', 'stun'], ['plasma', 'plasma-caster', 'lethal'], ['disc', 'smart-disc', 'lethal'], ['arrow', 'yautja-bow', 'lethal']]) {
    const { save, active, prey } = fixture('vharuun', 'belt');
    active.loadout.weaponIds = ['wristblades', weapon];
    active.hybrid.lastAttack = { tick: active.tick, kind: attack, targetId: prey.id };
    const html = render(freeze(save));
    assert(html.includes(`data-reserve-projectile="${kind}"`));
    assert(!html.includes('class="attackArc"'), 'Un impact distant n’est pas montré comme un coup de lame au contact.');
  }
});

test('un contact tactique non perçu ne révèle ni acteur, ni trace brute, ni origine de tir', () => {
  const { save, active, scene, prey } = fixture('vharuun', 'side', 'standard', true);
  prey.x = active.player.x + 900;
  active.hybrid.tracks.push({ actorId: prey.id, sceneId: scene.id, tick: active.tick, x: active.player.x + 25, y: active.player.y, facing: 1 });
  active.hybrid.tactics.feedback.push({ id: 'hidden-miss', preyId: prey.id, kind: 'shot', sceneId: scene.id, tick: active.tick,
    target: { x: active.player.x, y: active.player.y, z: 0 }, hitPlayer: false });
  let html = render(save);
  assert(!html.includes(`data-prey-id="${prey.id}"`));
  assert(!html.includes(`data-reserve-target="${prey.id}"`));
  assert(!html.includes(`data-reserve-track="${prey.id}"`), 'Une trace dans le moteur reste inconnue jusqu’à son observation.');
  assert(!html.includes('data-enemy-impact="shot"'), 'Un tir manqué non perçu ne renseigne pas sa position.');
  active.hybrid.tactics.feedback[0].hitPlayer = true;
  html = render(freeze(save));
  const effects = html.match(/<svg class="enemyTelegraphs"[\s\S]*?<\/svg>/)?.[0] ?? '';
  assert(effects.includes('data-enemy-impact="shot"'), 'Le joueur voit son propre impact subi.');
  assert(!/<path d="M[^"]*L/.test(effects), 'L’impact connu ne trace pas un rayon jusqu’au tireur caché.');
});

test('un scanner fournit une silhouette derrière le couvert sans inventer une ligne de tir ou des jauges', () => {
  const { save, active, prey } = fixture('vharuun', 'isometric', 'standard', true);
  Object.assign(active.player, { x: 450, y: 360, facing: 1 });
  Object.assign(active.hybrid.player, { aimX: 1, aimY: 0 });
  Object.assign(prey, { x: 650, y: 360, stun: 42 });
  active.hybrid.scanUntil = active.tick + 60;
  const html = render(freeze(save));
  assert(html.includes(`data-prey-id="${prey.id}"`));
  assert.match(html, /data-contact-visibility="outline"/);
  assert.match(html, /data-target-reason="blocked" data-target-can-hit="false"/);
  assert.match(html, /Un obstacle coupe la ligne/);
  assert(!html.includes('data-target-stun='));
  assert(!html.includes('aria-label="Vitalité du contact"'));
  assert.match(html, /Contact masqué/);
});

test('le ciblage explique la profondeur et distingue la neutralisation de la vitalité et du caisson', () => {
  const { save, active, prey } = fixture('vharuun', 'belt', 'standard', true);
  Object.assign(active.player, { x: 200, y: 100, facing: 1 });
  Object.assign(prey, { x: 300, y: 200, stun: 42 });
  let html = render(save);
  assert.match(html, /data-target-reason="depth" data-target-can-hit="false"/);
  assert.match(html, /Rejoins sa ligne de combat/);
  assert.match(html, /aria-label="Progression de neutralisation" data-target-stun="42"/);
  assert(html.includes(`value="${prey.hp}" aria-label="Vitalité du contact"`));
  assert(!html.includes('data-capture-progress='));
  Object.assign(prey, { x: 250, y: 100, status: 'stunned', stun: 100, stunnedUntil: active.tick + 90, captureTicks: 22 });
  html = render(freeze(save));
  assert.match(html, /data-context-action="capture"/);
  assert.match(html, /Caisson en fermeture/);
  assert.match(html, /aria-label="Fermeture du caisson" data-capture-progress="22"/);
});

test('une attaque annoncée possède sa ligne verrouillée et reste visible en mouvements réduits', () => {
  const { save, active, scene, prey } = fixture('vharuun', 'side', 'standard', true);
  const brain = active.hybrid.tactics.prey[prey.id];
  brain.intent = 'windup';
  brain.attack = { kind: 'burst', startedTick: active.tick - 10, resolveTick: active.tick + 11, finishTick: active.tick + 59,
    target: { x: active.player.x, y: active.player.y, z: 0, sceneId: scene.id }, targetId: 'player' };
  const html = render(freeze(save), { reducedMotion: true });
  assert.match(html, /data-enemy-intent="windup"/);
  assert.match(html, /data-enemy-windup="burst"/);
  assert.match(html, /data-enemy-telegraph="burst"/);
  assert.match(html, /Rafale imminente/);
  assert.match(html, /data-reduced-motion="true"/);
});

test('la carte nomme les sept secteurs sans déplacer ou révéler les proies, et respecte le gabarit de monture', () => {
  const { save, active, world } = fixture('vharuun', 'isometric', 'standard', true);
  const before = structuredClone(save), destination = world.scenes.find(scene => scene.mode === 'side');
  const renderMap = () => source.render('app/game/ReserveHuntTacticalMapV2.tsx', { field: active, world, destinationSceneId: destination.id,
    onDestination() { assert.fail('Le rendu de la carte ne choisit pas de destination.'); } });
  let html = renderMap();
  assert.equal((html.match(/data-map-cap=/g) ?? []).length, 7);
  for (const scene of world.scenes) {
    assert(html.includes(`data-map-scene="${scene.id}"`));
    assert(html.includes(`<strong>${scene.name}</strong>`));
  }
  assert(html.includes(`data-map-destination="${destination.id}"`));
  assert.match(html, /data-reserve-route-status="route"/);
  assert(!html.includes('data-prey-') && !html.includes('data-reserve-target'));
  assert.deepEqual(save, before);
  active.player.mounted = true;
  html = renderMap();
  assert.match(html, /data-reserve-route-status="unreachable-mounted"/);
  assert.match(html, /Descends de ta monture/);
});

test('le retour automatique et le rappel à bord sont visibles lorsque toutes les rencontres sont résolues', () => {
  const { save, active, prey } = fixture('vharuun', 'isometric', 'standard', true);
  prey.status = 'captured';
  let html = render(save);
  assert.match(html, /data-return-cap="true"/);
  assert.match(html, /RETOUR AU VAISSEAU/);
  active.phase = 'extraction';
  html = render(freeze(save));
  assert.match(html, /À BORD · RAPPEL DU GROUPE/);
  assert.match(html, /opacity:0" data-reserve-hunter/);
  assert.match(html, /Les alliés restent sur le terrain jusqu’à leur arrivée au point de retour/);
});

test('les anciennes sorties ne reçoivent ni arbre interactif ni couche de dissimulation', () => {
  for (const tactics of [false, true]) {
    const { save } = fixture('vharuun', 'belt', 'standard', tactics), html = render(freeze(save));
    assert.match(html, /data-field-habitat="false"/);
    assert(!html.includes('data-reserve-tree=') && !html.includes('data-reserve-cover='));
    assert(!html.includes('data-reserve-habitat-readout'));
  }
});

test('les huit habitats rendent les couverts aux bons plans sans planter de forêt dans la glace ou le désert', () => {
  for (const habitat of RESERVE_HABITAT_SCENES_V1) {
    const world = RESERVE_HUNT_WORLDS_V2.find(world => world.scenes.some(scene => scene.id === habitat.sceneId));
    const { save, active } = fixture(world.id, 'belt', 'standard', true, true);
    const scene = world.scenes.find(scene => scene.id === habitat.sceneId);
    active.hybrid.sceneId = scene.id;
    Object.assign(active.hybrid.player, { sceneId: scene.id });
    Object.assign(active.player, scene.spawn);
    const before = structuredClone(save), html = render(freeze(save));
    assert.match(html, /data-field-habitat="true"/);
    for (const cover of habitat.covers) assert(html.includes(`data-reserve-cover="${cover.id}"`));
    for (const tree of habitat.trees) assert(html.includes(`data-reserve-tree="${tree.id}"`));
    for (const perch of habitat.perches) {
      assert(html.includes(`data-reserve-perch="${perch.id}"`));
      assert(html.includes(`data-perch-z="${perch.z}"`));
      const projected = reserveSceneProjectV2(scene, perch, perch.z);
      assert(html.includes(`left:${projected.x - perch.width / 2}px;top:${projected.y}px;width:${perch.width}px`), 'La surface de branche utilise exactement son altitude physique.');
    }
    if (['iskhel', 'khar-duun'].includes(world.id)) assert(!html.includes('data-reserve-tree='));
    assert.deepEqual(save, before, 'Rendre les couches de terrain ne modifie aucun acteur ni checkpoint.');
  }
});

test('le tronc proche propose la même interaction sur clavier et commandes tactiles', () => {
  const { save, active, scene } = fixture('vharuun', 'belt', 'standard', true, true);
  const tree = reserveHuntHabitatSceneV1(scene.id).trees[0];
  Object.assign(active.player, { x: tree.x, y: tree.y });
  const html = render(freeze(save));
  assert.match(html, /data-tree-near="true"/);
  assert.match(html, /data-context-action="climb"/);
  assert.match(html, /data-reserve-control="interact"[^>]*><span>Grimper<\/span>/);
  assert(html.includes(tree.label));
  assert.match(html, /aria-label="Arbres et couverts"/);
  assert.match(html, /La végétation ne bloque pas les projectiles/);
});

test('la pose de grimpe et les liaisons de branche suivent la vraie simulation', () => {
  const fixtureState = fixture('vharuun', 'belt', 'standard', true, true);
  const { save, scene, prey } = fixtureState, tree = reserveHuntHabitatSceneV1(scene.id).trees[0];
  let active = fixtureState.active;
  Object.assign(active.player, { x: tree.x, y: tree.y });
  active.hybrid.actors[prey.id].sceneId = 'vharuun-deep';
  active = stepReserveHuntField(active, { interact: true });
  save.reserveHuntV1.active = active;
  let html = render(save);
  assert.match(html, /data-canopy-mode="climb"/);
  assert.match(html, /data-pose="climb"/);
  assert.match(html, /data-context-action="traversal"/);
  for (let tick = 0; tick < 45; tick += 1) active = stepReserveHuntField(active, {});
  save.reserveHuntV1.active = active;
  html = render(save);
  assert.match(html, /data-canopy-mode="perch"/);
  assert.match(html, /data-reserve-control="jump"[^>]*><span>Bondir<\/span>/);
  assert.match(html, /data-reserve-control="interact"[^>]*><span>Descendre<\/span>/);
  assert.match(html, /data-canopy-link-target=/);
  assert.match(html, /PLAN ARRIÈRE/);
  assert.match(html, /data-target-reason="height"|data-field-contact="false"/);
});

test('le couvert du joueur expose son mouvement et son délai sans promettre une invisibilité absolue', () => {
  const { save, active, scene } = fixture('vharuun', 'belt', 'standard', true, true);
  const cover = reserveHuntHabitatSceneV1(scene.id).covers.find(cover => cover.kind === 'fern');
  Object.assign(active.player, { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 });
  let html = render(save);
  assert.match(html, /data-field-cover-reason="hidden"/);
  assert.match(html, /Couvert · immobile/);
  assert.match(html, /data-cover-occludes-player="true"/);
  assert.match(html, /le flair, le scanner et la proximité peuvent encore te trahir/);
  active.hybrid.habitat.actors.player.movingUntil = active.tick + 6;
  html = render(save);
  assert.match(html, /data-field-cover-reason="moving"/);
  assert.match(html, /mouvement perceptible/);
  active.hybrid.habitat.actors.player.exposedUntil = active.tick + 75;
  html = render(freeze(save));
  assert.match(html, /data-field-cover-reason="exposed"/);
  assert.match(html, /Position exposée · 3 s/);
});

test('une proie immobile dans la végétation reste absente du DOM puis devient seulement une signature au scanner', () => {
  const { save, active, scene, prey } = fixture('vharuun', 'belt', 'standard', true, true);
  const cover = reserveHuntHabitatSceneV1(scene.id).covers.find(cover => cover.kind === 'fern');
  Object.assign(prey, { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2, stun: 34 });
  Object.assign(active.player, { x: cover.x - 170, y: prey.y });
  const brain = active.hybrid.tactics.prey[prey.id];
  brain.intent = 'windup';
  brain.attack = { kind: 'burst', startedTick: active.tick - 10, resolveTick: active.tick + 11, finishTick: active.tick + 59,
    target: { x: active.player.x, y: active.player.y, z: 0, sceneId: scene.id }, targetId: 'player' };
  let html = render(save);
  assert(!html.includes(`data-prey-id="${prey.id}"`));
  assert(!html.includes(`data-reserve-target="${prey.id}"`));
  assert(!html.includes('data-enemy-telegraph="burst"'));
  active.hybrid.scanUntil = active.tick + 60;
  html = render(freeze(save));
  assert.match(html, /data-contact-visibility="outline"/);
  assert.match(html, /Signature partielle/);
  assert(!html.includes('aria-label="Vitalité du contact"'));
  assert(!html.includes('data-target-stun='));
  assert(!html.includes('data-enemy-windup="burst"'));
  assert(!html.includes('data-enemy-telegraph="burst"'));
});

test('des appuis brefs entre deux ticks produisent chacun un front et un relâchement sans bloquer une commande', () => {
  const buffer = createReserveHuntControlPulseV2(), released = new Set();
  // PointerDown + PointerUp, or Enter Down + Up, can both finish before30Hz.
  buffer.press('interact');
  buffer.press('interact');
  assert.deepEqual(Array.from({ length: 5 }, () => buffer.sample(released).has('interact')), [true, false, true, false, false]);
  buffer.press('jump');
  assert.equal(buffer.sample(released).has('jump'), true);
  assert.equal(buffer.sample(released).has('jump'), false);
  for (let press = 0; press < 50; press += 1) buffer.press('scan');
  assert.equal(Array.from({ length: 12 }, () => buffer.sample(released)).filter(frame => frame.has('scan')).length, 4, 'La file conserve au plus quatre fronts par action.');
});

test('la capture maintenue reste continue et les annulations ne rejouent aucun geste après la pause', () => {
  const buffer = createReserveHuntControlPulseV2(), held = new Set(['interact']);
  buffer.press('interact');
  for (let tick = 0; tick < 50; tick += 1) assert.equal(buffer.sample(held).has('interact'), true, 'Un appui maintenu ne devient pas une répétition de clics.');
  assert.equal(buffer.sample(new Set()).has('interact'), false);
  buffer.press('jump'); buffer.cancel('jump');
  assert.equal(buffer.sample(new Set()).has('jump'), false, 'PointerCancel retire un saut non consommé.');
  buffer.press('interact');
  assert.equal(buffer.sample(new Set()).has('interact'), true);
  buffer.press('interact'); buffer.press('lethal'); buffer.clear();
  assert.equal(buffer.sample(new Set()).size, 0, 'Pause, blur, changement de secteur et refus du writer vident les gestes en attente.');
  buffer.press('interact');
  assert.equal(buffer.sample(new Set()).has('interact'), true);
  buffer.clear(); buffer.press('interact');
  assert.equal(buffer.sample(new Set()).has('interact'), false, 'Après une pause sur un tick tenu, un nouveau geste commence par son relâchement physique.');
  assert.equal(buffer.sample(new Set()).has('interact'), true);
  assert.equal(buffer.sample(new Set()).has('interact'), false);
  const loaded = createReserveHuntControlPulseV2(['interact', 'jump', 'scan', 'dodge', 'cloak', 'mount']);
  for (const action of ['interact', 'jump', 'scan', 'dodge', 'cloak', 'mount']) loaded.press(action);
  assert.equal(loaded.sample(new Set()).size, 0, 'Un clic juste après chargement respecte les fronts true du checkpoint.');
  assert.equal(loaded.sample(new Set()).size, 6);
  assert.equal(loaded.sample(new Set()).size, 0);
});

test('un clic bref conservé lance la grimpe puis la descente dans le vrai moteur', () => {
  const fixtureState = fixture('vharuun', 'belt', 'standard', true, true);
  const { scene, prey } = fixtureState, tree = reserveHuntHabitatSceneV1(scene.id).trees[0];
  let active = fixtureState.active;
  Object.assign(active.player, { x: tree.x, y: tree.y });
  active.hybrid.actors[prey.id].sceneId = 'vharuun-deep';
  const buffer = createReserveHuntControlPulseV2();
  const tick = () => {
    const buttons = buffer.sample(new Set());
    active = stepReserveHuntField(active, { interact: buttons.has('interact'), capture: buttons.has('interact'), extract: buttons.has('interact') });
  };
  buffer.press('interact'); tick();
  assert.equal(active.hybrid.habitat.actors.player.traversal?.kind, 'climb');
  for (let frame = 0; frame < 45; frame += 1) tick();
  assert.equal(active.hybrid.habitat.actors.player.perchId, tree.entryPerchId);
  buffer.press('interact'); tick();
  assert.equal(active.hybrid.habitat.actors.player.traversal?.kind, 'descend');
  for (let frame = 0; frame < 35; frame += 1) tick();
  assert.equal(active.hybrid.habitat.actors.player.perchId, null);
  assert.equal(active.hybrid.player.z, 0);
  assert.equal(active.player.x, tree.x);
  assert.equal(active.player.y, tree.y);
});

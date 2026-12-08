import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave } = source.load('app/game/save.ts');
const { createReserveHuntV1 } = source.load('app/game/systems/reserveHuntV1.ts');
const { createReserveHuntFieldV1 } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { upgradeReserveHuntFieldV2 } = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const { RESERVE_HUNT_WORLDS_V2, reserveSceneProjectV2 } = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const FIELD = 'app/game/ReserveHuntFieldV2.tsx';
const OWNER = '2026-12-08T14:00:00.000Z';

/** Render-only fixtures never enter campaign storage. The production actor and
 * world factories run; CSS class names are the only SSR substitution. */
function fixture(worldId = 'vharuun', mode = 'isometric', equipment = 'standard') {
  const save = defaultSave(OWNER);
  save.profile.hunterName = 'Darknigthmare';
  save.loadout = { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['netgun', 'motion-sensor'] };
  const state = createReserveHuntV1(OWNER);
  const draft = { ...state.draft, worldId, equipment, headStartSeconds: 0, dropZoneId: 'near', preyIds: ['stasis:1:sere-voss'] };
  const base = createReserveHuntFieldV1({ runId: `reserve:${OWNER}:1`, shipId: 'game-preserve-ship', draft,
    loadout: save.loadout, paidCost: 52, launchRevision: 1,
    prey: [{ id: 'stasis:1:sere-voss', definitionId: 'sere-voss', source: 'stasis' }], supports: [] });
  const active = upgradeReserveHuntFieldV2(base), world = RESERVE_HUNT_WORLDS_V2.find(item => item.id === worldId);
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

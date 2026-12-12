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
const { enableReserveHuntCanopyV1 } = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const { enableReserveHuntRescueV1 } = source.load('app/game/systems/reserveHuntRescueV1.ts');
const { enableReserveHuntDeploymentV1, reserveHuntDeploymentReadoutV1 } = source.load('app/game/systems/reserveHuntDeploymentV1.ts');
const { reserveHuntSceneV2, reserveSceneProjectV2 } = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const { reservePreyV1 } = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const { reserveCaptureDefinitionV2 } = source.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const { solveHunterRig } = source.load('app/game/hunterRig.ts');
const SCENE = 'app/game/ReserveHuntDeploymentSceneV1.tsx', FIELD = 'app/game/ReserveHuntFieldV2.tsx';
const { reserveDeploymentLandingFrameV1, RESERVE_DEPLOYMENT_CARGO_ART_V1 } = source.load(SCENE);
const OWNER = '2026-12-09T19:00:00.000Z';
const neverDispatch = () => assert.fail('Le rendu ne doit ni lancer une chasse ni écrire une sauvegarde.');
const attr = (html, name) => html.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const actorTag = (html, id) => {
  const tag = (html.match(/<div\b[^>]*data-deployment-actor="[^"]*"[^>]*>/g) ?? []).find(value => value.includes(`data-deployment-actor="${id}"`));
  assert(tag, `Individu du manifeste rendu : ${id}`);
  return tag;
};
const actorBody = (html, id) => html.split(`data-deployment-actor="${id}"`)[1]?.split('data-deployment-actor=')[0] ?? '';

/** Render-only fixtures use the production factories and replay empty ticks.
 * They never enter campaign storage and do not claim browser interaction,
 * persistence, pixel fidelity or a campaign acquisition that was not played. */
function fixture({ enabled = true, equipment = 'standard', headStartSeconds = 15, profile = null } = {}) {
  const save = defaultSave(OWNER), state = createReserveHuntV1(OWNER);
  save.profile.hunterName = 'Darknigthmare';
  save.loadout = { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['netgun', 'motion-sensor'] };
  const prey = profile ? [{ id: `render:${profile.reserveDefinitionId}`, definitionId: profile.reserveDefinitionId, source: 'stasis' }] : [{ id: 'stasis:1:sere-voss', definitionId: 'sere-voss', source: 'stasis' },
    { id: `capture:endgame:${OWNER}:1`, definitionId: 'nivalis-cryostalker', source: 'stasis' }];
  const draft = { ...state.draft, equipment, headStartSeconds, preyIds: prey.map(actor => actor.id), allyIds: ['karhek'] };
  const base = createReserveHuntFieldV1({ runId: `reserve:${OWNER}:1`, shipId: 'game-preserve-ship', draft,
    loadout: save.loadout, paidCost: 124, launchRevision: 1, prey,
    supports: [{ id: 'karhek', name: 'Ka’rhek', kind: 'acolyte', maxHealth: 100 }] });
  const ready = enableReserveHuntRescueV1(enableReserveHuntCanopyV1(enableReserveHuntHabitatV1(enableReserveHuntTacticsV1(upgradeReserveHuntFieldV2(base)), 3)));
  const field = enabled ? enableReserveHuntDeploymentV1(ready) : ready;
  save.reserveHuntV1 = { ...state, draft, active: field };
  return { save, field };
}
function advance(item, tick) {
  while (item.field.tick < tick) item.field = stepReserveHuntField(item.field, {});
  item.save.reserveHuntV1.active = item.field;
  return item;
}
function render(item, extra = {}) {
  return source.render(SCENE, { field: item.field, save: item.save, readout: reserveHuntDeploymentReadoutV1(item.field),
    viewport: { width: 1200, height: 560 }, paused: false, reducedMotion: false,
    handoff: { x: 0, y: 0, scale: .9, sceneId: item.field.hybrid.sceneId }, onSkip: neverDispatch, ...extra });
}

test('les anciennes sorties gardent leur insertion et les nouvelles utilisent chaque vrai individu une seule fois', () => {
  const legacy = fixture({ enabled: false });
  assert.equal(render(legacy), '');
  const oldHtml = source.render(FIELD, { save: legacy.save, onCommand: neverDispatch, onExit: neverDispatch });
  assert.doesNotMatch(oldHtml, /data-reserve-deployment-v1|Passer le déploiement/);
  assert.match(oldHtml, /data-reserve-drop="pod"/);
  const item = fixture(), before = JSON.stringify(item.save), html = render(item);
  const expected = item.field.deploymentV1.events.map(event => event.id).sort();
  const actual = [...html.matchAll(/data-deployment-actor="([^"]+)"/g)].map(match => match[1]).sort();
  assert.deepEqual(actual, expected);
  assert.equal(new Set(actual).size, actual.length);
  for (const id of expected) assert.match(actorTag(html, id), /hidden=""/, 'Les corps non libérés ne figurent pas dans le ciel.');
  assert.match(html, /Darknigthmare · équipement personnel/);
  assert(html.includes(RESERVE_DEPLOYMENT_CARGO_ART_V1));
  assert.equal(JSON.stringify(item.save), before);
});

test('chute libre, voile ouverte et capsule freinée suivent les ticks du manifeste et leurs propres arts', () => {
  const item = fixture(), [human, creature] = item.field.deploymentV1.events.filter(event => event.kind === 'prey');
  advance(item, human.releaseTick + 8);
  const free = render(item), freeHeight = Number(attr(actorTag(free, human.id), 'data-deployment-height'));
  assert.equal(attr(actorTag(free, human.id), 'data-deployment-phase'), 'freefall');
  assert.doesNotMatch(actorTag(free, human.id), /hidden/);
  assert.match(actorBody(free, human.id), /data-deployment-canopy-open="false"/);
  advance(item, creature.openTick + 18);
  const braking = render(item);
  assert.equal(attr(actorTag(braking, human.id), 'data-deployment-phase'), 'braking');
  assert(Number(attr(actorTag(braking, human.id), 'data-deployment-height')) < freeHeight);
  assert.match(actorBody(braking, human.id), /data-deployment-canopy-open="true"/);
  assert.match(actorBody(braking, human.id), /data-deployment-opening="1"/);
  assert(actorBody(braking, human.id).includes(reservePreyV1('sere-voss').art.src));
  assert.match(actorBody(braking, creature.id), /data-deployment-transport="heavy"/);
  assert.match(actorBody(braking, creature.id), /data-deployment-braking-jets/);
  assert.match(actorBody(braking, creature.id), /data-deployment-native-art="\/game\/sprites\/cryostalker.webp"/);
  assert.doesNotMatch(actorBody(braking, creature.id), /cryostalker-alpha|frontier-raider/);
  assert.equal(Number(attr(actorTag(braking, creature.id), 'data-deployment-height')), item.field.hybrid.actors[creature.id].z);
});

test('la réception produit sa poussière au point réel et les prises continuent sur leurs positions vivantes', () => {
  const item = fixture(), human = item.field.deploymentV1.events.find(event => event.kind === 'prey');
  advance(item, human.landTick + 2);
  const landed = render(item);
  assert.equal(attr(actorTag(landed, human.id), 'data-deployment-height'), '0');
  assert.match(actorBody(landed, human.id), /data-deployment-impact/);
  advance(item, item.field.deploymentV1.preyReadyTick + 45);
  const html = render(item);
  assert.equal(attr(html, 'data-deployment-stage'), 'head-start');
  for (const actor of item.field.prey) {
    const motion = item.field.hybrid.actors[actor.id];
    const focusScene = reserveHuntSceneV2(item.field.worldId, attr(html, 'data-deployment-scene'));
    const projected = reserveSceneProjectV2(focusScene, actor), tag = actorTag(html, actor.id);
    assert.equal(attr(tag, 'data-deployment-actor-scene'), motion.sceneId);
    assert.equal(Number(attr(tag, 'data-deployment-actor-x')), projected.x);
    assert.equal(Number(attr(tag, 'data-deployment-actor-y')), projected.y);
    assert.equal(/hidden=""/.test(tag), motion.sceneId !== focusScene.id || actor.status === 'escaped');
  }
});

test('le chasseur reprend appui avec son vrai corps et rejoint la caméra du terrain sans réinitialiser la chasse', () => {
  const item = fixture({ headStartSeconds: 0 }), hunter = item.field.deploymentV1.events.find(event => event.kind === 'player');
  advance(item, hunter.releaseTick + 1);
  assert.equal(attr(render(item), 'data-deployment-stage'), 'hunter', 'Même sans avance, la chute libre du chasseur est montrée.');
  advance(item, hunter.landTick + 3);
  const landed = render(item), body = actorBody(landed, 'player');
  assert.equal(attr(landed, 'data-deployment-stage'), 'ready');
  assert.equal(attr(actorTag(landed, 'player'), 'data-deployment-height'), '0');
  assert.match(body, /Darknigthmare · équipement personnel/);
  assert.match(body, /data-deployment-impact/);
  advance(item, item.field.deploymentV1.readyTick - 1);
  const almost = render(item);
  assert(Number(attr(almost, 'data-deployment-handoff')) > .99);
  assert(Math.abs(Number(attr(almost, 'data-deployment-scale')) - .9) < .001);
  advance(item, item.field.deploymentV1.readyTick);
  assert.equal(render(item), '');
  const html = source.render(FIELD, { save: item.save, onCommand: neverDispatch, onExit: neverDispatch });
  assert.match(html, /data-field-phase="hunt"/);
  assert.match(html, /data-reserve-hunter/);
  assert.doesNotMatch(html, /data-reserve-deployment-v1|Passer le déploiement/);
});

test('la pose de réception conserve le pied au sol, les mêmes os et une fin sans déformation', () => {
  for (const facing of [-1, 1]) {
    const idle = solveHunterRig({ pose: 'idle', facing, phase: 0 });
    const contact = frame => Math.max(frame.bones.footFront.f, frame.bones.footBack.f);
    for (const age of [0, 4, 12, 20, 28, 36]) {
      const frame = reserveDeploymentLandingFrameV1(age, facing, true);
      assert.deepEqual(Object.keys(frame.bones), Object.keys(idle.bones));
      assert(Math.abs(contact(frame) - contact(idle)) < 1e-8, 'Le contact reste au niveau du pied du rig natif.');
    }
    assert.deepEqual(reserveDeploymentLandingFrameV1(36, facing, true), idle);
  }
});

test('pause, réduction des mouvements et petit écran conservent le même manifeste et une image déterministe', () => {
  const item = fixture(), hunter = item.field.deploymentV1.events.find(event => event.kind === 'player');
  advance(item, hunter.openTick + 12);
  const before = JSON.stringify(item.save), props = { paused: true, reducedMotion: true, viewport: { width: 390, height: 330 } };
  const first = render(item, props), again = render(item, props);
  assert.equal(first, again, 'Aucune horloge de rendu indépendante ne modifie la même image.');
  assert.equal(JSON.stringify(item.save), before);
  assert.match(first, /data-deployment-paused="true"/);
  assert.match(first, /data-deployment-reduced-motion="true"/);
  assert.equal(attr(actorTag(first, 'player'), 'data-deployment-visual-height'), '48');
  assert.equal(Number(attr(actorTag(first, 'player'), 'data-deployment-height')), item.field.hybrid.player.z);
  assert.match(first, /<button[^>]*disabled=""[^>]*data-reserve-deployment-skip/);
  assert.equal(attr(first, 'data-deployment-camera-x'), '0');
  assert.equal(attr(first, 'data-deployment-camera-y'), '0');
  assert.equal(attr(first, 'data-deployment-scale'), '0.9');
  assert.doesNotMatch(first, /class="wind"/);
});

test('les restrictions de paquetage restent visibles sur le vrai joueur pendant la dépose', () => {
  for (const equipment of ['blades', 'unarmed']) {
    const item = fixture({ equipment }), hunter = item.field.deploymentV1.events.find(event => event.kind === 'player');
    advance(item, hunter.landTick + 20);
    const html = render(item), body = actorBody(html, 'player');
    assert(html.includes(`data-deployment-cargo-equipment="${equipment}"`));
    assert(body.includes(equipment === 'blades' ? 'Darknigthmare · lames seules' : 'Darknigthmare · sans armes, armure ni appareils'));
    assert.doesNotMatch(body, /data-hunter-mask-eyes/);
    assert.equal(item.field.deploymentV1.loadout.equipment, equipment);
  }
});

test('un Bad Blood Homeworld conserve sa vraie fenêtre native V74, sans montrer la planche entière', () => {
  const profile = reserveCaptureDefinitionV2('homeworld-life-v229', 'ruines-badbloods');
  assert(profile && profile.nativeVisual === 'shared-native-frame');
  const item = fixture({ profile }), event = item.field.deploymentV1.events.find(event => event.kind === 'prey');
  advance(item, event.releaseTick + 4);
  const html = render(item), body = actorBody(html, event.id);
  assert.match(body, /data-reserve-native-frame="173:10:200:502"/);
  assert(body.includes(`data-deployment-native-art="${profile.art.src}"`));
  const window = body.match(/<span\b[^>]*data-reserve-native-frame="173:10:200:502"[^>]*>/)?.[0];
  assert(window, 'Le corps est une fenêtre de source native, pas une image de la planche entière.');
  const width = Number(window.match(/(?:^|;)width:([\d.]+)px/)?.[1] ?? window.match(/style="width:([\d.]+)px/)?.[1]);
  const height = Number(window.match(/(?:^|;)height:([\d.]+)px/)?.[1]);
  assert(Math.abs(width / height - 200 / 502) < 1e-8, 'Les proportions du corps natif restent exactes.');
  // Le cadre Yautja V3 (278 × 210) limite la hauteur de cette cellule verticale.
  assert.equal(height, 210, 'La découpe reste à l’échelle de l’acteur sur le terrain.');
  assert(Math.abs(width - 200 * (210 / 502)) < 1e-8, 'La cellule native V74 garde sa largeur à cette échelle.');
  const cropped = body.match(/<span\b[^>]*data-reserve-art-window-v5="173:10:200:502"[^>]*>/)?.[0];
  assert(cropped, 'La fenêtre native est distincte du cadre corporel stable.');
  assert.match(cropped, /background-position:-[\d.]+px -[\d.]+px/);
  assert.doesNotMatch(body, /<img[^>]*src="\/game\/homeworld\/v74\/youth\/unblooded-e\.png"/);
});

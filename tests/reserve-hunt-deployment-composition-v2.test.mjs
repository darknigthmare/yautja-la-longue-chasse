import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { reserveDeploymentBodyBoundsV2: bounds, reserveDeploymentScreenRectV2: screen,
  reserveDeploymentFocusCutoutV2: cutout, reserveDeploymentCalloutsV2: layout,
  reserveDeploymentOverlapAreaV2: overlap } = source.load('app/game/systems/reserveHuntDeploymentCompositionV2.ts');
const focus = Object.freeze({ id: 'player', x: 427, feetY: 498, width: 132, height: 198, sway: 0, depth: 100, order: 0 });
const companion = Object.freeze({ id: 'karhek', x: 427, feetY: 618, width: 122, height: 183, sway: 0,
  depth: 120, order: 1, transport: 'parachute', bottom: 63, opening: 1, drift: 0 });

test('la voile étrangère cède exactement dans le cadre du chasseur sans changer leurs positions', () => {
  const before = JSON.stringify({ focus, companion }), result = cutout(companion, focus);
  assert.equal(result.focusId, 'player');
  assert(result.overlap > 0);
  // The acolyte SVG starts at (317,335); the protected player frame is the
  // original 132×198 body with a 4px feather margin, not a displaced duplicate.
  assert.deepEqual(result.points, [{ x: 40, y: -39 }, { x: 180, y: -39 }, { x: 180, y: 167 }, { x: 40, y: 167 }]);
  assert.equal(JSON.stringify({ focus, companion }), before);
  assert.equal(cutout({ ...companion, id: focus.id }, focus), null);
  assert.equal(cutout({ ...companion, x: 950 }, focus), null);
  assert.equal(cutout({ ...companion, depth: 99 }, focus), null);
  assert.equal(cutout({ ...companion, depth: 100, order: -1 }, focus), null);
});

test('les suspentes seules ne déclenchent pas une découpe et une voile repliée est traitée à sa taille réelle', () => {
  assert.equal(cutout({ ...companion, feetY: 440 }, focus), null, 'Seules les suspentes traversent le torse.');
  assert.equal(cutout({ ...companion, opening: 0, feetY: 740 }, focus), null, 'Un paquet replié loin du corps ne masque pas celui-ci.');
  assert.equal(cutout(companion, undefined), null);
});

test('la zone protégée suit les rotations réelles du corps et de la voile, y compris au posé', () => {
  const target = { ...focus, sway: -3.2 }, transport = { ...companion, sway: 4, drift: 12 };
  const result = cutout(transport, target);
  assert(result);
  // Independent affine matrices reproduce the two CSS transform origins.
  const matrix = (degrees, x, y) => {
    const r = degrees * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y];
  };
  const apply = ([a, b, c, d, e, f], { x, y }) => ({ x: a * x + c * y + e, y: b * x + d * y + f });
  const drift = matrix(transport.drift, transport.x, transport.feetY - transport.bottom - 22);
  const sway = matrix(transport.sway, transport.x, transport.feetY - transport.height * .1);
  const world = result.points.map(point => apply(sway, apply(drift, {
    x: point.x + transport.x - 110, y: point.y + transport.feetY - transport.bottom - 220,
  })));
  const targetRotation = matrix(target.sway, target.x, target.feetY - target.height * .1);
  const expected = [{ x: 357, y: 296 }, { x: 497, y: 296 }, { x: 497, y: 502 }, { x: 357, y: 502 }].map(point => apply(targetRotation, point));
  world.forEach((point, index) => {
    assert(Math.abs(point.x - expected[index].x) < 1e-8);
    assert(Math.abs(point.y - expected[index].y) < 1e-8);
  });
});

function assertLayout(result, actors, blocked, viewport) {
  const ids = result.callouts.map(label => label.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [index, label] of result.callouts.entries()) {
    assert(label.x >= 12 && label.y >= 12);
    assert(label.x + label.width <= viewport.width - 12 && label.y + label.height <= viewport.height - 12);
    for (const obstacle of blocked) assert.equal(overlap(label, obstacle), 0, 'Un nom ne recouvre pas le HUD.');
    for (const actor of actors) assert.equal(overlap(label, actor.body), 0, 'Un nom ne recouvre pas une silhouette.');
    for (const other of result.callouts.slice(index + 1)) assert.equal(overlap(label, other), 0, 'Les noms ne se chevauchent pas.');
    const actor = actors.find(actor => actor.id === label.id);
    assert.deepEqual(label.anchor, actor.anchor, 'Le trait revient au véritable sujet.');
    assert(label.end.x >= label.x && label.end.x <= label.x + label.width);
    assert(label.end.y >= label.y && label.end.y <= label.y + label.height);
  }
}

for (const viewport of [{ width: 1440, height: 738 }, { width: 390, height: 600 }, { width: 390, height: 330 }]) {
  test(`groupe chargé : noms bornés et sans recouvrement à ${viewport.width}×${viewport.height}`, () => {
    const factor = viewport.width > 720 ? .9 : .48;
    const camera = { x: 427 - viewport.width / factor / 2, y: 370 - viewport.height / factor * .45, scale: factor, shake: 0 };
    const actors = [focus, companion, { ...companion, id: 'saketh', x: 485, feetY: 545 },
      { ...companion, id: 'hound', x: 342, feetY: 600, width: 135, height: 160 },
      { ...companion, id: 'cargo', x: 305, feetY: 650, width: 118, height: 132 },
      { ...companion, id: 'prey-a', x: 675, feetY: 640, width: 145, height: 110 },
      { ...companion, id: 'prey-b', x: 765, feetY: 665, width: 168, height: 126 },
      { ...companion, id: 'prey-c', x: 710, feetY: 500, width: 168, height: 160 }].map((actor, index) => {
      const body = screen(bounds(actor), camera);
      return { id: actor.id, body, anchor: { x: body.x + body.width / 2, y: body.y + body.height * .42 }, priority: index, focal: index === 0 };
    });
    const blocked = [{ x: 12, y: 12, width: viewport.width - 24, height: 76 },
      { x: 12, y: viewport.height - 85, width: viewport.width - 24, height: 73 },
      { x: viewport.width > 720 ? viewport.width - 320 : 13, y: 102,
        width: viewport.width > 720 ? 298 : viewport.width - 26, height: 32 }];
    const before = JSON.stringify({ actors, blocked, viewport });
    const result = layout({ viewport, actors, blocked });
    assertLayout(result, actors, blocked, viewport);
    if (viewport.height >= 600) assert(result.callouts.some(label => label.id === 'player'), 'Le joueur garde son appel focal.');
    assert.deepEqual(layout({ viewport, actors: [...actors].reverse(), blocked }), result, 'Ordre DOM et fréquence du rendu sans influence.');
    assert.equal(JSON.stringify({ actors, blocked, viewport }), before);
    assertLayout(layout({ viewport, actors, blocked: [...blocked, { ...blocked[2], height: 190 }] }), actors,
      [...blocked, { ...blocked[2], height: 190 }], viewport);
  });
}

test('à 390 px, les deux noms tiennent dans la bande étroite entre le paquetage et les commandes', () => {
  const actors = [
    { id: 'player', body: { x: 131, y: 144, width: 74, height: 110 }, priority: 0, focal: true },
    { id: 'karhek', body: { x: 220, y: 157, width: 83, height: 118 }, priority: 1, focal: false },
  ].map(actor => ({ ...actor, anchor: { x: actor.body.x + actor.body.width / 2, y: actor.body.y + actor.body.height * .42 } }));
  // Après les marges, il reste 111 px à gauche. Dans le cadre le plus bas,
  // les 58 px entiers libres imposent deux lignes et leur intervalle de 6 px.
  for (const height of [366, 312]) {
    const viewport = { width: 390, height };
    const blocked = [{ x: 13, y: 12, width: 364, height: 72 },
      { x: 13, y: 102, width: 364, height: 50.25 },
      { x: 13, y: height - 86.5, width: 364, height: 74.5 }];
    const result = layout({ viewport, actors, blocked });
    assert.deepEqual(result.callouts.map(label => label.id), ['player', 'karhek'], `Scène de 390 × ${height} px`);
    assert.deepEqual(result.omittedIds, []);
    assertLayout(result, actors, blocked, viewport);
    assert.deepEqual(layout({ viewport, actors: [...actors].reverse(), blocked }), result);
  }
});

test('une zone entièrement prise par le HUD conserve les silhouettes et signale les noms non placés', () => {
  const actor = { id: 'player', body: { x: 100, y: 100, width: 66, height: 99 }, anchor: { x: 133, y: 145 }, priority: 0, focal: true };
  const result = layout({ viewport: { width: 390, height: 330 }, actors: [actor], blocked: [{ x: 0, y: 0, width: 390, height: 330 }] });
  assert.deepEqual(result, { callouts: [], omittedIds: ['player'] });
});

test('la projection écran n’ajoute aucune oscillation et suit exactement la caméra existante', () => {
  const rect = bounds(focus), camera = { x: 100, y: 40, scale: .9, shake: 1.5 };
  assert.deepEqual(screen(rect, camera), { x: 236.4, y: 234, width: 118.8, height: 178.20000000000002 });
  assert.deepEqual(screen(rect, camera), screen(rect, camera), 'Pause et mouvement réduit ne possèdent aucun compteur secondaire.');
});

test('le vrai renderer raccorde masques et appels au manifeste sans toucher au prochain tick', () => {
  const { defaultSave } = source.load('app/game/save.ts');
  const { createReserveHuntV1 } = source.load('app/game/systems/reserveHuntV1.ts');
  const { createReserveHuntFieldV1, stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
  const { reserveHuntDeploymentReadoutV1 } = source.load('app/game/systems/reserveHuntDeploymentV1.ts');
  const { reserveHuntSceneV2, reserveSceneProjectV2 } = source.load('app/game/systems/reserveHuntWorldsV2.ts');
  const owner = '2026-12-10T12:00:00.000Z', save = defaultSave(owner), state = createReserveHuntV1(owner);
  save.profile.hunterName = 'Darknigthmare';
  const prey = [{ id: 'stasis:1:sere-voss', definitionId: 'sere-voss', source: 'stasis' },
    { id: 'stasis:2:cryostalker', definitionId: 'nivalis-cryostalker', source: 'stasis' }];
  // Retain the historical close formation that deliberately exercises canopy occlusion.
  const draft = { ...state.draft, worldId: 'vharuun', equipment: 'standard', headStartSeconds: 0,
    preyIds: prey.map(actor => actor.id), allyIds: ['karhek', 'saketh'] };
  let field = createReserveHuntFieldV1({ runId: `reserve:${owner}:1`, shipId: 'game-preserve-ship', draft,
    loadout: save.loadout, paidCost: 124, launchRevision: 1, prey,
    supports: [{ id: 'karhek', name: 'Ka’rhek', kind: 'acolyte', maxHealth: 100 },
      { id: 'saketh', name: 'Sa’keth', kind: 'acolyte', maxHealth: 100 }] });
  for (const [file, name, extra] of [
    ['reserveHuntSimulationV2', 'upgradeReserveHuntFieldV2'],
    ['reserveHuntTacticsV1', 'enableReserveHuntTacticsV1'],
    ['reserveHuntHabitatV1', 'enableReserveHuntHabitatV1', 3],
    ['reserveHuntCanopyV1', 'enableReserveHuntCanopyV1'],
    ['reserveHuntRescueV1', 'enableReserveHuntRescueV1'],
    ['reserveHuntDeploymentV1', 'enableReserveHuntDeploymentV1'],
  ]) field = source.load(`app/game/systems/${file}.ts`)[name](field, extra);
  const hunter = field.deploymentV1.events.find(event => event.kind === 'player');
  while (field.tick < hunter.openTick + 20) field = stepReserveHuntField(field, {});
  save.reserveHuntV1 = { ...state, draft, active: field };
  const before = JSON.stringify(save), nextTick = JSON.stringify(stepReserveHuntField(field, {}));
  const readout = reserveHuntDeploymentReadoutV1(field);
  const scene = reserveHuntSceneV2(field.worldId, readout.focusSceneId), point = reserveSceneProjectV2(scene, hunter);
  const render = (reducedMotion, viewport) => source.render('app/game/ReserveHuntDeploymentSceneV1.tsx', {
    field, save, readout, viewport, paused: true, reducedMotion,
    handoff: { x: point.x - viewport.width / .9 / 2, y: point.y - viewport.height / .9 * .65, scale: .9, sceneId: scene.id },
    onSkip() { assert.fail('Le renderer ne doit pas écrire le manifeste.'); },
  });
  const desktop = render(false, { width: 1440, height: 738 });
  assert.match(desktop, /data-deployment-focus-actor="player"/);
  assert.match(desktop, /data-deployment-focus-cutout="player"/);
  assert.match(desktop, /data-deployment-callout="player"/);
  const ownBody = desktop.split('data-deployment-actor="player"')[1].split('data-deployment-callouts')[0];
  assert.doesNotMatch(ownBody, /data-deployment-obscures-focus="player"/, 'La propre voile du chasseur reste entière.');
  const expected = field.deploymentV1.events.map(event => event.id).sort();
  assert.deepEqual([...desktop.matchAll(/data-deployment-actor="([^"]+)"/g)].map(match => match[1]).sort(), expected);
  for (const viewport of [{ width: 1440, height: 738 }, { width: 390, height: 600 }]) {
    const reduced = render(true, viewport);
    assert.equal(render(true, viewport), reduced, 'Aucune dérive entre deux images à tick identique.');
    assert.match(reduced, /aria-label="Acteurs visibles du déploiement"/);
    assert.match(reduced, /data-deployment-paused="true"/);
    assert.match(reduced, /data-deployment-reduced-motion="true"/);
    assert.match(reduced, /data-deployment-callout="player"/);
  }
  assert.equal(JSON.stringify(save), before);
  assert.equal(JSON.stringify(stepReserveHuntField(field, {})), nextTick, 'La suite du rejeu reste strictement identique.');
});

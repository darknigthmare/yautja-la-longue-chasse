import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave } = source.load('app/game/save.ts');
const { createReserveHuntV1 } = source.load('app/game/systems/reserveHuntV1.ts');
const { createReserveHuntFieldV1, stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { reserveHuntDeploymentReadoutV1 } = source.load('app/game/systems/reserveHuntDeploymentV1.ts');
const { reserveHuntSceneV2, reserveSceneProjectV2 } = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const { reserveCaptureDefinitionV2 } = source.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const models = JSON.parse(fs.readFileSync('app/game/data/reserveIslesNativeArtV9.json', 'utf8')).models;
const owner = '2026-12-11T12:00:00.000Z', save = defaultSave(owner), state = createReserveHuntV1(owner);
save.settings.screenShake = false;
const prey = models.map((model, index) => ({ id: `visual-envelope:${index}:${model.id}`,
  definitionId: reserveCaptureDefinitionV2('isles-fauna-v1', model.id).reserveDefinitionId, source: 'stasis' }));
// Preserve the historical pixel-overlap scene independently of the current menu default.
const draft = { ...state.draft, worldId: 'vharuun', headStartSeconds: 0, preyIds: prey.map(actor => actor.id), allyIds: ['karhek', 'saketh'], dropZoneId: 'near' };
let field = createReserveHuntFieldV1({ runId: `reserve:${owner}:1`, shipId: 'game-preserve-ship', draft,
  loadout: save.loadout, paidCost: 124, launchRevision: 1, prey,
  supports: [{ id: 'karhek', name: 'Ka’rhek', kind: 'acolyte', maxHealth: 100 },
    { id: 'saketh', name: 'Sa’keth', kind: 'acolyte', maxHealth: 100 }] });
for (const [file, name, extra] of [
  ['reserveHuntSimulationV2', 'upgradeReserveHuntFieldV2'], ['reserveHuntTacticsV1', 'enableReserveHuntTacticsV1'],
  ['reserveHuntHabitatV1', 'enableReserveHuntHabitatV1', 3], ['reserveHuntCanopyV1', 'enableReserveHuntCanopyV1'],
  ['reserveHuntRescueV1', 'enableReserveHuntRescueV1'], ['reserveHuntDeploymentV1', 'enableReserveHuntDeploymentV1'],
]) field = source.load(`app/game/systems/${file}.ts`)[name](field, extra);

// Render fixtures advance the production simulation. They do not claim a
// campaign acquisition or browser interaction, and never write campaign data.
const samples = new Map(), ticks = [...new Set([295, ...field.deploymentV1.events.flatMap(event =>
  [event.openTick + 10, event.landTick + 1])])].sort((a, b) => a - b);
for (const tick of ticks) {
  while (field.tick < tick) {
    const next = stepReserveHuntField(field, {});
    assert(next.tick > field.tick, `Deployment stopped before sample ${tick}: ${field.phase} at ${field.tick}`);
    field = next;
  }
  samples.set(tick, field);
}
const attr = (html, name) => html.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const rotate = (point, pivot, degrees) => {
  const radians = degrees * Math.PI / 180, c = Math.cos(radians), s = Math.sin(radians);
  const x = point.x - pivot.x, y = point.y - pivot.y;
  return { x: pivot.x + x * c - y * s, y: pivot.y + x * s + y * c };
};
function render(field, viewport) {
  const readout = reserveHuntDeploymentReadoutV1(field), scene = reserveHuntSceneV2(field.worldId, readout.focusSceneId);
  const html = source.render('app/game/ReserveHuntDeploymentSceneV1.tsx', {
    field, save: { ...save, reserveHuntV1: { ...state, draft, active: field } }, readout, viewport,
    paused: true, reducedMotion: false, handoff: { x: 0, y: 0, scale: .9, sceneId: field.hybrid.sceneId },
  });
  return { html, readout, scene, camera: { x: +attr(html, 'data-deployment-camera-x'),
    y: +attr(html, 'data-deployment-camera-y'), scale: +attr(html, 'data-deployment-scale') } };
}
function nativeProjection(field, event, scene) {
  const index = field.prey.findIndex(actor => actor.id === event.id);
  if (index < 0) return null;
  const actor = field.prey[index], frame = models[index].views[scene.mode === 'isometric' ? 'quarter' : 'side'];
  const point = reserveSceneProjectV2(scene, field.tick >= event.landTick ? actor : event);
  const scale = 60 / frame.pixelsPerMetre, feetY = point.y - event.height, height = frame.referenceBodyHeight * scale;
  const sway = event.height > 0 ? Math.sin((field.tick - event.releaseTick) / 15) * (event.phase === 'braking' ? 2.2 : 4) : 0;
  const pivot = { x: point.x, y: feetY - height * .1 };
  const project = (x, y) => rotate({ x: point.x + (x - frame.pivot[0]) * scale * actor.facing * frame.nativeFacing,
    y: feetY + (y - frame.pivot[1]) * scale }, pivot, sway);
  return { frame, point, feetY, height, sway, pivot, project,
    corners: [0, frame.sourceWidth].flatMap(x => [0, frame.sourceHeight].map(y => project(x, y))) };
}

test('les noms du groupe mobile ne recouvrent aucun pixel des vues natives sous leur origine au sol', async () => {
  const field = samples.get(295), before = JSON.stringify(field), next = JSON.stringify(stepReserveHuntField(field, {}));
  const { html, readout, scene, camera } = render(field, { width: 390, height: 600 });
  const labels = [...html.matchAll(/<div\b[^>]*data-deployment-callout="([^"]+)"[^>]*style="([^"]+)"/g)].map(([, id, style]) => {
    const values = Object.fromEntries(style.split(';').map(part => part.split(':')).map(([key, value]) => [key, parseFloat(value)]));
    return { id, x: values.left, y: values.top, width: values.width, height: values.height };
  });
  assert(labels.length > 0, 'Les noms restent présents lorsque des emplacements sont disponibles.');
  let visiblePixels = 0, oldOverlap = 0;
  for (const event of readout.events.filter(event => event.kind === 'prey' && event.phase !== 'waiting')) {
    if (field.hybrid.actors[event.id].sceneId !== scene.id) continue;
    const native = nativeProjection(field, event, scene);
    const { data, info } = await sharp(`public${native.frame.src}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      if (!data[(y * info.width + x) * 4 + 3]) continue;
      visiblePixels++;
      const world = native.project(x + .5, y + .5);
      const screen = { x: (world.x - camera.x) * camera.scale, y: (world.y - camera.y) * camera.scale };
      // The former mobile slot covered 302 real crocodile pixels, including
      // 224 opaque pixels. This confirms a visible regression, not empty crop.
      if (event.id.endsWith(':crocodile') && screen.x >= 240 && screen.x < 378 && screen.y >= 454 && screen.y < 480) oldOverlap++;
      for (const label of labels) assert(!(screen.x >= label.x && screen.x < label.x + label.width
        && screen.y >= label.y && screen.y < label.y + label.height), `${label.id} recouvre les pixels de ${event.id}.`);
    }
  }
  assert(visiblePixels > 10000);
  assert(oldOverlap > 0, 'Le scénario exerce bien les pixels auparavant recouverts.');
  assert.equal(JSON.stringify(field), before);
  assert.equal(JSON.stringify(stepReserveHuntField(field, {})), next, 'La composition ne déplace aucun acteur et ne modifie aucun prochain tick.');
});

test('les découpes des transports étrangers protègent aussi les pixels sous le pivot sans déplacer les corps', () => {
  let inspected = 0, belowOrigin = 0;
  for (const field of samples.values()) {
    const { html, readout, scene } = render(field, { width: 1440, height: 738 });
    const focused = readout.events.find(event => event.id === attr(html, 'data-deployment-focus-actor'));
    const focus = focused && nativeProjection(field, focused, scene);
    if (!focus) continue;
    const actors = [...html.matchAll(/<div\b[^>]*data-deployment-actor="([^"]+)"[^>]*>/g)];
    for (const [index, actor] of actors.entries()) {
      const chunk = html.slice(actor.index, actors[index + 1]?.index ?? html.length);
      const polygon = chunk.match(/<polygon\b[^>]*data-deployment-focus-cutout="[^"]+"[^>]*points="([^"]+)"/);
      if (!polygon) continue;
      const event = readout.events.find(event => event.id === actor[1]), transport = nativeProjection(field, event, scene);
      assert(transport, 'Pendant la dépose des proies, la découpe appartient à leur vrai transport.');
      const bottom = event.transport !== 'parachute' ? -5 : 63;
      const origin = { x: transport.point.x - 110, y: transport.feetY - bottom - 220 };
      const driftPivot = { x: transport.point.x, y: transport.feetY - bottom - 22 };
      const drift = field.tick >= event.landTick ? (field.tick - event.landTick) * 2 : 0;
      const mask = polygon[1].split(' ').map(value => value.split(',').map(Number)).map(([x, y]) =>
        rotate(rotate({ x: origin.x + x, y: origin.y + y }, driftPivot, drift), transport.pivot, transport.sway));
      const left = Math.min(...mask.map(point => point.x)), right = Math.max(...mask.map(point => point.x));
      const top = Math.min(...mask.map(point => point.y)), bottomY = Math.max(...mask.map(point => point.y));
      for (const point of focus.corners) assert(point.x >= left - 1e-6 && point.x <= right + 1e-6
        && point.y >= top - 1e-6 && point.y <= bottomY + 1e-6, 'Le masque suit le cadre natif après flip et rotation réels.');
      assert.notEqual(actor[1], focused.id, 'La voile propre ne subit aucune découpe.');
      inspected++;
      if (focus.corners.some(point => point.y > focus.feetY + 1)) belowOrigin++;
    }
  }
  assert(inspected > 0, 'Le scénario exerce des transports qui passent devant un animal natif.');
  assert(belowOrigin > 0, 'Le scénario protège réellement la partie située sous l’origine au sol.');
});

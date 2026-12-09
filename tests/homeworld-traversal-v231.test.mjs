import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const L = loader.load('app/game/systems/openWorldLifeV227.ts');
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const middle = (a, b) => lerp(a, b, .5);

test('V231 : chaque région conserve son identité dans un monde de surface multipliée par 64', () => {
  const old = W.openWorldConfigV231(225), expanded = W.openWorldConfigV231(231);
  assert.equal(expanded.width, 96000);
  assert.equal(expanded.height, 72000);
  assert.equal(expanded.width * expanded.height / (old.width * old.height), 64);
  assert.equal(T.regionDistrictsV231().length, 60);
  for (const region of W.openRegionsForV231(231)) {
    assert.equal(W.regionAtV225(region.gate, 231).id, region.id);
    const districts = T.regionDistrictsV231(region.id);
    assert.equal(districts.length, 6);
    for (const district of districts) assert.equal(T.terrainRegionV231(district.center), region.id, district.id);
    assert.ok(T.terrainFeaturesV231().filter(f => f.region === region.id && f.id.includes('-macro-')).length >= 2);
  }
  for (const feature of T.terrainFeaturesV231()) {
    const b = feature.bounds;
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= expanded.width && b.y + b.height <= expanded.height, feature.id);
  }
});

test('V231 : routes, frontières, lieux et 60 approches restent praticables dans les deux sens', () => {
  for (const route of T.terrainRoutesV231()) for (let k = 1; k < route.points.length; k++) {
    const a = route.points[k - 1], b = route.points[k];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 48));
    let previous = a;
    for (let i = 0; i <= steps; i++) {
      const p = lerp(a, b, i / steps);
      assert.equal(W.openCollisionV225(p, 20, 231, previous), false, route.id + ' aller');
      assert.equal(W.openCollisionV225(previous, 20, 231, p), false, route.id + ' retour');
      previous = p;
    }
  }
  for (const poi of L.LIFE_POIS_V227) {
    const point = W.lifePoiPositionV227(poi.id, 231);
    assert.equal(W.regionAtV225(point, 231).id, poi.region, poi.id);
    assert.equal(W.openCollisionV225(point, 20, 231), false, poi.id);
  }
  for (const convoy of W.openConvoysForV231(231)) for (const point of [convoy.from, convoy.to])
    assert.equal(W.openCollisionV225(point, 20, 231), false, convoy.id);
});

test('V231 : les 60 rampes permettent une montée puis une descente continues', () => {
  const ramps = T.terrainFeaturesV231().filter(f => f.kind === 'ramp');
  assert.equal(ramps.length, 60);
  for (const ramp of ramps) {
    const a = middle(ramp.points[0], ramp.points[1]), b = middle(ramp.points[2], ramp.points[3]);
    let previous = a, maximum = 0;
    for (let i = 1; i <= 100; i++) {
      const p = lerp(a, b, i / 100), height = T.sampleTerrainV231(p).elevation;
      assert.equal(W.openCollisionV225(p, 10, 231, previous), false, ramp.id + ' montée ' + i);
      assert.equal(W.openCollisionV225(previous, 10, 231, p), false, ramp.id + ' descente ' + i);
      assert.ok(Math.abs(height - T.sampleTerrainV231(previous).elevation) < 18, ramp.id + ' continuité');
      maximum = Math.max(maximum, height); previous = p;
    }
    assert.ok(maximum > 20, ramp.id + ' véritable dénivelé');
  }
});

test('V231 : les falaises bloquent un accès latéral, les ravins bloquent le joueur et les ponts franchissent les chenaux', () => {
  const solid = T.terrainFeaturesV231().filter(f => ['ravine', 'crevasse'].includes(f.kind));
  const blocked = solid.flatMap(f => f.points.slice(1).map((p, i) => ({ f, point: middle(f.points[i], p) })))
    .find(({ point }) => T.sampleTerrainV231(point).blocked);
  assert.ok(blocked, 'un ravin physique hors chaussée');
  assert.equal(W.openCollisionV225(blocked.point, 10, 231), true);
  const bridges = T.terrainFeaturesV231().filter(f => f.id.endsWith('-pont'));
  assert.equal(bridges.length, 60);
  for (const bridge of bridges) {
    const a = middle(bridge.points[0], bridge.points[1]), b = middle(bridge.points[2], bridge.points[3]);
    for (let i = 1; i < 20; i++) assert.equal(W.openCollisionV225(lerp(a, b, i / 20), 10, 231), false, bridge.id);
  }
  const cliff = T.terrainFeaturesV231().filter(f => f.kind === 'terrace').flatMap(f => f.points.map((a, i) => {
    const b = f.points[(i + 1) % f.points.length], edge = middle(a, b), center = middle(f.points[1], f.points[5]);
    return { outside: lerp(center, edge, 1.03), inside: lerp(center, edge, .97) };
  })).find(({ outside, inside }) => Math.abs(T.sampleTerrainV231(outside).elevation - T.sampleTerrainV231(inside).elevation) > 30 &&
    !T.terrainRouteAtV231(outside) && !T.terrainRouteAtV231(inside));
  assert.ok(cliff, 'une falaise hors rampe');
  assert.equal(W.openCollisionV225(cliff.inside, 10, 231, cliff.outside), true);
});

test('V231 : lave localisée dangereuse, chaussée sûre et retour de sécurité après épuisement de la santé', () => {
  const lava = T.terrainFeaturesV231().filter(f => f.kind === 'lava').flatMap(f => f.points.slice(1).map((p, i) => middle(f.points[i], p)))
    .find(point => T.sampleTerrainV231(point).damage > 0);
  assert.ok(lava);
  let state = { ...W.createOpenWorldV225('foot', { worldVersion: 231 }), ...lava, health: .2, enemies: {} };
  const result = W.stepOpenWorldV225(state, idle);
  assert.equal(result.state.health, 0);
  assert.ok(result.events.some(e => e.type === 'down'));
  const road = T.terrainRoutesV231().find(r => r.id === 'road-ash-marches');
  for (let i = 0; i <= 20; i++) assert.equal(T.sampleTerrainV231(lerp(road.points[0], road.points[1], i / 20)).damage, 0);
});

test('V231 : décor par cellule reproductible après éviction, requête locale indépendante de la surface totale', () => {
  const center = T.regionDistrictsV231('pillar-jungle')[0].center, cx = Math.floor(center.x / 512), cy = Math.floor(center.y / 512);
  const before = structuredClone(T.terrainDetailsInCellV231(cx, cy));
  for (let i = 0; i < 450; i++) T.terrainDetailsInCellV231(i % 180, Math.floor(i / 180) + 10);
  assert.deepEqual(T.terrainDetailsInCellV231(cx, cy), before);
  const nearby = T.visibleTerrainV231({ x: center.x - 600, y: center.y - 400, width: 1200, height: 800 });
  assert.ok(nearby.length > 0 && nearby.length < T.terrainFeaturesV231().length / 4);
});

test('V231 : un relevé ancien sans version rejoue exactement la référence V225 du commit 15c78e7', () => {
  // Captured from that immutable source before changing geography, using the real simulation.
  const setup = { companions: [], convoy: null, expeditions: [] };
  const segments = [[1, 0, 0, 300], [1, 1, 0, 120], [1, 0, 2, 180], [0, 0, 1, 60]];
  const result = W.replayOpenTravelV227('foot', { energy: 80, condition: 90 }, setup, segments);
  const fixture = { x: 5674.36715713, y: 4978.88562336, heading: -2.59557429, speed: 0, energy: 81.5,
    heat: 47.46666667, condition: 90, distance: 763.38333333, tick: 598, health: 0, kills: 0 };
  for (const [key, value] of Object.entries(fixture)) assert.ok(Math.abs(result[key] - value) < 1e-7, key);
  assert.deepEqual(result.visited, ['first-city-ruins']);
  assert.deepEqual(result.discovered, ['ruines-cartographes', 'ruines-pierres']);
  assert.deepEqual(result, W.replayOpenTravelV227('foot', { energy: 80, condition: 90 }, { ...setup, worldVersion: 225 }, segments));
  assert.equal(W.validTravelSetupV227({ ...setup, worldVersion: 232 }), false);
});

test('V231 : version du monde persistée, simulation et relevé compressé donnent le même état', () => {
  const setup = { worldVersion: 231, companions: [], convoy: null, expeditions: [] };
  let state = W.createOpenWorldV225('foot', { worldVersion: 231, energy: 80, condition: 90 });
  const segments = [];
  for (let i = 0; i < 720; i++) {
    const input = { ...idle, throttle: i < 600 ? 1 : 0, steer: i > 300 && i < 420 ? 1 : 0, brake: i >= 600 };
    W.encodeTravelInputV227(segments, input); state = W.stepOpenWorldV225(state, input).state;
  }
  assert.equal(W.validTravelSetupV227(setup), true);
  const persisted = JSON.parse(JSON.stringify({ setup, segments }));
  const replay = W.replayOpenTravelV227('foot', { energy: 80, condition: 90 }, persisted.setup, persisted.segments);
  assert.deepEqual(replay, state);
  assert.equal(replay.worldVersion, 231);
  assert.ok(replay.x > 40000, 'les coordonnées restent celles du grand monde');
});

/** Execute the actual wired JSX expressions. This is a callback/prop regression, not browser QA. */
function garageSource() {
  const file = 'app/game/MobilityGarage.tsx', source = fs.readFileSync(file, 'utf8');
  return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
function evaluateGarageExpression(expression, scope) {
  const code = ts.transpileModule(`exports.result = (${expression});`, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const result = {};
  new Function(...Object.keys(scope), 'exports', code)(...Object.values(scope), result);
  return result.result;
}
function garageInitializer(name, scope) {
  const parsed = garageSource();
  let initializer;
  const walk = node => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) initializer = node.initializer;
    ts.forEachChild(node, walk);
  };
  walk(parsed);
  assert.ok(initializer, `Le garage définit ${name}`);
  return evaluateGarageExpression(initializer.getText(parsed), scope);
}
function garageExpression(name, scope) {
  const parsed = garageSource();
  let scene;
  const walk = node => { if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(parsed) === 'HomeworldOpenWorldV225') scene = node; ts.forEachChild(node, walk); };
  walk(parsed);
  assert.ok(scene, 'Le garage raccorde le composant de traversée');
  const attribute = scene.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.text === name);
  assert.ok(attribute?.initializer && ts.isJsxExpression(attribute.initializer) && attribute.initializer.expression, `Le garage raccorde ${name}`);
  const expression = attribute.initializer.expression.getText(parsed);
  return evaluateGarageExpression(expression, scope);
}

test('V231 : garage — une porte refusée ne règle rien, l’entrée acceptée reçoit le même départ et règle une seule fois', () => {
  const calls = []; let accepted = false, closed = 0;
  const travel = { modelId: 'foot', isMount: false, runId: 'journey-231', ownerCreatedAt: '2026-12-08T00:00:00.000Z', expectedRevision: null };
  const exit = { completedAt: '2026-12-08T01:00:00.000Z' };
  const scope = {
    travel, checkpointRef: { current: null },
    openWorld: { onEnterRegion: (id, actualExit, departure) => {
      assert.equal(id, 'thermal-caves'); assert.strictEqual(actualExit, exit); assert.strictEqual(departure, travel);
      calls.push('access');
      if (!accepted) return { status: 'gate-refused', message: 'La traversée du chenal reste nécessaire.' };
      calls.push('atomic-settlement'); return { status: 'accepted' };
    } },
    reportTravel: () => assert.fail('L’entrée de région a déjà réglé son départ dans la même transaction.'),
    setMessage() {}, setTravel: value => { assert.equal(value, null); closed++; },
  };
  scope.finishTraversal = garageInitializer('finishTraversal', scope);
  const callback = garageExpression('onEnterRegion', scope);
  for (let i = 0; i < 4; i++) assert.equal(callback('thermal-caves', exit).status, 'gate-refused');
  assert.deepEqual(calls, ['access', 'access', 'access', 'access']);
  assert.equal(closed, 0, 'une porte refusée conserve la traversée');
  accepted = true; assert.equal(callback('thermal-caves', exit).status, 'accepted');
  assert.deepEqual(calls.slice(-2), ['access', 'atomic-settlement']);
  assert.equal(calls.filter(v => v === 'atomic-settlement').length, 1);
  assert.equal(closed, 1, 'l’entrée acceptée termine une seule fois la traversée');
});

test('V231 : l’échec du retour fige le relevé et son horodatage jusqu’au réessai confirmé', () => {
  const file = 'app/game/HomeworldOpenWorldV225.tsx';
  const parsed = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const initializer = (name, scope) => {
    let found;
    const visit = node => { if (ts.isVariableDeclaration(node) && node.name.getText(parsed) === name) found = node.initializer; ts.forEachChild(node, visit); };
    visit(parsed); assert(found, name); return evaluateGarageExpression(found.getText(parsed), scope);
  };
  const attempts = [], pendingExitRef = { current: null }, completed = { current: false };
  const flags = { returnFailed: false, menuOpen: false, mapOpen: false };
  let accepted = false, snapshots = 0, resumed = false;
  const scope = {
    pendingExitRef, completed, stateRef: { current: { tick: 40 } },
    summary: () => ({ completedAt: '2026-12-08T01:00:00.000Z', segments: [[1, 0, 0, 40]], snapshot: ++snapshots }),
    preserve: () => true, checkpointFailed: false,
    exitCallback: { current: exit => { attempts.push(exit); return accepted ? { status: 'accepted' } : { status: 'write-refused', message: 'Stockage indisponible.' }; } },
    regionCallback: { current: () => assert.fail('Ce retour ne demande pas une entrée de région.') },
    push() {}, setReturnFailed: value => { flags.returnFailed = value; }, setMenuOpen: value => { flags.menuOpen = value; if (!value) resumed = true; },
    setMapOpen: value => { flags.mapOpen = value; }, controls: { current: { clear() {} } }, clearHuntControls() {},
    pendingInteract: { current: true }, pendingMobility: { current: true }, pendingHoundOrder: { current: 'attack' },
  };
  scope.attemptExit = initializer('attemptExit', scope);
  const requestReturn = initializer('requestReturn', scope), resume = initializer('resume', scope);
  requestReturn();
  assert.equal(flags.returnFailed, true); assert.equal(flags.menuOpen, true); assert.equal(completed.current, false);
  const receipt = pendingExitRef.current.exit;
  resume(); assert.equal(resumed, false, 'la simulation ne peut pas reprendre avec un relevé de retour en attente');
  assert.strictEqual(pendingExitRef.current.exit, receipt);
  accepted = true; requestReturn();
  assert.equal(snapshots, 1, 'aucun relevé ou horodatage de remplacement n’est généré');
  assert.equal(attempts.length, 2); assert.strictEqual(attempts[0], receipt); assert.strictEqual(attempts[1], receipt);
  assert.equal(completed.current, true); assert.equal(pendingExitRef.current, null); assert.equal(flags.returnFailed, false);
});

test('V231 : garage — fatigue et blessures de monture identiques au départ visible et au rejeu', () => {
  const mountId = loader.load('app/game/systems/mobility/catalogue.ts').MOBILITY_CATALOGUE.find(d => d.kind === 'mount').id;
  const scope = { travel: { modelId: mountId, isMount: true }, checkpointRef: { current: null }, travelMount: { fatigue: 35, injury: 12 }, ledger: { owned: [] } };
  const energy = garageExpression('energy', scope), condition = garageExpression('condition', scope);
  assert.equal(energy, 65); assert.equal(condition, 88);
  const live = W.createOpenWorldV225(mountId, { worldVersion: 231, isMount: true, energy, condition });
  const replay = W.replayOpenTravelV227(mountId, { isMount: true, energy: 100 - scope.travelMount.fatigue, condition: 100 - scope.travelMount.injury },
    { worldVersion: 231, companions: [], convoy: null, expeditions: [] }, []);
  assert.deepEqual(live, replay);
  const vehicle = { travel: { modelId: 'sand_skimmer', isMount: false }, checkpointRef: { current: null }, travelMount: undefined, ledger: { owned: [{ id: 'sand_skimmer', energy: 41, condition: 76 }] } };
  assert.equal(garageExpression('energy', vehicle), 41); assert.equal(garageExpression('condition', vehicle), 76);
  // A resumed simulation must use its recorded departure, even if the currently displayed registers change.
  vehicle.checkpointRef.current = { baseline: { energy: 41, condition: 76 } };
  vehicle.ledger.owned[0].energy = 12; vehicle.ledger.owned[0].condition = 33;
  assert.equal(garageExpression('energy', vehicle), 41, 'énergie du départ enregistré conservée');
  assert.equal(garageExpression('condition', vehicle), 76, 'coque du départ enregistré conservée');
  scope.checkpointRef.current = { baseline: { energy: 65, condition: 88 } };
  scope.travelMount.fatigue = 99; scope.travelMount.injury = 72;
  assert.equal(garageExpression('energy', scope), 65, 'fatigue du départ enregistré conservée');
  assert.equal(garageExpression('condition', scope), 88, 'blessures du départ enregistré conservées');
});

test('V231 : à 30 minutes la dernière commande reste valide et la suivante ne détruit pas le relevé', () => {
  const max = W.OPEN_TRAVEL_MAX_TICKS_V227, segments = [[0, 0, 0, max - 1]];
  const last = W.recordTravelInputV231(segments, { ...idle, throttle: 1 }, max - 1);
  assert.deepEqual(last, { recorded: true, ticks: max, limit: 'duration' });
  assert.equal(segments.at(-1)[0], 1); assert.equal(segments.at(-1)[3], 1);
  assert.equal(W.validTravelSegmentsV227(segments), true);
  const snapshot = structuredClone(segments);
  assert.deepEqual(W.recordTravelInputV231(segments, idle, max), { recorded: false, ticks: max, limit: 'duration' });
  assert.deepEqual(segments, snapshot);
  assert.equal(W.OPEN_TRAVEL_WARNING_TICKS_V231, 60 * 120);
});

test('V231 : 20 000 segments restent fusionnables mais une nouvelle commande déclenche le retour avant dépassement', () => {
  const segments = Array.from({ length: W.OPEN_TRAVEL_MAX_SEGMENTS_V231 }, (_, i) => [i % 2, 0, 0, 1]);
  const ticks = segments.length;
  const merge = W.recordTravelInputV231(segments, { ...idle, throttle: 1 }, ticks);
  assert.equal(merge.recorded, true); assert.equal(merge.limit, null); assert.equal(segments.length, 20000);
  const snapshot = structuredClone(segments), stopped = W.recordTravelInputV231(segments, idle, ticks + 1);
  assert.deepEqual(stopped, { recorded: false, ticks: ticks + 1, limit: 'commands' });
  assert.deepEqual(segments, snapshot); assert.equal(W.validTravelSegmentsV227(segments), true);
});

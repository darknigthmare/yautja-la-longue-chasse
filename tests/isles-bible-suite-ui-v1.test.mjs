import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

// The scene module pulls three.js and assets: only its types are used, so it is stubbed.
const stub = {name: 'stub-scene', setup(b) { b.onResolve({filter: /islesSceneV1$/}, () => ({path: 'scene', namespace: 'stub'})); b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({contents: 'export {}', loader: 'js'})); }};
const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleSuiteUiV1"; export * from "./app/game/isles/islesBibleSuiteHostV1";'
  + ' export {ISLES_UNDERGROUND_REACH_V1, islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";'
  + ' export {ISLES_SUITE_INTERIORS_V1, islesSuiteInteriorPlaceV1} from "./app/game/isles/islesBibleSuiteInteriorsV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', plugins: [stub]});
const U = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

const ZONES = [{id: 'verdant.0', island: 'verdant', x: 0, z: 0, radius: 80}];
const fresh = () => U.createIslesBibleSuiteV1(undefined, {worldSeed: 7, zones: ZONES});
const emptyOut = (more = {}) => ({honor: 0, reputation: 0, faults: 0, notes: [], subtitles: [], radio: null, hud: {objective: null, hint: null, combatForbidden: null, trial: null},
  spawns: [], despawns: [], preyTaken: [], clearMark: false, mapReveals: [], mapMarkers: [], shipDestinations: [], fastTravel: [], openLairs: [], alertAtLeast: {}, bossStart: null,
  hunterDamage: 0, trophies: [], items: [], codex: [], flags: [], heal: 0, recharge: false, loot: [], combatForbidden: false, nihonOpen: false,
  render: {rivals: [], thar: {status: 'dormant', island: null, zone: null, cluesFound: 0, victims: [], fight: null}, trialRings: [], world: null, grayhaven: null}, ...more});

test('subtitles queue in order, each for its seconds; the text scale and the subtitle switch come from the settings', () => {
  const ui = U.createIslesBibleSuiteUiV1(), suite = fresh();
  let hud = U.islesBibleSuiteUiStepV1(ui, suite, emptyOut({subtitles: [{speaker: 'Sœur-de-Pierre', text: 'a', seconds: 3, gesture: 'incline la tête'}, {speaker: 'Mara', text: 'b', seconds: 3}]}), 10, 'medium');
  assert.deepEqual(hud.subtitle, {speaker: 'Sœur-de-Pierre', text: 'a', gesture: 'incline la tête'});
  hud = U.islesBibleSuiteUiStepV1(ui, suite, null, 12.9, 'medium');
  assert.equal(hud.subtitle.speaker, 'Sœur-de-Pierre');
  hud = U.islesBibleSuiteUiStepV1(ui, suite, null, 13, 'medium');
  assert.equal(hud.subtitle.speaker, 'Mara');
  hud = U.islesBibleSuiteUiStepV1(ui, suite, null, 16, 'medium');
  assert.equal(hud.subtitle, null);
  assert.equal(hud.textScale, 1); assert.equal(hud.subtitles, true);
  const big = U.setIslesBibleSuiteSettingsV1(suite, {...suite.settings, accessibility: {...suite.settings.accessibility, textSize: 'grand', subtitles: false}});
  hud = U.islesBibleSuiteUiStepV1(ui, big, null, 20, 'medium');
  assert.equal(hud.textScale, 1.25); assert.equal(hud.subtitles, false);
});

test('entities are pooled (same objects frame after frame) and the lamps follow the quality caps', () => {
  const ui = U.createIslesBibleSuiteUiV1();
  const lamps = Array.from({length: 100}, (_, i) => [i, 0]);
  const out = emptyOut({render: {rivals: [{id: 'r1', name: 'R', island: 'verdant', x: 5, z: 5, heading: 1, intent: 'roam', target: null}],
    thar: {status: 'fighting', island: 'verdant', zone: null, cluesFound: 0, victims: [], fight: {x: 10, z: 0}},
    trialRings: [{trialId: 't', rings: [{x: 1, y: 2, z: 3}, {x: 4, y: 5, z: 6}], next: 0, start: false}],
    world: {budget: {}, draw: {lamps, lights: [], landmarks: [], stacks: []}, collide: {stacks: []}}, grayhaven: null}});
  const ctx = q => ({hunter: {x: 0, z: 0}, heightAt: () => 0, quality: q, square: null, altar: null, inside: false});
  const a = [], b = [];
  U.islesBibleSuiteEntitiesV1(ui, out, a, ctx('high'));
  U.islesBibleSuiteEntitiesV1(ui, out, b, ctx('high'));
  assert.equal(a.length, b.length);
  a.forEach((e, i) => assert.equal(e, b[i], 'same pooled object'));
  const count = (list, prefix) => list.filter(e => e.id.startsWith(prefix)).length;
  assert.equal(count(a, 'suite:lamp:'), U.ISLES_BIBLE_SUITE_UI_V1.caps.high.lamps);
  const low = []; U.islesBibleSuiteEntitiesV1(ui, out, low, ctx('low'));
  assert.equal(count(low, 'suite:lamp:'), 0, 'low cuts the decorative lamps');
  assert.ok(low.some(e => e.id === 'suite:rival:r1' && e.kind === 'yautja'));
  assert.ok(low.some(e => e.id === 'suite:thar' && e.scale > 1));
  assert.ok(low.some(e => e.id === 'suite:trial:next'));
  const inside = []; U.islesBibleSuiteEntitiesV1(ui, out, inside, {...ctx('high'), inside: true});
  assert.equal(inside.length, 0);
});

test('recette R1: a lamp post on a roof or in the water moves to open ground nearby, or is not drawn', () => {
  const ui = U.createIslesBibleSuiteUiV1();
  // Open ground only where x >= 104 (a 4 m step from the lamp at x = 100); the lamp at x = 40 has none within reach.
  const lampOk = x => x >= 104;
  const out = emptyOut({render: {rivals: [], thar: {status: 'dormant', island: null, zone: null, cluesFound: 0, victims: [], fight: null}, trialRings: [],
    world: {budget: {}, draw: {lamps: [[100, 0], [40, 0], [150, 0]], lights: [], landmarks: [], stacks: []}, collide: {stacks: []}}, grayhaven: null}});
  const list = []; U.islesBibleSuiteEntitiesV1(ui, out, list, {hunter: {x: 100, z: 0}, heightAt: () => 0, quality: 'medium', square: null, altar: null, inside: false, lampOk});
  const posts = list.filter(e => e.id.startsWith('suite:lamp:'));
  assert.equal(posts.length, 2);
  assert.ok(posts.every(e => lampOk(e.x)), JSON.stringify(posts.map(e => e.x)));
  assert.ok(posts.some(e => Math.abs(e.x - 104) < 1e-9), 'moved by one 4 m step');
});

test('the panel lists the trials, the settings rules and the bindings; a lair shows its upgrade cost', () => {
  const suite = fresh();
  const view = U.islesBibleSuitePanelViewV1(suite, {island: 'verdant', lair: null, discovered: [], visited: ['verdant'], reputation: 1, hour: 12, worldHour: 12, night: false,
    weather: null, missionsDone: {}, storyFlags: [], openIslands: ['verdant'], story: {done: {}, flags: [], sentence: null, honor: 0}, trophies: 0, lairNames: {}, islandName: id => id});
  assert.ok(view.trials.length >= 11);
  assert.deepEqual(view.settings.rules.map(rule => rule.id), ['normal', 'realisme', 'hardcore']);
  assert.ok(view.settings.bindings.some(row => row.id === 'interact' && row.keys.length));
  assert.equal(view.lair, null);
  assert.equal(U.islesSuiteQualityV1('nope'), 'medium');
});

test('the suite interiors fit the slots of the underground registry and keep ids of their own', () => {
  const base = U.islesUndergroundPlacesV1();
  const places = U.ISLES_SUITE_INTERIORS_V1.map(i => U.islesSuiteInteriorPlaceV1(i)).filter(Boolean);
  assert.ok(places.length > 0);
  for (const place of places) {
    assert.ok(place.size[0] <= base.slotTiles && place.size[1] <= base.slotTiles, place.id);
    assert.equal(base.list.some(known => known.id === place.id), false, place.id);
  }
});

test('cache loot is repeatable from its seed; exceptional trophies are never tradeable; thermal ramps give one table value per stop', () => {
  assert.deepEqual(U.islesSuiteCacheLootV1(42), U.islesSuiteCacheLootV1(42));
  const [min, max] = U.ISLES_BIBLE_SUITE_UI_V1.cacheLoot.components;
  for (let seed = 0; seed < 50; seed++) { const c = U.islesSuiteCacheLootV1(seed).components; assert.ok(c >= min && c <= max); }
  const exceptional = new Set(['kost', 'varenne']);
  assert.equal(U.islesSuiteTradeableTrophyV1({id: 't1', kind: 'sanglier'}, exceptional), true);
  assert.equal(U.islesSuiteTradeableTrophyV1({id: 't2', kind: 'kost'}, exceptional), false, 'boss');
  assert.equal(U.islesSuiteTradeableTrophyV1({id: 't3', kind: 'jaguar', named: 'Balafré'}, exceptional), false, 'legendary');
  assert.equal(U.islesSuiteTradeableTrophyV1({id: 'suite:relique:x:1', kind: 'relique:x'}, exceptional), false, 'relic');
  const t = U.islesSuiteThermalTablesV1('monochrome');
  assert.equal(t.r.split(' ').length, 5);
  assert.equal(t.r, '0.000 0.251 0.502 0.753 1.000');
});

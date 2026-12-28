// The Isles V1 · ambient rules (decisions of 6 December 2026): helicopter variants, night factor, traffic by hour,
// level of detail of the streamed zones, and the mix of the mode's sounds (app/game/isles/islesAmbientV1.ts, islesAudioV1.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const load = async file => {
  const bundled = await build({stdin: {contents: 'export * from "./' + file + '";', resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
};
const A = await load('app/game/isles/islesAmbientV1');
const U = await load('app/game/isles/islesAudioV1');
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const R = await json('app/game/data/islesAmbientV1.json');
const MODELS = (await json('app/game/data/islesModelsV1.json')).models;
const KIT = await json('app/game/data/decorKitV1.json');
const FREE = await json('app/game/data/islesFreeHuntV1.json');
const SIEGE = await json('app/game/data/islesSiegeIronhookV1.json');
const ARCHIPELAGO = await json('app/game/data/islesArchipelagoV1.json');

test('helicopters: army and ARGOS waves draw their military variant, traffic stays civilian', () => {
  const h = R.helicopter;
  assert.equal(A.islesHelicopterModelV1(h, {wave: {services: ['militaire']}}), 'helicoptere-militaire');
  assert.equal(A.islesHelicopterModelV1(h, {wave: {services: ['militaire', 'argos']}}), 'helicoptere-argos');
  assert.equal(A.islesHelicopterModelV1(h, {wave: {services: []}}), 'helicoptere-militaire');
  assert.equal(A.islesHelicopterModelV1(h, {line: 'H1'}), 'helicoptere');
  assert.equal(A.islesHelicopterModelV1(h, {line: 'H2'}), 'helicoptere');
  assert.equal(A.islesHelicopterModelV1({...h, militaryLines: ['H2']}, {line: 'H2'}), 'helicoptere-militaire');
  assert.equal(A.islesHelicopterModelV1(h, {}), 'helicoptere');
  // The variants are registered models of the same sheet as the civilian machine, each with its own body and its own colour.
  const drawn = {...MODELS, ...KIT.vehicles}, bodies = [h.civilian, ...Object.values(h.variants)].map(id => drawn[id].decor);
  assert.equal(new Set(bodies).size, bodies.length);
  for (const id of Object.values(h.variants)) {
    assert.ok(MODELS[id], id);
    assert.equal(drawn[id].url, drawn[h.civilian].url, id + ' : même planche que le civil');
    assert.match(drawn[id].tint, /^#[0-9a-f]{6}$/i);
    assert.ok(drawn[id].parts.some(part => part.spin), id + ' : rotor');
  }
  // Every service the siege drops is covered by a variant.
  const services = new Set([...Object.keys(SIEGE.waves.base), ...Object.values(SIEGE.waves.fromStep).flatMap(Object.keys)]);
  for (const service of services) assert.ok(h.variants[service], service);
});

test('night factor: 0 by day, 1 by night, linear twilights across dusk and dawn', () => {
  const clock = FREE.clock;
  assert.equal(A.islesNightFactorV1(12, clock), 0);
  assert.equal(A.islesNightFactorV1(2, clock), 1);
  assert.equal(A.islesNightFactorV1(23.5, clock), 1);
  assert.equal(A.islesNightFactorV1(clock.dusk[0], clock), 0);
  assert.equal(A.islesNightFactorV1((clock.dusk[0] + clock.dusk[1]) / 2, clock), 0.5);
  assert.equal(A.islesNightFactorV1((clock.dawn[0] + clock.dawn[1]) / 2, clock), 0.5);
  assert.equal(A.islesNightFactorV1(clock.dawn[1], clock), 0);
  assert.equal(A.islesNightFactorV1(-1, clock), A.islesNightFactorV1(23, clock));
  for (let h = 0; h < 24; h += 0.25) { const f = A.islesNightFactorV1(h, clock); assert.ok(f >= 0 && f <= 1, String(h)); }
});

test('traffic: the share follows the curve by hour, rush hours above the night, never under the minimum', () => {
  const t = R.traffic;
  assert.equal(A.islesTrafficDensityV1(18, t), 1);
  assert.equal(A.islesTrafficDensityV1(0, t), 0.12);
  assert.equal(A.islesTrafficDensityV1(24, t), A.islesTrafficDensityV1(0, t));
  assert.ok(Math.abs(A.islesTrafficDensityV1(6, t) - (0.18 + 0.85) / 2) < 1e-9);
  assert.ok(A.islesTrafficDensityV1(8, t) > A.islesTrafficDensityV1(3, t) * 3);
  assert.equal(A.islesTrafficDensityV1(3, {...t, minimum: 0.5}), 0.5);
  // Which vehicles show: stable by id, as many as the share, scheduled kinds and the ridden one always.
  const ids = Array.from({length: 2000}, (_, i) => 'L' + (i % 37) + ':' + i);
  const shown = hour => ids.filter(id => A.islesTrafficShowsV1({id, kind: 'pickup'}, hour, t)).length / ids.length;
  assert.ok(Math.abs(shown(18) - 1) < 1e-9);
  assert.ok(Math.abs(shown(2) - A.islesTrafficDensityV1(2, t)) < 0.04, String(shown(2)));
  assert.ok(shown(8) > shown(2));
  assert.ok(ids.every(id => A.islesTrafficShowsV1({id, kind: 'bus'}, 2, t)));
  const hidden = ids.find(id => !A.islesTrafficShowsV1({id, kind: 'camion'}, 2, t));
  assert.ok(hidden && A.islesTrafficShowsV1({id: hidden, kind: 'camion'}, 2, t, hidden));
  assert.equal(A.islesIdShareV1('abc'), A.islesIdShareV1('abc'));
  // A vehicle seen at night is seen at every busier hour too.
  for (const id of ids.slice(0, 200)) if (A.islesTrafficShowsV1({id, kind: 'pickup'}, 2, t)) assert.ok(A.islesTrafficShowsV1({id, kind: 'pickup'}, 18, t));
});

test('level of detail: full near the camera, far beyond, a ring of hysteresis before a full zone falls back', () => {
  const lod = R.lod;
  assert.equal(A.islesZoneLodV1(0, null, lod), 0);
  assert.equal(A.islesZoneLodV1(lod.fullRing, null, lod), 0);
  assert.equal(A.islesZoneLodV1(lod.fullRing + 1, null, lod), 1);
  assert.equal(A.islesZoneLodV1(lod.fullRing + 1, 0, lod), 0);
  assert.equal(A.islesZoneLodV1(lod.fullRing + lod.hysteresis + 1, 0, lod), 1);
  assert.equal(A.islesZoneLodV1(lod.fullRing + 1, 1, lod), 1);
  assert.equal(A.islesZoneLodV1(lod.fullRing, 1, lod), 0);
  assert.ok(lod.terrainStep >= 2);
});

test('audio: every biome of the archipelago names an existing recorded ambience; below or inside, the cave one', async () => {
  const manifest = await json('public/audio/manifest.json');
  const ambiences = new Set(manifest.entries.filter(e => e.category === 'ambience' && e.sources.length).map(e => e.id));
  const biomes = [...new Set([...ARCHIPELAGO.islands.map(i => i.biome), ARCHIPELAGO.chain.biome])];
  for (const biome of biomes) assert.ok(ambiences.has(U.islesAudioAmbienceV1(R.audio, biome, false)), biome);
  assert.equal(U.islesAudioAmbienceV1(R.audio, 'jungle', true), R.audio.ambienceUnderground);
  // The pine forest has its own cold-forest bed, not the tropical jungle recording.
  assert.equal(U.islesAudioAmbienceV1(R.audio, 'forêt de pins', false), 'ice');
  assert.notEqual(U.islesAudioAmbienceV1(R.audio, 'forêt de pins', false), U.islesAudioAmbienceV1(R.audio, 'jungle', false));
  assert.ok(ambiences.has(R.audio.ambienceUnderground) && ambiences.has(R.audio.ambienceDefault));
  assert.equal(U.islesAudioAmbienceV1(R.audio, 'inconnu', false), R.audio.ambienceDefault);
  // The music contexts are entries of the manifest; without a file yet, the mode synthesizes its layer for each.
  const music = new Map(manifest.entries.filter(e => e.category === 'music').map(e => [e.id, e.sources.length]));
  for (const id of [R.audio.music.calm, R.audio.music.alert, R.audio.music.boss]) {
    assert.ok(music.has(id), id);
    const layer = U.islesAudioMusicLayerV1(R.audio, id);
    assert.ok(layer && layer.pad.length >= 1 && layer.padGain > 0, id + ' : couche synthétisée');
  }
  const calm = U.islesAudioMusicLayerV1(R.audio, R.audio.music.calm), alert = U.islesAudioMusicLayerV1(R.audio, R.audio.music.alert), boss = U.islesAudioMusicLayerV1(R.audio, R.audio.music.boss);
  assert.ok(calm.bpm === 0 && alert.bpm > 0 && boss.bpm > alert.bpm && boss.pulseGain >= alert.pulseGain);
  assert.equal(U.islesAudioMusicLayerV1(R.audio, 'nope'), null);
});

test('audio beds: surf by water, jungle louder at night, city quieter at night, wind with weather and altitude, silence below', () => {
  const r = R.audio, at = (more = {}) => U.islesAudioBedsV1(r, {surround: {water: 0, forest: 0, built: 0}, weather: 'clair', night: 0, altitude: 0, underground: false, ...more});
  assert.equal(at().surf, 0);
  assert.ok(at({surround: {water: 1, forest: 0, built: 0}}).surf > at({surround: {water: 0.2, forest: 0, built: 0}}).surf);
  assert.ok(at({surround: {water: 1, forest: 0, built: 0}}).surf <= r.beds.surf.max);
  const forest = {water: 0, forest: 0.8, built: 0}, town = {water: 0, forest: 0, built: 0.8};
  assert.ok(at({surround: forest, night: 1}).jungle > at({surround: forest, night: 0}).jungle);
  assert.ok(at({surround: town, night: 1}).city < at({surround: town, night: 0}).city);
  assert.ok(at({weather: 'tempete'}).wind > at().wind && at({altitude: 200}).wind > at().wind);
  assert.ok(at({weather: 'pluie'}).rain > 0 && at().rain === 0);
  for (const value of Object.values(at({weather: 'blizzard', altitude: 9999, surround: {water: 9, forest: 9, built: 9}, night: 1}))) assert.ok(value <= 0.25);
  assert.deepEqual(at({underground: true, weather: 'orage', surround: {water: 1, forest: 1, built: 1}}), {wind: 0, surf: 0, jungle: 0, city: 0, rain: 0, pines: 0});
});

test('audio loops: gain by distance, rounded to steps; pan by side; music by alert with no flapping; gunfire from its alert', () => {
  const r = R.audio, heli = r.loops.helicopter;
  assert.equal(U.islesAudioLoopGainV1(heli, 0), heli.gain);
  assert.equal(U.islesAudioLoopGainV1(heli, heli.far), 0);
  assert.equal(U.islesAudioLoopGainV1(heli, Infinity), 0);
  assert.ok(Math.abs(U.islesAudioLoopGainV1(heli, (heli.near + heli.far) / 2) - heli.gain / 2) < 1e-9);
  let previous = Infinity;
  for (let d = 0; d <= heli.far; d += 5) { const g = U.islesAudioLoopGainV1(heli, d); assert.ok(g <= previous + 1e-12); previous = g; }
  const levels = new Set(); for (let d = 0; d < heli.far; d += 1) levels.add(U.islesAudioStepV1(r, U.islesAudioLoopGainV1(heli, d), heli.gain));
  assert.ok(levels.size <= r.steps + 1, String(levels.size));
  assert.equal(U.islesAudioStepV1(r, 0, heli.gain), 0);
  assert.ok(U.islesAudioStepV1(r, 1e-6, heli.gain) > 0);
  assert.ok(U.islesAudioPanV1(10, 0, 0) > 0.99 && U.islesAudioPanV1(-10, 0, 0) < -0.99 && U.islesAudioPanV1(0, 0, 0) === 0);
  const music = (alert, current, boss = false) => U.islesAudioMusicV1(r, {alert, boss, current});
  assert.equal(music(0, null), 'exploration');
  assert.equal(music(2, 'exploration'), 'combat');
  assert.equal(music(1, 'combat'), 'combat');
  assert.equal(music(1, 'exploration'), 'exploration');
  assert.equal(music(0, 'combat'), 'exploration');
  assert.equal(music(0, null, true), 'boss');
  assert.equal(U.islesAudioGunfireDelayV1(r, r.gunfire.fromAlert - 1, 0.5), null);
  const delay = U.islesAudioGunfireDelayV1(r, 5, 0.5);
  assert.ok(delay >= r.gunfire.everySeconds[0] && delay <= r.gunfire.everySeconds[1]);
});

test('audio beds: the pine forest has its own synthesized bed and silences the jungle one', () => {
  const frame = {surround: {water: 0, forest: 1, built: 0}, weather: 'clair', night: 0, altitude: 0, underground: false};
  const pine = U.islesAudioBedsV1(R.audio, {...frame, biome: 'forêt de pins'});
  const jungle = U.islesAudioBedsV1(R.audio, {...frame, biome: 'jungle'});
  assert.equal(pine.jungle, 0);
  assert.ok(pine.pines > 0 && pine.pines <= R.audio.beds.pines.max);
  assert.equal(jungle.pines, 0);
  assert.ok(jungle.jungle > 0);
  assert.ok(R.audio.beds.pines.biomes.includes('forêt de pins'));
});

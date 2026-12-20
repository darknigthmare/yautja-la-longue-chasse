// Story ISLES-FINITIONS-IA-HUD (IA, points 1 et 2): a prey that reached a safe distance remembers the smell and does not sniff
// then run again in a loop; the journal line says whether the animal runs, comes up the wind, stands or stays on its guard.
// Tuning in app/game/data/islesActorMotionV2.json (`fauna.scentReaction.memorySeconds`, `notes`). Deterministic: no random
// draw is asserted, no wall clock.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesActorSensesV2";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const motion2 = JSON.parse(await readFile('app/game/data/islesActorMotionV2.json', 'utf8'));
const S = motion2.fauna, R = S.scentReaction;
const mode = await readFile('app/game/IslesModeV1.tsx', 'utf8');

const W = 400, TILE = 2;
const map = {id: 'meadow', name: 'meadow', width: W, depth: W, tileMeters: TILE, kinds: new Array(W * W).fill('grass'), heights: new Float32Array(W * W), markers: {}};
const world = {map, sites: [], placeAt: () => ({islandId: 'nowhere'}), tileAt: (tx, tz) => ({kind: map.kinds[tz * W + tx] ?? 'water', height: map.heights[tz * W + tx] ?? -1, base: 0})};
const NOON = {hour: 12, day: 0};
const WIND = {x: 0, z: -1, speed: 6, weather: 'clair'};
const pick = (temper, armed = true) => Object.entries(living.species).find(([, s]) => s.temper === temper && (!armed || s.damage > 0))[0];
function animal(species, x, z) {
  const s = living.species[species];
  return {id: 'a', group: 'a', species, label: s.label, honor: s.honor, damage: s.damage, speed: s.speed, temper: s.temper, active: 'jour et nuit',
    swims: false, waterOnly: false, flies: false, x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, health: s.health, maxHealth: s.health,
    state: 'idle', airborne: false, altitude: 0, hurt: false, struck: false, dead: false, timer: 5, alarm: 0, attackTimer: 0, turn: 1, prey: null};
}
/** A nose long enough that the smell reaches past the safe distance of a prey: the case that looped. */
const LONG_NOSE = {...S, smellMeters: 60};
/** The hunter stands still, out of sight, upwind of the animal: only the smell reaches it. */
function run(species, {senses = LONG_NOSE, seconds = 60, hunterAt = {x: 400, z: 430}, from = {x: 400, z: 400}} = {}) {
  const player = {...hunterAt, y: 0, cloaked: false, moving: false};
  let s = {...F.createIslesFaunaV1(3), animals: [animal(species, from.x, from.z)], scanTimer: 1e9, scanCell: '0:0'};
  const frames = [], events = [];
  for (let i = 1; i <= Math.round(seconds * 10); i++) {
    const out = F.stepIslesFaunaV1({...s, scanTimer: 1e9, scanCell: Math.floor(player.x / 128) + ':' + Math.floor(player.z / 128)}, {species: living.species, islands: {}, sensesV2: senses},
      world, player, NOON, {humanSight: 1, noiseCover: 0, wind: WIND}, 0.1);
    s = out.state; events.push(...out.events.map(e => ({...e, t: +(i / 10).toFixed(1)})));
    const a = s.animals[0];
    frames.push({t: +(i / 10).toFixed(1), state: a.state, act: a.act ?? null, d: Math.hypot(a.x - player.x, a.z - player.z), calm: a.scentCalm ?? 0});
  }
  return {frames, events};
}
/** Starts of a flight (a step in "flee" after one that was not). */
const flights = frames => frames.filter((f, i) => f.state === 'flee' && (i === 0 || frames[i - 1].state !== 'flee')).length;
const sniffs = frames => frames.filter((f, i) => f.act === 'sniff' && (i === 0 || frames[i - 1].act !== 'sniff')).length;

test('the memory and the journal lines are tuned in the data', () => {
  assert.ok(R.memorySeconds > R.sniffSeconds, 'remembers longer than it sniffs');
  for (const outcome of ['flee', 'approach', 'stand', 'watch']) {
    assert.match(R.notes[outcome], /\{animal\}/, outcome);
    assert.match(R.notes[outcome], /^Le vent porte votre odeur/, 'the tone of the existing line: ' + outcome);
  }
  assert.match(R.notes.flee, /fuit|enfuit/); assert.match(R.notes.approach, /vers vous|approche/);
});

test('a prey that reached safety does not sniff and run again while the hunter stands still', () => {
  const prey = pick('flee', false), r = run(prey, {seconds: Math.min(R.memorySeconds, 25)});
  assert.equal(sniffs(r.frames), 1, 'one sniff');
  assert.equal(flights(r.frames), 1, 'one flight');
  const safeAt = r.frames.findIndex((f, i) => i > 0 && r.frames[i - 1].state === 'flee' && f.state !== 'flee');
  assert.ok(safeAt > 0, 'the flight ends at a safe distance');
  assert.ok(r.frames[safeAt].calm > 0, 'it remembers the smell');
  assert.ok(r.frames.slice(safeAt).every(f => f.act !== 'sniff' && f.state !== 'flee'), 'no sniff, no new flight in its memory');
  assert.equal(r.events.filter(e => e.type === 'scented').length, 1);
});

test('without memory the same prey loops: the cause the memory removes', () => {
  const {memorySeconds, ...noMemory} = R;
  assert.ok(memorySeconds);
  const prey = pick('flee', false), r = run(prey, {senses: {...LONG_NOSE, scentReaction: noMemory}, seconds: 25});
  assert.ok(sniffs(r.frames) >= 2, 'sniffs again at the safe distance: ' + sniffs(r.frames));
});

test('over a long watch the prey runs once; once its memory fades it sniffs again but stays on its guard', () => {
  const prey = pick('flee', false), r = run(prey, {seconds: R.memorySeconds * 3});
  assert.equal(flights(r.frames), 1, 'never runs again from a hunter who does not move');
  const outcomes = r.events.filter(e => e.type === 'scented').map(e => e.outcome);
  assert.equal(outcomes[0], 'flee');
  assert.ok(outcomes.slice(1).every(o => o === 'watch'), 'later sniffs from the safe distance: ' + outcomes.join(','));
  const starts = r.events.filter(e => e.type === 'scented').map(e => e.t);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= R.memorySeconds, 'no sniff inside the memory');
});

test('the scented event tells what the animal will do; the journal line follows it', () => {
  const near = {hunterAt: {x: 400, z: 436}, senses: S, seconds: 1};
  const prey = run(pick('flee', false), near).events.find(e => e.type === 'scented');
  const wolf = run(pick('hunter'), near).events.find(e => e.type === 'scented');
  const boar = run(pick('charge-when-hurt'), near).events.find(e => e.type === 'scented');
  assert.equal(prey.outcome, 'flee'); assert.equal(wolf.outcome, 'approach'); assert.equal(boar.outcome, 'stand');
  assert.equal(F.islesScentNoteV2(R, 'renard arctique', 'flee'), R.notes.flee.replace('{animal}', 'renard arctique'));
  assert.match(F.islesScentNoteV2(R, 'loup', 'approach'), /loup/);
  assert.notEqual(F.islesScentNoteV2(R, 'loup', 'flee'), F.islesScentNoteV2(R, 'loup', 'approach'), 'flight and approach read differently');
  assert.equal(F.islesScentNoteV2(undefined, 'loup', 'flee'), 'Le vent porte votre odeur : loup flaire l’air.', 'older tuning: the line of the second pass');
  // The mode writes the line of the outcome, still only for a smell carried straight by the wind.
  assert.match(mode, /event\.type === "scented" && event\.drift > 0\.35[^\n]*islesScentNoteV2\(ISLES_FAUNA_SENSES_V2\.scentReaction, [^\n]*event\.outcome\)/);
});

test('the same air gives the same memory: two runs are identical', () => {
  const a = run(pick('flee', false), {seconds: 12}), b = run(pick('flee', false), {seconds: 12});
  assert.deepEqual(a.frames, b.frames); assert.deepEqual(a.events, b.events);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: { contents: `
    export * from './app/game/systems/homeworldRegionsV68';
    export * from './app/game/save';
  `, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const {
  createHomeworldRegionV68: create, stepHomeworldRegionV68: step,
  normalizeHomeworldRegionV68: normalize, canAdvanceHomeworldRegionV68: canAdvance,
  defaultSave, exportSave, parseSaveImport, SAVE_VERSION,
} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const marshes = () => create('luminous-marshes', 'speeder-qa');
const interact = { interact: true }, cargo = { cargo: true };

// Use the scene's controls and durable checkpoint cadence throughout each journey.
function journey() {
  let state = marshes(), checkpoint = state;
  function tick(input = {}) {
    const previous = state;
    state = step(previous, input);
    if (input.interact || input.cargo || state.tick % 180 === 0 || state.zone !== previous.zone) {
      assert(canAdvance(checkpoint, state), `Checkpoint ${checkpoint.tick} → ${state.tick} at x=${state.actor.x}`);
      checkpoint = state;
    }
    return state;
  }
  function until(done, input, limit = 120) {
    for (let i = 0; i < limit && !done(state); i++) tick(typeof input === 'function' ? input(state) : input);
    assert(done(state), `Unreached target at tick ${state.tick}: ${JSON.stringify(state.speeder)}`);
  }
  function walkTo({ x, y }) {
    until(s => Math.hypot(s.actor.x - x, s.actor.y - y) < 6,
      s => ({ x: Math.sign(x - s.actor.x), y: Math.abs(y - s.actor.y) < 4 ? 0 : Math.sign(y - s.actor.y) }));
  }
  function reload() {
    const campaign = { ...defaultSave(), homeworldRegionV68: state };
    const restored = parseSaveImport(exportSave(campaign));
    assert.equal(restored.failure, null);
    assert.deepEqual(restored.save.homeworldRegionV68, state);
    state = checkpoint = restored.save.homeworldRegionV68;
  }
  function train(loaded = true) {
    walkTo(state.speeder);
    assert.equal(tick(interact).speeder.mounted, false);
    if (loaded) assert.equal(tick(cargo).speeder.cargo, 'sensor');
    assert(tick(interact).speeder.mounted);
    for (let i = 0; i < 29; i++) assert.equal(tick({ x: 1 }).speeder.speed, 0);
    until(s => s.speeder.speed >= 130, { x: 1 });
    assert.equal(state.speeder.trained, false);
    tick(interact);
    until(s => !s.speeder.speed, {});
    assert(state.speeder.trained && state.speeder.mounted);
  }
  return { tick, walkTo, until, reload, train, get state() { return state; } };
}

test('Hunter Speeder stays local and requires a physical approach, briefing and braking drill', () => {
  const j = journey();
  assert.equal(j.tick(cargo).speeder.cargo, null);
  j.walkTo({ x: 480, y: 1500 });
  assert.deepEqual(j.tick(interact).speeder, marshes().speeder);
  j.walkTo(j.state.speeder);
  assert.equal(j.tick(cargo).speeder.cargo, null);
  j.train();
  assert.equal(j.tick(cargo).speeder.cargo, 'sensor', 'Cannot transfer while riding');
  const stopped = structuredClone(j.state);
  assert.deepEqual(step(j.state, { x: 1, interact: true, cargo: true }, true), stopped);
  assert.deepEqual(j.state, stopped);
  assert.equal(j.tick(interact).speeder.mounted, false);
  assert(j.tick(interact).speeder.mounted);
});

test('Holding the throttle does not pass training, and a loaded vehicle accelerates more slowly', () => {
  const untrained = journey();
  untrained.walkTo(untrained.state.speeder);
  untrained.tick(interact);
  untrained.tick(interact);
  for (let i = 0; i < 400; i++) untrained.tick({ x: 1 });
  assert.equal(untrained.state.speeder.trained, false);
  assert.equal(untrained.state.speeder.speed, 0);
  assert(untrained.state.speeder.x < 1630);

  const empty = journey(), loaded = journey();
  empty.train(false);
  loaded.train();
  for (let i = 0; i < 80; i++) {
    empty.tick({ x: 1 });
    loaded.tick({ x: 1 });
  }
  assert(empty.state.speeder.speed > loaded.state.speeder.speed);
  assert(loaded.state.speeder.speed > 330);
});

test('Hunter Speeder carries a sensor to the village and brings a record back across both shallows', () => {
  const j = journey();
  j.train();
  // Going straight hits the first obstruction. Stopping in the water cannot eject the pilot.
  for (let i = 0; i < 240; i++) j.tick({ x: 1 });
  assert(j.state.speeder.x > 1500 && j.state.speeder.x < 2100);
  assert.equal(j.state.speeder.speed, 0);
  assert(j.tick(interact).speeder.mounted);
  j.until(s => s.speeder.x > 6000, { x: 1, y: 1 }, 720);
  assert(j.state.speeder.speed > 330);
  j.reload();
  j.until(s => s.speeder.x === 17940, { x: 1, y: -1 }, 1800);
  assert.equal(j.state.speeder.speed, 0);
  assert.equal(j.tick(interact).speeder.dock, 'village');
  assert.equal(j.tick(cargo).speeder.cargo, null);
  assert(j.state.speeder.sensorDelivered);
  j.walkTo({ x: 18200, y: 1500 });
  assert.deepEqual(j.state.routeVisited, [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(j.tick(interact).zone, 'village');
  j.reload();
  assert.equal(j.tick(interact).direction, 'return');
  j.walkTo(j.state.speeder);
  assert.equal(j.tick(cargo).speeder.cargo, 'record');
  assert(j.tick(interact).speeder.mounted);
  j.until(s => s.speeder.x < 9000, { x: -1, y: -1 }, 1200);
  j.until(s => s.speeder.x === 620, { x: -1, y: 1 }, 1200);
  assert.equal(j.tick(interact).speeder.dock, 'city');
  assert.equal(j.tick(cargo).speeder.cargo, null);
  assert(j.state.speeder.recordReturned);
  const completed = structuredClone(j.state.speeder);
  assert.deepEqual(j.tick(cargo).speeder, completed);
  j.reload();
  j.walkTo({ x: 360, y: 1500 });
  assert.deepEqual(j.state.routeVisited, [6, 5, 4, 3, 2, 1, 0]);
  assert.equal(j.tick(interact).status, 'at-city');
  assert.deepEqual(j.state.eventReceipts, [], 'Transport does not grant field rewards');
});

test('A legacy marsh route remains usable. Corrupt and transplanted vehicles are refused', () => {
  const state = marshes(), { speeder, ...legacy } = state;
  const restored = normalize(legacy);
  assert(restored);
  assert.equal(restored.actor.x, state.actor.x);
  assert.equal(restored.speeder.x, speeder.x);
  assert.equal(normalize({ ...create('ash-marches'), speeder }), null);
  for (const bad of [{ x: NaN }, { y: 5000 }, { speed: Infinity }, { mounted: true }, { cargo: 'trophy' }, { dock: 'village' }]) {
    assert.equal(normalize({ ...state, speeder: { ...speeder, ...bad } }), null, JSON.stringify(bad));
  }
});

test('A parked Speeder stays where it was left, including cargo, across visits and portable saves', () => {
  const j = journey();
  j.train();
  const parkedSpeeder = j.tick(interact).speeder;
  assert.equal(parkedSpeeder.dock, null);
  assert.equal(parkedSpeeder.cargo, 'sensor');
  j.walkTo({ x: 360, y: 1500 });
  assert.equal(j.tick(interact).status, 'at-city');
  const saved = { ...defaultSave(), parkedSpeeder };
  const restored = parseSaveImport(exportSave(saved)).save;
  assert.deepEqual(restored.parkedSpeeder, parkedSpeeder);
  const next = create('luminous-marshes', 'another-visit', false, undefined, restored.parkedSpeeder);
  assert.deepEqual(next.speeder, parkedSpeeder);
  assert.notEqual(next.speeder, restored.parkedSpeeder);
  assert.equal(next.actor.x, 360);
  assert.equal(next.walked, 0);
  assert.equal(next.tick, 0);
  const duplicate = { ...saved, homeworldRegionV68: next };
  assert.equal(parseSaveImport(JSON.stringify(duplicate)).failure, 'invalid-save');
  const occupied = { ...saved, parkedSpeeder: { ...parkedSpeeder, mounted: true } };
  assert.equal(parseSaveImport(JSON.stringify(occupied)).failure, 'invalid-save');
});

test('Vehicle movement cannot enlarge the walking budget or permit a mounted teleport', () => {
  const j = journey();
  j.train();
  j.until(s => s.speeder.x > 7000, { x: 1, y: 1 }, 950);
  const a = j.state, b = structuredClone(j.tick({ x: 1 }));
  b.speeder.x += 500;
  b.actor.x += 500;
  assert.equal(canAdvance(a, b), false);
  assert.equal(normalize({ ...a, actor: { ...a.actor, x: a.actor.x + 5 } }), null);
  assert.equal(canAdvance(a, { ...a, tick: a.tick + 1, speeder: { ...a.speeder, cargo: null } }), false);
  const pedestrian = marshes();
  assert.equal(canAdvance(pedestrian, { ...pedestrian, tick: 1, walked: 12, actor: { ...pedestrian.actor, x: 372 } }), false);
});

test('Campaigns written before the Speeder load whole at every supported version, without a schema bump', () => {
  const { parkedSpeeder, ...current } = defaultSave('2026-01-02T03:04:05.000Z');
  assert.equal(parkedSpeeder, null);
  current.profile = { ...current.profile, honor: 137 };
  const { appearanceIdentityV3, ...v13 } = { ...current, version: 13 };
  assert(appearanceIdentityV3);
  for (const legacy of [current, v13]) {
    const parsed = parseSaveImport(JSON.stringify(legacy));
    assert.equal(parsed.failure, null);
    assert.equal(parsed.save.version, SAVE_VERSION);
    assert.equal(parsed.save.parkedSpeeder, null);
    assert.equal(parsed.save.profile.honor, 137);
    for (const key of Object.keys(legacy)) assert(key in parsed.save, key);
    // The added field is stable: a second pass writes the same bytes.
    assert.equal(JSON.stringify(parseSaveImport(JSON.stringify(parsed.save)).save), JSON.stringify(parsed.save));
  }
  // A hull parked by a V13 build of the Speeder survives the V14 migration.
  const j = journey();
  j.train();
  const hull = j.tick(interact).speeder;
  assert.deepEqual(parseSaveImport(JSON.stringify({ ...v13, parkedSpeeder: hull })).save.parkedSpeeder, hull);
});

test('A marsh journey checkpointed before the Speeder resumes in place and can still be completed', () => {
  const { speeder, speederStartDistance, ...legacy } = marshes();
  assert.equal(speederStartDistance, speeder.distance);
  const parsed = parseSaveImport(JSON.stringify({ ...defaultSave(), homeworldRegionV68: legacy }));
  assert.equal(parsed.failure, null);
  const resumed = parsed.save.homeworldRegionV68;
  assert.deepEqual(resumed.actor, legacy.actor);
  assert.deepEqual(resumed.speeder, speeder);
  assert(canAdvance(legacy, step(resumed, { x: 1 })));
});

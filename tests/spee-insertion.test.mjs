import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: `
      export * from './app/game/spee/simulation';
      export { createSpeeStore } from './app/game/spee/storage';
      export { createTerrain } from './app/game/spee/terrainModel';
      export { OSM_SITES } from './app/game/spee/geo';
    `,
    resolveDir: fileURLToPath(new URL('../', import.meta.url)),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const {
  act, canInteract, createSpeeState, createSpeeStore, createTerrain, isSpeeState,
  neutral, OSM_SITES, rescueBlock, scanReady, SOCKET, step,
} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const still = neutral();

// Drive a continuous flight and a reloaded one with identical 60 Hz inputs.
// Only the two mission options are configured outside of the controls.
function mission(site, mode, m) {
  const store = createSpeeStore('insertion');
  const s = { ...createSpeeState(), siteId: site.id, insertion: mode };
  const manifest = structuredClone(s.manifest);
  let resumed = structuredClone(s);

  function check(phase) {
    assert.equal(s.phase, phase, site.id + ' ' + mode + ' at t=' + s.time + ', actual ' + s.phase + ', expected ' + phase);
    assert.deepEqual(resumed, s);
    assert.deepEqual(s.manifest, manifest);
  }
  function press(action, phase) {
    act(s, action, m);
    act(resumed, action, m);
    check(phase);
  }
  function run(ticks, controls = still) {
    for (let i = 0; i < ticks; i++) {
      step(s, controls, m);
      step(resumed, controls, m);
    }
  }
  function next(phase) {
    const before = s.phase;
    let speed = s.vertical;
    for (let i = 0; i < 5400 && s.phase === before; i++) {
      speed = s.vertical;
      run(1);
    }
    check(phase);
    return speed;
  }
  async function reload() {
    const text = await store.exportSave(resumed);
    resumed = (await store.previewImport(text)).state;
    store.cancelImport();
    check(s.phase);
  }
  function walk(goal, stop) {
    for (let n = 0; n < 800 && distance(s.player, goal) > stop; n++) {
      const dx = goal.x - s.player.x, dz = goal.z - s.player.z;
      const d = Math.hypot(dx, dz), a = s.yaw;
      run(1, { ...still, forward: (dx * Math.sin(a) - dz * Math.cos(a)) / d,
        right: (dx * Math.cos(a) + dz * Math.sin(a)) / d });
    }
    run(30);
    assert(distance(s.player, goal) <= stop, 'Blocked walking to ' + JSON.stringify(goal));
    assert.equal(s.vertical, 0);
    check('foot');
  }
  function launch() {
    run(240, { ...still, forward: 1 });
    press('interact', 'cockpit');
    press('interact', 'orbit');
    assert.equal(s.ship.y, s.orbitHeight);
    press('interact', 'descent');
  }
  function finish(observed) {
    next('orbit');
    press('interact', 'docking');
    next('hangar');
    assert.equal(s.observed, observed);
    assert.deepEqual(s.reports, []);
    run(220, { ...still, forward: 1 });
    press('interact', 'hangar');
    press('interact', 'hangar');
    assert.deepEqual(s.reports, [site.id + (observed ? '/survey' : '/withdraw')]);
    assert(!s.visited && !s.observed && isSpeeState(s));
  }
  return { s, check, press, run, next, reload, walk, launch, finish };
}

for (const site of OSM_SITES) {
  const m = createTerrain(site);
  for (const mode of ['ship', 'pod', 'drop']) {
    test(site.id + ' · ' + mode + ' · airborne resume, touchdown, beacon survey and return', async t => {
      const { s, press, run, next, reload, walk, launch, finish } = mission(site, mode, m);
      launch();
      run(120);
      assert(s.ship.y < s.orbitHeight && s.vertical < 0);
      await reload();
      let impact;
      if (mode === 'ship') {
        next('flight');
        assert.equal(m.landing(s.ship.x, s.ship.z), null);
        press('interact', 'landing');
        run(45);
        press('back', 'flight');
        assert(!s.visited);
        press('interact', 'landing');
        impact = next('landed');
        assert.equal(s.ship.y, m.height(s.ship.x, s.ship.z));
        press('interact', 'disembark');
        next('foot');
      } else {
        next('release');
        assert.equal(m.landing(s.zone.x, s.zone.z), null);
        assert(Math.abs(s.ship.z + SOCKET - s.zone.z) < 1e-8);
        press('interact', 'fall');
        const release = s.player.y;
        run(30);
        assert(s.player.y < release && s.player.y > s.zone.y && s.vertical < 0);
        await reload();
        impact = next(mode === 'pod' ? 'opening' : 'foot');
        assert.equal(s.player.y, m.height(s.zone.x, s.zone.z));
        assert.equal(s.vertical, 0);
        if (mode === 'pod') { next('disembark'); next('foot'); }
      }
      t.diagnostic('Last descending speed before contact ' + impact.toFixed(2) + ' m/s');
      assert(impact <= 0 && impact > -2);
      assert(Math.abs(s.player.y - m.floor(s.player.x, s.player.z)) < 1e-8);
      assert(s.visited && !s.observed && !m.blocked(s.player.x, s.player.z, s.player.y));
      await reload();
      const exit = { ...s.player };
      walk(m.animal(s.time), 19);
      assert(scanReady(s, m), 'Beacon in range and visible');
      press('interact', 'foot');
      assert(s.observed && s.surveyedAt === s.physical);
      assert.deepEqual(s.reports, []);
      walk(exit, .08);
      assert(canInteract(s, m));
      if (mode === 'ship') {
        assert(rescueBlock(s, m));
        press('recall', 'foot');
        press('interact', 'board');
        next('landed');
        press('interact', 'ascent');
      } else {
        const parked = { ...s.ship };
        function requestPickup() {
          assert.equal(rescueBlock(s, m), null);
          press('recall', mode === 'pod' ? 'board' : 'recall');
          if (mode === 'pod') next('recall');
        }
        requestPickup();
        run(90);
        assert(s.progress > 0 && s.progress < 1);
        press('back', 'recall');
        await reload();
        next(mode === 'pod' ? 'opening' : 'foot');
        if (mode === 'pod') { next('disembark'); next('foot'); }
        assert.deepEqual(s.ship, parked);
        assert(s.observed && !s.abort);
        requestPickup();
        next('winch');
        assert(Math.abs(s.ship.z + SOCKET - s.zone.z) < 1e-8);
        run(240);
        assert(s.player.y > s.zone.y && s.player.y < s.ship.y);
        await reload();
        next('ascent');
      }
      run(90);
      assert(s.ship.y < s.orbitHeight && s.vertical > 0);
      await reload();
      finish(true);
    });

    test(site.id + ' · ' + mode + ' · abort before release and withdraw without a survey', async () => {
      const { s, press, run, next, reload, launch, finish } = mission(site, mode, m);
      launch();
      if (mode === 'ship') run(90);
      else next('release');
      press('back', 'ascent');
      next('orbit');
      assert(!s.visited && !s.observed);
      assert.deepEqual(s.reports, []);
      press('interact', 'descent');
      if (mode === 'ship') {
        next('flight');
        press('interact', 'landing');
        next('landed');
        press('interact', 'disembark');
        next('foot');
        // At Cap-d’Ail the beacon is exactly 23 m from the ramp.
        // The boarding prompt must still take precedence over a survey.
        assert.equal(scanReady(s, m), false);
        press('interact', 'board');
        next('landed');
        press('back', 'ascent');
      } else {
        next('release');
        press('interact', 'fall');
        run(30);
        press('back', 'fall');
        assert(s.abort && !s.visited && s.player.y > s.zone.y);
        await reload();
        next('recall');
        assert(s.visited && !s.observed && s.player.y === s.zone.y);
        next('winch');
        next('ascent');
      }
      finish(false);
    });
  }
}

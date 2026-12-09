import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/hunterDreadsV63'; export * from './app/game/hunterRig';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const fresh = () => ({ angles: Array(7).fill(0), velocities: Array(7).fill(0) });
const root = (x = 0, facing = 1) => ({ x, y: 0, facing });

test('acceleration, braking and landing produce bounded secondary motion', () => {
  const idle = api.stepHunterDreadsV63(fresh(), 1 / 60, 0, 0, root());
  const accelerated = api.stepHunterDreadsV63(idle, 1 / 60, 400, 0, root(6));
  const dragOnly = api.stepHunterDreadsV63(fresh(), 1 / 60, 400, 0);
  assert(accelerated.angles[0] > dragOnly.angles[0], 'acceleration needs an inertial response');
  let running = accelerated;
  for (let tick = 0; tick < 180; tick++) running = api.stepHunterDreadsV63(running, 1 / 60, 400, 0, root(12 + tick * 6));
  const braked = api.stepHunterDreadsV63(running, 1 / 60, 0, 0, root(1092));
  assert(braked.velocities[0] < -.2, 'braking should retain forward inertia');
  const falling = api.stepHunterDreadsV63(fresh(), 1 / 60, 0, 700, root());
  const landed = api.stepHunterDreadsV63(falling, 1 / 60, 0, 0, root());
  assert(landed.velocities[0] < falling.velocities[0], 'landing must dissipate the previous fall');
  for (let tick = 0; tick < 360; tick++) running = api.stepHunterDreadsV63(running, 1 / 60, 0, 0, root(1092));
  assert(running.angles.every(angle => Math.abs(angle) < .001));
});

test('pause is exact, stationary turns have no fictitious impulse, and teleports clear history', () => {
  const motion = api.stepHunterDreadsV63(fresh(), 1 / 60, 0, 0, root());
  assert.strictEqual(api.stepHunterDreadsV63(motion, 0, 400, 900, root(2000)), motion);
  const turned = api.stepHunterDreadsV63(motion, 1 / 60, 0, 0, root(0, -1));
  assert(turned.angles.every(angle => angle === 0));
  const moved = api.stepHunterDreadsV63(motion, 1 / 60, 400, 0, root(5));
  const teleported = api.stepHunterDreadsV63(moved, 1 / 60, 0, 0, root(2000));
  assert.deepEqual(teleported.angles, Array(7).fill(0));
  assert.deepEqual(teleported.velocities, Array(7).fill(0));
  assert.equal(teleported.drive.x, 2000);
  const next = api.stepHunterDreadsV63(teleported, 1 / 60, 0, 0, root(2000));
  assert.deepEqual(next.angles, teleported.angles);
  assert.deepEqual(api.stepHunterDreadsV63(moved, 1 / 60, 0, 0, { ...root(), reset: true }).angles, Array(7).fill(0));
  assert.deepEqual(api.stepHunterDreadsV63(moved, 5, 0, 0, root()).angles, Array(7).fill(0));
});

test('drive impulses remain identical at 30, 60 and 120 active ticks per second', () => {
  const simulate = fps => {
    let motion = fresh(), x = 0;
    for (let tick = 0; tick < fps * 3; tick++) {
      const speed = tick < fps ? 0 : tick < fps * 2 ? 400 : 0;
      x += speed / fps;
      motion = api.stepHunterDreadsV63(motion, 1 / fps, speed, 0, root(x));
    }
    return motion;
  };
  const reference = simulate(120);
  for (const fps of [30, 60]) {
    const motion = simulate(fps);
    motion.angles.forEach((angle, i) => assert(Math.abs(angle - reference.angles[i]) < 1e-8));
    motion.velocities.forEach((velocity, i) => assert(Math.abs(velocity - reference.velocities[i]) < 1e-8));
  }
});

test('invalid cosmetic history never detaches roots, penetrates the body or changes the input arrays', () => {
  const damaged = { angles: [Infinity, NaN, 99], velocities: [NaN, -Infinity, 90], drive: { x: Infinity, y: 0, speed: NaN, verticalSpeed: 0, facing: 1 } };
  const original = structuredClone(damaged);
  const motion = api.stepHunterDreadsV63(damaged, 1 / 30, 400, 700, root(5));
  assert.deepEqual(damaged, original);
  assert(motion.angles.every(angle => Number.isFinite(angle) && angle >= -.25 && angle <= .55));
  assert(motion.velocities.every(velocity => Number.isFinite(velocity) && Math.abs(velocity) <= 3));
  for (const facing of [-1, 1]) for (const pose of ['idle', 'run', 'jump', 'fall', 'extract']) {
    const frame = api.solveHunterRig({ pose, facing, phase: .4, speed: 400, verticalVelocity: 700 });
    for (const layer of api.solveHunterDreadsV63(frame, 'classic', 'classic', 'reference', motion.angles)) {
      const attachment = api.transformPoint(layer.matrix, api.HUNTER_DREAD_SOURCE_ROOT);
      assert(Math.hypot(attachment.x - layer.root.x, attachment.y - layer.root.y) < 1e-8);
      assert.equal(layer.collisions, 0);
    }
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three';

const { outputFiles } = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
    export { Deployment } from './app/game/spee/Deployment';
    export { createShip, createHunter, animateHunter, showSamples, setShipFlying } from './app/game/spee/models';
  ` },
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const { Deployment, createHunter, animateHunter, createShip, showSamples, setShipFlying } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));

function setup(t) {
  const scene = new Scene();
  const deployment = new Deployment(scene);
  const object = name => scene.getObjectByName(name);
  t.after(() => deployment.dispose());
  return { scene, deployment, object };
}

test('the pressurised pod clears the same +Z corridor on opening and seals it on return', t => {
  const { scene, deployment, object } = setup(t);
  const position = new Vector3(12, 4, -2);
  const pod = object('drop-pod');
  const ray = new Raycaster();
  for (const open of [0, .5, 1, .5, 0]) {
    deployment.update({ time: 12, pod: { position, open, thrust: 0 } });
    scene.updateMatrixWorld(true);
    assert.deepEqual(pod.position.toArray(), position.toArray());
    const bounds = new Box3().setFromObject(pod, true);
    assert.ok(bounds.min.y >= position.y - .001 && bounds.max.y < position.y + 3.76);
    const a = object('pod-door--1').rotation.y, b = object('pod-door-1').rotation.y;
    assert.equal(a + b, 0);
    if (open === .5) { assert.ok(b > .4 && b < .8); continue; }
    for (const y of [.5, 1.65, 2.4]) for (const x of [-.35, 0, .35]) {
      ray.set(new Vector3(x, y, .08).add(position), new Vector3(0, 0, 1));
      assert.equal(ray.intersectObject(pod, true).length > 0, !open, 'sill-to-shoulder passage');
    }
  }
});

test('fall, braking and harness pickup preserve the supplied actor and reset to a walking gait', t => {
  const { scene, deployment, object } = setup(t);
  const model = createHunter();
  scene.add(model);
  model.position.set(1, 20000, 2);
  const hunter = { model, pose: 'fall', thrust: 0, velocity: { x: 0, y: -64, z: 0 } };
  deployment.update({ time: 2, hunter });
  assert.equal(model.children[0].rotation.x < -1, true);
  assert.deepEqual(model.position.toArray(), [1, 20000, 2]);
  assert.ok(object('shoulder1').rotation.z > 1);
  assert.equal(object('exhaust').count, 2);
  assert.equal(object('surface-dust').visible, false);

  model.position.y = .3;
  hunter.pose = 'brake';
  hunter.thrust = 1;
  hunter.velocity.y = -1;
  deployment.update({ time: 4, hunter, dust: { x: 1, y: 0, z: 2 } });
  assert.equal(object('exhaust').count, 4);
  const cloud = object('surface-dust');
  assert.ok(cloud.visible);
  const particles = cloud.geometry.getAttribute('position');
  for (let i = 0; i < particles.count; i++) assert.ok(particles.getY(i) > 0);
  const sample = particles.array.slice();
  deployment.update({ time: 7 });
  assert.equal(cloud.visible, false);
  deployment.update({ time: 4, hunter, dust: { x: 1, y: 0, z: 2 } });
  assert.deepEqual(particles.array, sample);

  deployment.update({ time: 8, hunter: { model, pose: 'lift', thrust: 0 } });
  animateHunter(model, 8, true, false);
  assert.equal(object('hip1').rotation.z, 0);
  assert.equal(object('shoulder1').rotation.z, .124);
  animateHunter(model, 9, true, true);
  deployment.update({ time: 9, hunter: { model, pose: 'walk', thrust: 0 } });
  assert.equal(object('descent-harness').visible, false);
});

test('hoist spans both physical endpoints at arbitrary heading and releases only its own resources', t => {
  const { scene, deployment, object } = setup(t);
  const model = createShip();
  scene.add(model);
  model.position.set(-5, 14, 7);
  model.rotation.y = .75;
  const ship = { model, thrust: .4 };
  const top = model.localToWorld(new Vector3(0, 1, 4.45));
  const beacon = { x: 5, y: 0, z: 4 };
  const cable = object('winch-cable');
  for (const hook of [new Vector3(3, 1.59, 2), new Vector3(2, 8, 3), top]) {
    deployment.update({ time: 10, hook, ship, beacon });
    assert.ok(cable.localToWorld(new Vector3(0,.5,0)).distanceTo(top) < 1e-6);
    assert.ok(cable.localToWorld(new Vector3(0,-.5,0)).distanceTo(hook) < 1e-6);
    assert.equal(cable.visible, hook !== top);
  }
  assert.ok(object('recall-beacon').visible);
  const hunter = { model: createHunter(), pose: 'lift', thrust: 0 };
  hunter.model.position.copy(beacon);
  deployment.update({ time: 10, hunter, beacon });
  assert.ok(object('recall-beacon').scale.y < .1);
  hunter.model.position.y += 1.2;
  deployment.update({ time: 10.1, hunter, beacon });
  assert.equal(object('recall-beacon').scale.y, 1);
  deployment.hide();
  assert.equal(object('deployment').visible, false);
  deployment.update({ time: 11 });
  assert.equal(object('recall-beacon').visible, false);
  assert.equal(object('winch-hook').visible, false);
  const disposed = [];
  for (const resource of [cable.geometry, cable.material, object('exhaust'), object('surface-dust').geometry]) {
    resource.addEventListener('dispose', () => disposed.push(resource));
  }
  deployment.dispose();
  assert.equal(disposed.length, 4);
  assert.deepEqual(scene.children, [model]);
});

test('the pressure suit retains the gait, clears the hatch and displays the saved sample count', t => {
  const { scene, deployment, object } = setup(t);
  const actor = createHunter(true);
  scene.add(actor);
  actor.position.y = .23;
  for (const count of [2,3,0,1]) {
    showSamples(actor, count);
    for (let i=0; i<3; i++) assert.equal(object('eva-sample-' + i).visible, i < count);
    animateHunter(actor, count, true, false);
    const bounds = new Box3().setFromObject(actor, true);
    assert.ok(bounds.max.y < 2.98 && bounds.max.x < .76 && bounds.min.x > -.76);
  }
  const ship = createShip();
  setShipFlying(ship, true, false, false);
  assert.equal(ship.getObjectByName('in-flight').visible, false);
  assert.equal(ship.getObjectByName('landing-gear').visible, false);
  deployment.update({ time: 3, hunter: { model: actor, thrust: 0, pose: 'lift' } });
  assert.ok(object('descent-harness').visible);
  assert.equal(createHunter().getObjectByName('eva-sample-0'), undefined);
});

test('vacuum removes wakes, preserves powered exhaust and accelerates grains at local gravity', t => {
  const { deployment, object } = setup(t);
  const origin = { x: 0, y: 0, z: 0 };
  const pod = { position: { x: 0, y: .9, z: 0 }, open: 0, thrust: 0, velocity: { x: 0, y: -102, z: 0 } };
  const environment = { vacuum: true, gravity: 1.62, density: 0, ground: '#888887' };
  const frame = { time: 0, dust: origin, pod, environment };
  const jets = object('exhaust'), cloud = object('surface-dust');
  deployment.update(frame);
  assert.equal(jets.count, 0);
  pod.thrust = -1;
  deployment.update(frame);
  assert.equal(jets.count, 8);
  const matrix = new Matrix4();
  jets.getMatrixAt(0,matrix);
  assert.ok(matrix.elements[5] > 0);
  assert.equal(cloud.visible, false);
  pod.thrust = 1;
  for (const gravity of [.006,1.62,3.72]) {
    environment.gravity = gravity;
    const y = [];
    for (const time of [0,.1,.2]) {
      deployment.update({ ...frame, time });
      assert.equal(jets.count, 8);
      jets.getMatrixAt(0,matrix);
      assert.ok(matrix.elements[5] < 0);
      assert.equal(cloud.material.uniforms.grains.value, 1);
      const positions = cloud.geometry.getAttribute('position');
      y.push(positions.getY(0));
      for (let i=0; i<positions.count; i++) assert.ok(positions.getY(i) >= 0 && positions.getY(i) <= 4.031);
    }
    assert.ok(Math.abs((y[2]-2*y[1]+y[0])/.01 + gravity) < .0001);
  }
  deployment.update({ time: 1, dust: origin, pod });
  assert.equal(jets.count, 12);
  assert.equal(cloud.material.uniforms.grains.value, 0);
});

test('WebGL draws a stationary pod, retrobraking, wake particles and a cable in a single session',
  { skip: !process.env.SPEE_QA_CHROMIUM_PATH && 'Set SPEE_QA_CHROMIUM_PATH for a browser render.' }, async t => {
    const { chromium } = await import('playwright-core');
    const browser = await chromium.launch({ executablePath: process.env.SPEE_QA_CHROMIUM_PATH,
      args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'] });
    t.after(() => browser.close());
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    const script = await build({
      stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
        export { Deployment } from './app/game/spee/Deployment';
        export { createShip, createHunter } from './app/game/spee/models';
        export { Scene, HemisphereLight, PerspectiveCamera, WebGLRenderer } from 'three';
      ` },
      bundle: true, write: false, format: 'iife', globalName: 'rig', platform: 'browser',
    });
    await page.addScriptTag({ content: script.outputFiles[0].text });
    const report = await page.evaluate(() => {
      const renderer = new rig.WebGLRenderer();
      renderer.setSize(240, 180);
      const scene = new rig.Scene();
      const deployment = new rig.Deployment(scene);
      const camera = new rig.PerspectiveCamera(54, 4/3, .035, 150);
      scene.add(new rig.HemisphereLight(0xfffdfe, 0x9b8391, 2));
      const hunter = rig.createHunter(), ship = rig.createShip();
      const gl = renderer.getContext();
      const pixels = new Uint8Array(240 * 180 * 4);
      const results = [];
      const draw = (frame, altitude, z) => {
        deployment.update(frame);
        camera.position.set(1, altitude + 1, z);
        camera.lookAt(0, altitude, 0);
        renderer.render(scene, camera);
        gl.readPixels(0, 0, 240, 180, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let covered = 0;
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i+2] > 4) covered++;
        results.push({ error: gl.getError(), covered, points: renderer.info.render.points });
      };
      const ground = { x: 0, y: 0, z: 0 };
      draw({ time: 0, pod: { position: ground, open: 0, thrust: 0 } }, 1.8, 6);
      draw({ time: 1, pod: { position: ground, open: 1, thrust: 0 } }, 1.8, 6);
      scene.add(hunter);
      hunter.position.y = .3;
      draw({ time: 2, hunter: { model: hunter, pose: 'brake', thrust: 1 }, dust: ground }, 1, 4);
      scene.add(ship);
      ship.position.set(0, 6, -4.09);
      draw({ time: 3, hunter: { model: hunter, pose: 'lift', thrust: 0 },
        ship: { model: ship, thrust: .4 }, hook: { x: 0, y: 1.89, z: .36 }, beacon: ground }, 4, 14);
      deployment.dispose();
      renderer.dispose();
      return results;
    });
    assert.deepEqual(errors, []);
    assert.ok(report.every(r => r.error === 0 && r.covered > 150));
    assert.notEqual(report[0].covered, report[1].covered);
    assert.ok(report[2].points > 0);
  });

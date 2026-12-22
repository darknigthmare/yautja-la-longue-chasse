import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = new URL('../', import.meta.url);

test('SPEE · the planetary pictures match the pinned NASA files', () => {
  const folder = new URL('public/game/spee/solar/', root);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', folder)));
  assert.match(manifest.revision, /^[a-f0-9]{40}$/);
  assert.equal(manifest.sources.length, 27);
  for (const { file, path, sha256, attribution } of manifest.sources) {
    const bytes = readFileSync(new URL(file, folder));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256);
    assert.ok(path && attribution.includes('NASA'));
  }
});

test('SPEE · demonstration orbits keep their radii, planes and periods', async () => {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('app/game/spee/solarFleet.ts',root))],
    bundle:true, format:'esm', platform:'node', write:false,
  });
  const { FLEET, earthTrack } = await import('data:text/javascript;base64,'+
    Buffer.from(outputFiles[0].text).toString('base64'));
  const tracks = FLEET.map(earthTrack);
  assert.deepEqual(tracks.map(track => track.radius - 6_378_137), [420_000,408_000,35_786_000]);
  const [station,ship,relay] = tracks;
  assert.ok(station.period > ship.period && station.period < 5_600);
  assert.equal(relay.period,86_164.0905);
  for (const track of tracks) {
    track.update(2_451_545);
    const first = track.offset.clone();
    assert.ok(Math.abs(first.length()-track.radius)<1e-6);
    track.update(2_451_545+track.period/86400);
    assert.ok(first.distanceTo(track.offset)<.2);
  }
  const angle = station.plane.clone().invert().multiply(relay.plane);
  const normal = station.offset.clone().set(0,0,1).applyQuaternion(angle);
  assert.ok(Math.abs(Math.acos(normal.z)*180/Math.PI-51.64)<1e-8);
});

const executablePath = [process.env.SPEE_QA_CHROMIUM_PATH, chromium.executablePath()]
  .find(path => path && existsSync(path));

test('SPEE · 3D solar map, picking, physical radii, resize and disposal',
  { skip: !executablePath && 'Set SPEE_QA_CHROMIUM_PATH for the WebGL proof.' }, async t => {
    const bundle = await build({
      stdin: { resolveDir: fileURLToPath(root), contents: `
        import * as T from 'three';
        import { SolarView } from './app/game/spee/SolarView';
        import { position, BODIES } from './app/game/spee/solar';
        const jd = 2461395.5;
        const renderer = new T.WebGLRenderer();
        document.body.appendChild(renderer.domElement);
        renderer.domElement.style.touchAction = 'none';
        const solar = new SolarView(renderer, id => window.picked = id);
        let scene, camera, passes=0;
        const draw = renderer.render.bind(renderer);
        renderer.render = (graph, view) => {
          scene = graph; camera = view;
          passes++;
          draw(scene, camera);
        };
        function resize() {
          renderer.setSize(innerWidth, innerHeight);
          solar.render(.1, jd);
        }
        // Project the unmodified ephemeris independently of the marker hit boxes.
        function point(id) {
          const p = new T.Vector3().copy(position(id, jd)).divideScalar(solar.distance).project(camera);
          return { x: (1 + p.x) * innerWidth / 2, y: (1 - p.y) * innerHeight / 2 };
        }
        function survey() {
          const results = [];
          for (const body of BODIES) {
            solar.focus(body.id);
            for (let i = 0; i < 6; i++) solar.render(.1, jd);
            const sphere = scene.children.find(obj => obj.visible && obj.geometry?.type === 'SphereGeometry'
              && obj.position.lengthSq() < 1e-16);
            results.push([body.id, solar.inspecting, solar.target, sphere?.scale.x * solar.distance / body.radius]);
          }
          return results;
        }
        Object.assign(window, { solar, renderer, point, resize, survey, jd, passes:()=>passes });
        resize();
      ` },
      bundle: true, write: false, format: 'iife', platform: 'browser',
    });
    const browser = await chromium.launch({
      executablePath, args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'],
    });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', m => {
      if (/THREE\.WebGLProgram|GL_INVALID|WebGL: INVALID|Error creating WebGL context/i.test(m.text())) errors.push(m.text());
    });
    await page.route('https://spee.test/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (/^\/game\/spee\/(earth|solar)\//.test(path)) {
        return route.fulfill({ path: fileURLToPath(new URL('public'+path, root)) });
      }
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>' });
    });
    await page.goto('https://spee.test/');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const additional = await page.evaluate(() => {
      solar.render(.016,jd);
      const before=passes();
      for (let frame=0; frame<60; frame++) solar.render(.016,jd);
      return passes()-before;
    });
    assert.equal(additional,0);
    const saturn = await page.evaluate(() => point('saturn'));
    await page.mouse.click(saturn.x, saturn.y);
    assert.equal(await page.evaluate(() => window.picked), 'saturn');
    await page.setViewportSize({ width: 390, height: 549 });
    const uranus = await page.evaluate(() => {
      solar.home();
      resize();
      return point('uranus');
    });
    await page.touchscreen.tap(uranus.x, uranus.y);
    assert.equal(await page.evaluate(() => window.picked), 'uranus');
    await page.setViewportSize({ width: 300, height: 200 });
    await page.evaluate(() => resize());
    const results = await page.evaluate(() => survey());
    assert.ok(results.length >= 35);
    for (const [id, inspecting, target, ratio] of results) {
      assert.equal(inspecting, true, id);
      assert.equal(target, id);
      assert.ok(Math.abs(ratio - 1) < 1e-12, id);
    }
    const before = await page.evaluate(() => solar.distance);
    const after = await page.evaluate(() => {
      solar.zoom(1.7);
      solar.rotate(.2,-.42);
      solar.render(.1,jd);
      return solar.distance;
    });
    assert.ok(after > before);
    const fleet = await page.evaluate(() => {
      return ['station','clan-ship','geo-relay'].map(id => {
        solar.focus(id);
        solar.render(.016,jd);
        return [solar.target,solar.orbiter,solar.distance,renderer.info.memory.textures];
      });
    });
    for (const [target,name,range,textures] of fleet) {
      assert.equal(target,'earth');
      assert.ok(name.includes('km'));
      assert.ok(range > 0 && range < 2_000);
      assert.ok(textures<=7);
    }
    assert.deepEqual(await page.evaluate(() => {
      solar.dispose();
      return renderer.info.memory;
    }), { geometries: 0, textures: 0 });
    assert.deepEqual(errors, []);
  });

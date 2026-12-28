import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

test('one WebGL context spans lunar approach, EVA sampling, retrieval and a normal hangar',
  { skip: !process.env.SPEE_QA_CHROMIUM_PATH && 'Set SPEE_QA_CHROMIUM_PATH for a browser render.' }, async t => {
    const { chromium } = await import('playwright-core');
    const browser = await chromium.launch({ executablePath: process.env.SPEE_QA_CHROMIUM_PATH,
      args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'] });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route('https://spee.test/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.startsWith('/game/spee/')) {
        return route.fulfill({ path: fileURLToPath(new URL('../public' + path, import.meta.url)) });
      }
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><canvas style="width:320px;height:180px"></canvas>' });
    });
    await page.goto('https://spee.test/');
    const bundle = await build({
      stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
        export { World } from './app/game/spee/World';
        export { WORLD_SITES } from './app/game/spee/worlds';
        export { chooseSite, createSpeeState, act, approachHeight, step, neutral } from './app/game/spee/simulation';
      ` },
      bundle: true, write: false, format: 'iife', globalName: 'spee', platform: 'browser',
    });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const result = await page.evaluate(() => {
      const { World, WORLD_SITES, chooseSite, createSpeeState, act, approachHeight, step, neutral } = window.spee;
      const s = createSpeeState();
      s.insertion = 'pod';
      chooseSite(s, WORLD_SITES.find(site => site.bodyId === 'moon'));
      const w = new World(document.querySelector('canvas'), s, () => {});
      const gl = w.renderer.getContext(), render = w.renderer.render.bind(w.renderer);
      let scene;
      w.renderer.render = (graph, camera) => {
        if (graph.isScene) scene = graph;
        render(graph, camera);
      };
      const draw = () => {
        w.render(s, false, 1/60, false);
        if (gl.getError() || gl.isContextLost()) throw new Error('WebGL ' + s.phase);
      };
      const run = (end, control = neutral()) => {
        for (let i=0; i<12000; i++) {
          if (end()) return;
          w.prepare(s);
          step(s, control, w.ground);
        }
        throw new Error('Unfinished phase ' + JSON.stringify({ phase: s.phase, progress: s.progress,
          ship: s.ship, zone: s.zone, origin: s.origin, ceiling: s.ceiling }));
      };
      const press = (action = 'interact') => act(s, action, w.ground);
      run(() => s.player.z < 1.6, { ...neutral(), forward: 1 });
      press(); press();
      run(() => s.phase === 'transfer');
      run(() => s.phase === 'descent');
      const threshold = approachHeight('moon');
      run(() => s.ship.y < threshold*1.14);
      draw();
      const overhead = w.other.altitude;
      run(() => s.ship.y < threshold*.89);
      draw();
      const blend = w.other.altitude;
      run(() => s.phase === 'release');
      draw();
      const pod = scene.getObjectByName('drop-pod').visible;
      press();
      press('view');
      run(() => s.vertical < -40);
      draw();
      if(!w.firstPerson||!scene.getObjectByName('pod-viewport')?.material.transparent)
        throw new Error('Capsule viewport missing');
      const altitude=s.player.y;
      run(() => s.vertical >= -12.1,{...neutral(),lift:1});
      if(s.player.y>=altitude||s.vertical>0||s.phase!=='fall')throw new Error('Pod brake');
      press('view');draw();
      if(w.firstPerson)throw new Error('External view');
      run(() => s.phase === 'foot');
      const guide = () => { press('guide'); run(() => !s.auto && !s.vertical); };
      guide();
      draw();
      const suit = scene.getObjectByName('eva-scout');
      const lamp = scene.getObjectByProperty('isSpotLight',true);
      const external = suit.visible && lamp.visible && !w.firstPerson;
      press('view');
      draw();
      const internal = !suit.visible && lamp.visible && w.firstPerson;
      press('cloak');
      draw();
      const concealed = !lamp.visible;
      press('cloak');
      press('view');
      press();
      guide(); press();
      guide(); press();
      draw();
      const complete = !scene.getObjectByName('active-sample').visible &&
        [0,1,2].every(i => suit.getObjectByName('eva-sample-' + i).visible);
      guide(); press();
      run(() => s.phase === 'winch' && s.progress > .55);
      draw();
      const cable = scene.getObjectByName('winch-cable').visible;
      run(() => s.phase === 'orbit');
      press();
      run(() => s.phase === 'hangar');
      draw();
      // Aboard, the world lets go of the ground gear: gone counts as hidden.
      const hangar = !lamp.visible && !suit.visible && !scene.getObjectByName('deployment')?.visible;
      w.dispose();
      return { approach: overhead > threshold && blend < threshold,
        pod, external, internal, concealed, complete, cable, hangar, released: gl.isContextLost() };
    });
    assert.deepEqual(errors, []);
    for (const [phase, ok] of Object.entries(result)) assert.ok(ok, phase);
  });

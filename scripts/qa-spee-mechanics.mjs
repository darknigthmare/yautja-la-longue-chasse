/** Successive pictures of the mechanisms of a hunter: a row per weapon, a column per instant, shut then open.
 * Usage: SPEE_QA_CHROMIUM_PATH=… SPEE_QA_CAPTURE=<dir> node scripts/qa-spee-mechanics.mjs <name> <kind/id,…>
 * kinds: wrist (on the forearm), shaft, star, mask (its hoses, then the plate). */
import {mkdir} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const [name = 'mecanismes', list = 'wrist/serrated,wrist/serpent,shaft/bronze-spear,shaft/silver-spear,star/six-shuriken,star/twin-shuriken'] = process.argv.slice(2), output = resolve(process.env.SPEE_QA_CAPTURE || 'work/spee-mechanics');
await mkdir(output, {recursive: true});
const {outputFiles} = await build({bundle: true, write: false, format: 'iife', target: 'es2022', stdin: {resolveDir: resolve('app/game/spee'), loader: 'ts', contents: `
  import * as T from 'three'; import {extend} from './yautjaMechanics'; import {weaponModel, wristModel} from './ExoArsenalModels'; import {launcherModel} from './ExoLauncherModels'; import {yautja} from './yautjaHunter'; import {Presence} from './yautjaPresence'; import {animateHunter} from './models';
  const renderer = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); document.body.append(renderer.domElement); renderer.setScissorTest(true); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true;
  /** The mask leaves the face: the clock from 0 to 1. */
  const mask = (id: string, row: number, rows: number, w: number, h: number) => {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, w / h, .02, 60), sun = new T.DirectionalLight(0xfff0dc, 3.2), body = yautja(id), act = new Presence(body); scene.background = new T.Color(0x5a646b); sun.position.set(-2.4, 3.4, -2.6); scene.add(sun, new T.HemisphereLight(0xc4d6e6, 0x5b5145, 1.7), body);
    [0, .15, .26, .42, 1].forEach((off, column) => {
      const i = {dt: .03, time: 1 + off * 3, pace: 0, stealth: false, busy: true, posture: undefined, off, leaving: true, wary: false}; for (let n = 0; n < 12; n++) { animateHunter(body, i.time, false, false); act.walk(i); act.act(i); act.mask(i); }
      body.updateMatrixWorld(true); const at = body.getObjectByName('planet-neck')!.getWorldPosition(new T.Vector3()); camera.position.copy(at).add(new T.Vector3(-1.25, .1, -.85)); camera.lookAt(at.x, at.y - .06, at.z); renderer.setViewport(column * w, (rows - 1 - row) * h, w, h); renderer.setScissor(column * w, (rows - 1 - row) * h, w, h); renderer.render(scene, camera);
    });
  };
  (window as any).show = (ids: string[], steps: number[], w: number, h: number) => {
    renderer.setSize(w * steps.length, h * ids.length); document.body.style.margin = '0';
    ids.forEach((name, row) => {
      const [kind, id] = name.split('/'); if (kind === 'mask') return mask(id, row, ids.length, w, h);
      const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, w / h, .02, 60), sun = new T.DirectionalLight(0xfff0dc, 3.2); scene.background = new T.Color(0x8a9399); sun.position.set(-2, 3.4, -2.6); scene.add(sun, new T.HemisphereLight(0xc4d6e6, 0x5b5145, 1.7));
      const g = kind === 'wrist' ? wristModel(id) : kind === 'shaft' ? weaponModel(id) : launcherModel(id);
      if (kind === 'wrist') {
        const body = yautja('jungle'), trunk = body.children[0]; animateHunter(body, 0, false, false); trunk.getObjectByName('shoulder1')!.rotation.set(1.35, 0, .1); trunk.getObjectByName('elbow1')!.rotation.x = .15; trunk.getObjectByName('elbow1')!.add(g);
        g.position.set(.06, -.13, -.1); g.rotation.set(-Math.PI / 2, 0, 0); g.scale.set(1.5, 1.35, 1.22); scene.add(body); body.updateMatrixWorld(true); const at = g.getWorldPosition(new T.Vector3()); camera.position.copy(at).add(new T.Vector3(2.3, .75, -.55)); camera.lookAt(at.x, at.y, at.z - .2);
      } else { scene.add(g); const s = new T.Box3().setFromObject(g).getSize(new T.Vector3()), r = Math.max(s.y, s.z) * (kind === 'star' ? 2.5 : 1.35); camera.position.set(r * .97, r * .2, -r * .12); camera.lookAt(0, 0, kind === 'star' ? 0 : -.05); }
      steps.forEach((k, column) => { extend(g, k); renderer.setViewport(column * w, (ids.length - 1 - row) * h, w, h); renderer.setScissor(column * w, (ids.length - 1 - row) * h, w, h); renderer.render(scene, camera); });
    });
  };`}});
const browser = await chromium.launch({executablePath: process.env.SPEE_QA_CHROMIUM_PATH, args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport: {width: 1700, height: 1000}}), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 900)); });
  await page.setContent('<!doctype html><body></body>'); await page.addScriptTag({content: outputFiles[0].text}); await page.evaluate(ids => window.show(ids, [0, .25, .5, .75, 1], 340, 250), list.split(','));
  if (errors.length) throw new Error(errors.join('\n'));
  await page.locator('canvas').screenshot({path: join(output, name + '.jpg'), type: 'jpeg', quality: 90}); console.log('OK', name);
} finally { await browser.close(); }

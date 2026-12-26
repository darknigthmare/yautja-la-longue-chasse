// Draws the roster sheet of the SPEE hunters from the game's own models: whole body with the mask, then the bare face.
// node scripts/make-spee-hunter-portraits.mjs  →  public/game/spee/hunters/roster.webp
import {mkdir, writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import sharp from 'sharp';

const {chromium} = createRequire(import.meta.url)('playwright');
const CELL = 396, COLUMNS = 6, SCALE = 2;
const {outputFiles} = await build({
  stdin: {resolveDir: process.cwd(), contents: `
    import * as T from 'three';
    import {HUNTERS, unmask, yautja} from './app/game/spee/yautjaHunter';
    import {gape} from './app/game/spee/yautjaHead';
    import {animateHunter} from './app/game/spee/models';
    const size = ${CELL * SCALE}, r = new T.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
    r.setPixelRatio(1); r.setSize(size, size); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.setClearColor(0, 0); r.autoClear = false; r.shadowMap.enabled = true;
    const look = (at, yaw, d, fov, aspect) => { const c = new T.PerspectiveCamera(fov, aspect, .05, 40); c.position.set(at.x + Math.sin(yaw) * d, at.y + .1 * d, at.z - Math.cos(yaw) * d); c.lookAt(at); return c; };
    const card = document.createElement('canvas'), bust = document.createElement('canvas'); card.width = card.height = bust.width = bust.height = size; const a = card.getContext('2d'), c = bust.getContext('2d');
    window.count = HUNTERS.length;
    window.draw = i => {
      const s = new T.Scene(), g = yautja(HUNTERS[i].id), k = new T.DirectionalLight(0xfff0dc, 3.3), b = new T.DirectionalLight(0x86b4ff, 2.6), tall = HUNTERS[i].height, m = tall / 2.2;
      k.position.set(-3, 5, -5); k.castShadow = true; k.shadow.normalBias = .02; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, {left: -2, right: 2, top: 3.4, bottom: -1}); b.position.set(4, 3, 5);
      s.add(new T.HemisphereLight(0xcfe0ff, 0x3a3026, 1.25), k, b, g); animateHunter(g, .3, false, false); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      for (const side of [-1, 1]) g.getObjectByName('shoulder' + side).rotation.z = side * .24;
      // Crests, horns and antlers rise above the body: the frame opens for them.
      s.updateMatrixWorld(true); const crest = new T.Box3(); g.traverse(o => { if (o.name === 'planet-faceplate') crest.expandByObject(o); }); const wide = Math.max(1, crest.max.y / (tall * 1.03));
      r.clear();
      r.setViewport(0, 0, size * .56, size); r.render(s, look(new T.Vector3(0, tall * .5 * wide, 0), -.42, 5.3 * m * wide, 26, .56));
      a.clearRect(0, 0, size, size); a.drawImage(r.domElement, 0, 0);
      unmask(g, 1); gape(g.userData.live.head, .22, 0); g.getObjectByName('planet-visor').visible = false;
      r.clear(); r.setViewport(size * .5, size * .3, size * .5, size * .62); r.setScissor(size * .5, size * .3, size * .5, size * .62); r.setScissorTest(true);
      r.render(s, look(new T.Vector3(0, 1.95 * m, 0), -.5, 1.75 * m, 26, .5 / .62)); r.setScissorTest(false);
      // The bust melts into the card below and on its inner side.
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, size, size); c.drawImage(r.domElement, 0, 0); c.globalCompositeOperation = 'destination-in';
      for (const [x0, y0, x1, y1] of [[0, size * .7, 0, size * .57], [size * .5, 0, size * .58, 0]]) { const f = c.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, 'transparent'); f.addColorStop(1, '#000'); c.fillStyle = f; c.fillRect(0, 0, size, size); }
      a.drawImage(bust, 0, 0);
      return card.toDataURL('image/png');
    };`, loader: 'ts'},
  bundle: true, write: false, format: 'iife', platform: 'browser',
});
const browser = await chromium.launch({executablePath: process.env.SPEE_QA_CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const page = await browser.newPage();
page.on('pageerror', e => { throw e; });
await page.addScriptTag({content: outputFiles[0].text});
const count = await page.evaluate(() => window.count), tiles = [];
for (let i = 0; i < count; i++) {
  const url = await page.evaluate(n => window.draw(n), i);
  tiles.push({input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL).png().toBuffer(), left: i % COLUMNS * CELL, top: Math.floor(i / COLUMNS) * CELL});
}
await browser.close();
await mkdir('public/game/spee/hunters', {recursive: true});
const sheet = await sharp({create: {width: COLUMNS * CELL, height: Math.ceil(count / COLUMNS) * CELL, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}}).composite(tiles).webp({quality: 84, alphaQuality: 90}).toBuffer();
await writeFile('public/game/spee/hunters/roster.webp', sheet);
console.log('Portraits · ' + count + ' chasseurs · ' + Math.round(sheet.length / 1024) + ' Ko');

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext, Script } from 'node:vm';
import { attachPreyProps } from './attach-props.mjs';

const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
const source = attachPreyProps(await read('v0.6.0/src/prey-game-v06.js'));
new Script(source);
assert.ok(source.includes('PreyProps?.mask(ctx,x,620,true)'));
assert.ok(source.includes('PreyProps?.mask(ctx,x,597,false)'));
assert.ok(source.includes('ctx.lineTo(zoneCenter(3)-cam,635);ctx.stroke()'));
assert.ok(source.includes('ctx.lineTo(x+270,530);ctx.stroke()'));
const calls = [];
const ctx = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]) });
const images = [];
class TestImage { constructor() { images.push(this); } }
const window = { PREY_SPRITE_DATA: { 'assets/props/arrow.webp': 'data:image/webp;base64,portable' } };
runInNewContext(await read('runtime/src/prey-props.js'), { window, Image: TestImage });
const { projectile, tomahawk, pickup, mask } = window.PreyProps;
assert.deepEqual(images.map(i => i.src), [
  'assets/props/tomahawk.webp', 'data:image/webp;base64,portable', 'assets/props/feral-bone-mask.webp',
  ...['crossbolt','wood-cage','iron-trap','hide-lodge','canvas-tent','orange-flower'].map(id => 'assets/props/' + id + '.webp'),
]);
const bow = { x: 150, y: 482, kind: 'bow', vx: 600, vy: 0 };
assert.equal(projectile(ctx, bow, 10), false);
assert.equal(calls.length, 0);
for (const image of images) Object.assign(image, { complete: true, naturalWidth: 200, naturalHeight: 65 });
assert.equal(projectile(ctx, { ...bow, kind: 'musket' }, 10), false);
assert.equal(projectile(ctx, { ...bow, kind: 'crossbolt' }, 10), true);
assert.deepEqual(calls.find(c => c[0] === 'drawImage')[1].src, 'assets/props/crossbolt.webp');
calls.length = 0;
assert.equal(projectile(ctx, { ...bow, kind: 'enemy-crossbolt', vx: -420 }, 10), true);
assert.deepEqual(calls.find(c => c[0] === 'rotate'), ['rotate', Math.PI]);
calls.length = 0;
assert.equal(projectile(ctx, bow, 10), true);
assert.deepEqual(calls.find(c => c[0] === 'translate'), ['translate', 140, 482]);
assert.deepEqual(calls.find(c => c[0] === 'rotate'), ['rotate', 0]);
calls.length = 0;
assert.equal(projectile(ctx, { ...bow, kind: 'arrow', vx: -500 }, 10), true);
assert.deepEqual(calls.find(c => c[0] === 'rotate'), ['rotate', Math.PI]);
calls.length = 0;
assert.equal(pickup(ctx, Object.freeze({ x: 150, y: 482, kind: 'arrow' }), 10), true);
assert.deepEqual(calls.find(c => c[0] === 'translate'), ['translate', 140, 570]);
const thrown = { x: 150, y: 480 };
calls.length = 0;
tomahawk(ctx, thrown, 10);
thrown.x += 100;
tomahawk(ctx, thrown, 10);
tomahawk(ctx, thrown, 10);
const angles = calls.filter(c => c[0] === 'rotate').map(c => c[1]);
assert.notEqual(angles[0], angles[1]);
assert.equal(angles[1], angles[2]);
for (const right of [false, true]) {
  calls.length = 0;
  mask(ctx, 421, 597, right);
  assert.equal(calls.some(c => c[0] === 'scale'), right);
  assert.equal(calls.at(-1)[0], 'restore');
}
console.log('PREY props: atlas paths, fallback, flight direction, retrieval, tether and both mask scenes passed.');

// Exercise each placement through the patched drawing functions, including its loading fallback.
const actors = { camera: 50, time: 2, step: 0, flags: {}, markers: [] };
const chapter = { id: 'H12' };
const scene = { window, ctx, chapter, state: actors, zoneCenter: i => 1000*i, currentStep: () => ({}) };
runInNewContext(source.slice(source.indexOf('function drawSceneProps('), source.indexOf('function drawHuman(')), scene);
function paintedIds() {
  return calls.filter(([name]) => name === 'drawImage').map(([,image]) => image.src.split('/').at(-1));
}
calls.length = 0;
scene.drawSceneProps(50, '');
assert.deepEqual(paintedIds(), ['iron-trap.webp', 'wood-cage.webp', 'wood-cage.webp']);
images.forEach(image => {image.complete = false;});
calls.length = 0;
scene.drawSceneProps(50, '');
assert.deepEqual(paintedIds(), []);
assert.ok(calls.some(([name]) => name === 'ellipse'));
assert.equal(calls.filter(([name]) => name === 'strokeRect').length, 2);
images.forEach(image => {image.complete = true;});

chapter.id = 'H22';
calls.length = 0;
scene.drawSceneProps(50, '');
assert.deepEqual(paintedIds(), ['hide-lodge.webp']);
assert.deepEqual(calls.find(([name]) => name === 'translate'), ['translate', 1115, 630]);
chapter.id = 'H16';
calls.length = 0;
scene.drawSceneProps(50, '');
assert.deepEqual(paintedIds(), ['canvas-tent.webp', 'wood-cage.webp', 'wood-cage.webp']);
actors.markers = [{kind:'interact', x:500,y:460}];
calls.length = 0;
scene.drawMarkers();
assert.deepEqual(paintedIds(), ['orange-flower.webp']);
assert.ok(calls.some(([name,text]) => name === 'fillText' && text === 'E'));
actors.step = 1;
calls.length = 0;
scene.drawMarkers();
assert.deepEqual(paintedIds(), []);

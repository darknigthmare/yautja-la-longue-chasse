import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: new URL('../app/game/spee/', import.meta.url).pathname, loader: 'ts', contents: `
  export * as THREE from 'three'; export {ExoLauncherView} from './ExoLauncherView';
`}, bundle: true, format: 'esm', platform: 'node', write: false});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

test('une onde ou un fil retient une bête sans chercher de filet à dessiner', () => {
  const {ExoLauncherView, THREE: T} = api, view = new ExoLauncherView(new T.Group(), new T.Group(), () => {}, () => {}), at = new T.Vector3(3, 0, 4);
  const aim = {places: new Map([['bete', at]]), at: () => at, eye: new T.Vector3(), still: true}, hunt = {actors: {bete: {mode: 'held'}}};
  for (const by of ['shock', 'snare', 'noose']) {
    const scene = {session: {hunt, now: 10}, events: [{type: 'netted', id: 'bete', by, tick: 10}]};
    view.events(scene, aim); assert.doesNotThrow(() => view.hold(scene, aim, 10), by); assert.ok(!view.nets.some(n => n.visible), by);
  }
  const scene = {session: {hunt, now: 10}, events: [{type: 'netted', id: 'bete', by: 'net-ball', tick: 10}]};
  view.events(scene, aim); view.hold(scene, aim, 10); assert.ok(view.nets.some(n => n.visible), 'un vrai filet se dessine toujours');
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {runInThisContext} from 'node:vm';
import {build} from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const {outputFiles} = await build({stdin: {resolveDir: root, contents: `export {livingHeat, livingMaterial} from './app/game/spee/exoLiving'; export {ShaderLib} from 'three';`}, bundle: true, format: 'iife', globalName: 'filmTest', platform: 'node', write: false});
const F = runInThisContext(outputFiles[0].text + '\nfilmTest', {filename: 'spee-living-film.js'});

test('the films of the mask declare the eye they measure from, on both sides of the shader', () => {
  for (const film of ['heat', 'current', 'living']) {
    const {vertexShader, fragmentShader} = F.ShaderLib.basic, shader = {vertexShader, fragmentShader, uniforms: {}}; F.livingHeat({}, film).onBeforeCompile(shader);
    assert.match(shader.fragmentShader, /crownGrain/);
    for (const side of ['vertexShader', 'fragmentShader']) assert.equal(shader[side].match(/varying vec3 vViewPosition;/g)?.length, 1, `${film} ${side}`);
    assert.match(shader.vertexShader, /vViewPosition=-mvPosition/);
  }
});

/** Last passes: when they step aside, what a material tells them, and that they never keep the screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {ALPHA_GLSL, Finish, finishTuning, kindle} from '../app/game/spee/Finish.ts';

const machine = (...has) => { let target = null; const drawn = []; return {drawn, extensions: {has: n => has.includes(n)}, getRenderTarget: () => target, setRenderTarget: t => { target = t; },
  getDrawingBufferSize: v => v.set(800, 450), autoClear: true, toneMapping: T.ACESFilmicToneMapping, render() { drawn.push(target); }}; };
const lens = new T.PerspectiveCamera(60, 16 / 9, .1, 500);

test('le niveau économique et les machines sans tampon flottant gardent l’image directe', () => {
  for (const [m, tier] of [[machine('EXT_color_buffer_float'), 'eco'], [machine(), 'high'], [machine('EXT_color_buffer_float', 'WEBGL_multisampled_render_to_texture'), 'high']]) {
    assert.equal(new Finish().begin(m, tier), false); assert.equal(m.getRenderTarget(), null);
  }
});
test('la dernière passe finit à l’écran et rend au moteur ses réglages', () => {
  const m = machine('EXT_color_buffer_float'), f = new Finish(); assert.equal(f.begin(m, 'auto'), true); assert.ok(m.getRenderTarget().isXRRenderTarget);
  assert.equal(f.begin(m, 'auto'), false, 'une vue dans une vue ne prend pas le tampon');
  f.end(m, {camera: lens, tier: 'auto', time: 1, lens: false});
  assert.equal(m.drawn.at(-1), null); assert.equal(m.drawn.filter(t => !t).length, 1); assert.equal(m.getRenderTarget(), null); assert.equal(m.autoClear, true); assert.equal(m.toneMapping, T.ACESFilmicToneMapping); f.dispose();
});
test('une image interrompue ne garde pas l’écran', () => {
  const m = machine('EXT_color_buffer_float'), f = new Finish(); f.begin(m, 'high'); f.drop(m); assert.equal(m.getRenderTarget(), null); f.dispose();
});
test('une vision d’appareil ne garde que le halo : ni creux ni faisceaux', () => {
  const m = machine('EXT_color_buffer_float'), f = new Finish(), count = seen => { m.drawn.length = 0; f.begin(m, 'high'); f.end(m, {camera: lens, tier: 'high', time: 1, lens: seen}); return m.drawn.length; };
  assert.equal(count(false) - count(true), 1); f.dispose();
});
test('chaque matière opaque dit ce qu’elle émet, une seule fois, sans perdre son propre rendu', () => {
  const m = new T.MeshStandardMaterial(), glass = new T.MeshBasicMaterial({transparent: true}), wet = new T.MeshStandardMaterial({userData: {soak: .7}}); let own = 0; m.onBeforeCompile = () => { own++; };
  const root = new T.Group().add(new T.Mesh(new T.BoxGeometry(), [m, glass]), new T.Mesh(new T.BoxGeometry(), wet)); kindle(root); const once = m.onBeforeCompile; kindle(root); assert.equal(m.onBeforeCompile, once);
  const cook = k => { const s = {fragmentShader: '#include <tonemapping_fragment>'}; k.onBeforeCompile(s, null); return s.fragmentShader; };
  assert.match(cook(m), /finishLight\(totalEmissiveRadiance\)/); assert.equal(own, 1); assert.match(cook(wet), /a=finishWet\(0\.70\)/); assert.notEqual(m.customProgramCacheKey(), wet.customProgramCacheKey()); assert.equal(cook(glass), '#include <tonemapping_fragment>');
  const first = {fragmentShader: '#define A\n#include <tonemapping_fragment>'}; m.onBeforeCompile(first, null); assert.match(first.fragmentShader, /\n#define A/, 'une directive reste en tête de ligne');
  assert.match(ALPHA_GLSL, /finishWet/); assert.ok(finishTuning.high.mirror <= 34 && finishTuning.high.shade <= 16 && finishTuning.high.march <= 24, 'bornes des boucles');
});
test('l’herbe ne pousse pas dans le lit des rivières', () => assert.match(readFileSync(new URL('../app/game/spee/ExoGrass.ts', import.meta.url), 'utf8'), /Math\.abs\(terrain\.stream\(c\.x,c\.y,c\.z\)\)<1/));

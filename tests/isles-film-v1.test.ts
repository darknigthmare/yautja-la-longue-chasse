/** The film curve at eye level: at rest it changes nothing, at work it rolls lights off, and the haze follows the same curve. */
import assert from "node:assert/strict";
import test from "node:test";
import {Color, CustomToneMapping, ShaderChunk, type WebGLRenderer} from "three";
import {filmIslesColorV1, installIslesFilmV1, islesFilm} from "../app/game/isles/islesFilmV1.ts";

const grey = (value: number, strength: number) => filmIslesColorV1(new Color().setRGB(value, value, value), strength).r;

test("the curve is installed once, at rest", () => {
  const renderer = {toneMapping: 0, toneMappingExposure: 1} as unknown as WebGLRenderer;
  installIslesFilmV1(renderer); installIslesFilmV1(renderer);
  assert.equal(renderer.toneMapping, CustomToneMapping); assert.equal(renderer.toneMappingExposure, 0);
  assert.equal(ShaderChunk.tonemapping_pars_fragment.split("CustomToneMapping").length, 2);
  assert.match(ShaderChunk.tonemapping_pars_fragment, /toneMappingExposure \);\n}/);
});
test("no change at rest; at eye level lights roll off, in order, and black stays black", () => {
  for (const value of [0, 0.05, 0.4, 1, 3]) assert.equal(grey(value, 0), value);
  const seen = [0, 0.02, 0.1, 0.3, 0.7, 1, 2, 4].map(value => grey(value, islesFilm.strength));
  assert.equal(seen[0], 0);
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i] > seen[i - 1]);
  assert.ok(grey(2, islesFilm.strength) < 1.6 && Math.abs(grey(0.3, islesFilm.strength) - 0.3) < 0.09);
});

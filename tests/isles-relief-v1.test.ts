import test from "node:test";
import assert from "node:assert/strict";
import {ISLES_RELIEF_V1, islesReliefV1} from "../app/game/isles/islesReliefV1.ts";

const run = (gaps: number[], quality?: "low" | "medium" | "high") => {
  const state = {last: 1000, slow: 0, on: false}; let now = 1000;
  for (const gap of gaps) islesReliefV1(state, now += gap, quality);
  return state.on;
};
const {images, slow, pause} = ISLES_RELIEF_V1, times = (n: number, gap: number) => Array<number>(n).fill(gap);

test("la vue de dessus ne s'allège qu'après une suite d'images trop lentes, et reste stable", () => {
  assert.equal(run(times(500, 16)), false);
  assert.equal(run(times(images - 1, slow + 1)), false);
  assert.equal(run(times(images, slow + 1)), true);
  assert.equal(run([...times(images, slow + 1), ...times(300, 16)]), true);
});
test("un à-coup, une pause ou le réglage haut ne changent rien", () => {
  assert.equal(run(Array.from({length: 200}, (_, i) => i % 5 ? 20 : 400)), false);
  assert.equal(run(times(40, pause + 1)), false);
  assert.equal(run(times(200, 900), "high"), false);
});

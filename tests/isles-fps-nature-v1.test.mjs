import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {islesFpsNatureGeometryV1, islesFpsNatureLeafyV1} from "../app/game/isles/islesFpsNatureV1.ts";
import {createIslesFpsFallV1, ISLES_FPS_FALL_V1} from "../app/game/isles/islesFpsFallV1.ts";
import {ISLES_DAYLIGHT_V1} from "../app/game/isles/islesDaylightV1.ts";

const look = JSON.parse(fs.readFileSync(new URL("../app/game/data/islesFpsNatureV1.json", import.meta.url), "utf8"));
/** Radius of the sphere (metres or unit scale) around the simple volume each shape stands for, with the room a leaf may take around it. */
const ROOM = {tree: 1.6, pine: 1.8, palm: 2.6, cactus: 1.42, deadtree: 6, bush: 1, reed: 2.2, tuft: 1.4, fern: 1.3, flower: 1.8, rock: .62, trunk: .75, blades: 1.6};

test("every eye-level shape is closed under its attributes and stays near the volume it replaces", () => {
  for (const [shape, room] of Object.entries(ROOM)) {
    const g = islesFpsNatureGeometryV1(shape), p = g.getAttribute("position"), n = g.getAttribute("normal");
    assert.ok([...p.array].every(Number.isFinite), shape);
    for (let i = 0; i < n.count; i++) assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 1e-3, `${shape} normal ${i}`);
    g.computeBoundingSphere(); assert.ok(g.boundingSphere.radius <= room, `${shape} ${g.boundingSphere.radius}`);
    if (islesFpsNatureLeafyV1(shape)) {
      const tip = g.getAttribute("islesTip"); assert.equal(tip.count, p.count); assert.equal(g.getAttribute("color").count, p.count);
      assert.ok([...tip.array].every(value => value >= 0 && value <= 1), shape);
    } else assert.equal(g.getAttribute("uv").count, p.count, shape);
    const triangles = (g.index ? g.index.count : p.count) / 3;
    assert.ok(triangles <= 1300, `${shape}: ${triangles} triangles`);
    g.dispose();
  }
});

test("a lower quality never draws farther, and low draws no grass", () => {
  const {low, medium, high} = look.quality;
  for (const key of ["reach", "keep", "grass"]) assert.ok(low[key] <= medium[key] && medium[key] <= high[key], key);
  assert.equal(low.grass, 0);
  for (const q of [low, medium, high]) assert.ok(q.keep > q.reach + 8, "a zone is not dropped and rebuilt on the same step");
});

test("what falls follows the weather, the share that has set in, and stops with it", () => {
  const fall = createIslesFpsFallV1(), eye = {x: 40, y: 2, z: 60}, rain = ISLES_DAYLIGHT_V1.weather.orage.fall;
  assert.equal(fall.mesh.visible, false);
  fall.update(rain, eye, 1, 10, 1, .1, 0); assert.ok(fall.mesh.visible); assert.equal(fall.mesh.geometry.instanceCount, Math.round(ISLES_FPS_FALL_V1.streaks * rain.amount));
  const run = fall.mesh.material.uniforms.uRun.value.clone(); assert.ok(run.y < 0 && run.x > 0);
  fall.update(rain, eye, .5, 10, 1.1, .1, 1); assert.equal(fall.mesh.geometry.instanceCount, Math.round(ISLES_FPS_FALL_V1.streaks * rain.amount / 2));
  assert.ok(fall.mesh.material.uniforms.uRun.value.y < run.y);
  const still = fall.mesh.material.uniforms.uRun.value.clone(); fall.update(rain, eye, 1, 0, 5, 0, 0);
  assert.deepEqual(fall.mesh.material.uniforms.uRun.value, still, "reduced motion: nothing moves");
  fall.update(undefined, eye, 1, 10, 6, .1, 0); assert.equal(fall.mesh.visible, false);
});

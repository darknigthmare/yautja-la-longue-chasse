import assert from "node:assert/strict";
import {readdirSync, readFileSync} from "node:fs";
import test from "node:test";
import {createIslesSeaMeshV1, createIslesWaterMapV1, islesShoreDistanceV1, islesSwellV1, ISLES_WATER_V1} from "../app/game/isles/islesWaterV1.ts";
import {islesFpsEyeHeightV1} from "../app/game/isles/islesFpsControlsV1.ts";

const {tiles, depthMeters, shoreMeters, recenterTiles, rowsPerFrame} = ISLES_WATER_V1.map, TILE = 2;
const settle = (map, x, z) => { for (let i = 0; i < Math.ceil(tiles / rowsPerFrame) + 1; i++) map.update(x, z); };
const read = (map, x, z) => {
  const i = Math.floor((x - map.frame.x) / TILE), j = Math.floor((z - map.frame.y) / TILE), d = map.texture.image.data, at = (j * tiles + i) * 4;
  return {depth: d[at] / 255 * depthMeters, shore: (d[at + 1] / 255 * 2 - 1) * shoreMeters};
};

test("la houle suit le vent entre un calme et une tempête", () => {
  assert.equal(islesSwellV1(0), ISLES_WATER_V1.swell.calm);
  assert.equal(islesSwellV1(1000), ISLES_WATER_V1.swell.storm);
  assert.ok(islesSwellV1(10) > islesSwellV1(5));
  assert.ok(ISLES_WATER_V1.swell.storm <= .3, "la mer dessinée reste près du niveau que les règles emploient");
});

test("la distance au rivage est positive dans l'eau, négative à terre, nulle entre deux tuiles", () => {
  const size = 12, depth = new Float32Array(size * size).map((_, i) => i % size >= 6 ? 2 : 0), d = islesShoreDistanceV1(depth, size);
  assert.equal(d[5 * size + 6], .5); assert.equal(d[5 * size + 5], -.5);
  assert.equal(d[5 * size + 9], 3.5); assert.equal(d[5 * size + 2], -3.5);
});

test("la carte de l'eau garde profondeur et rivage, puis suit le chasseur sans tout relire d'un coup", () => {
  let reads = 0;
  const map = createIslesWaterMapV1(TILE, tx => { reads++; return tx >= 1000 ? 3 : 0; });
  assert.equal(map.frame.w, 0, "pas encore prête");
  map.update(2000, 2000);
  assert.equal(map.frame.w, 1); assert.equal(reads, tiles * tiles, "tout est lu à l'arrivée");
  assert.ok(Math.abs(read(map, 2021, 2001).depth - 3) < .1); assert.equal(read(map, 1979, 2001).depth, 0);
  assert.ok(read(map, 2021, 2001).shore > 5); assert.ok(read(map, 1979, 2001).shore < -5);
  reads = 0; map.update(2000 + recenterTiles * TILE, 2000);
  assert.equal(reads, 0, "un petit écart ne relit rien");
  const corner = map.frame.x; map.update(2000 + (recenterTiles + 2) * TILE, 2000);
  assert.equal(reads, rowsPerFrame * tiles); assert.equal(map.frame.x, corner, "l'ancienne carte sert jusqu'à la fin de la lecture");
  settle(map, 2000 + (recenterTiles + 2) * TILE, 2000);
  assert.equal(map.frame.x, corner + (recenterTiles + 2) * TILE); assert.ok(Math.abs(read(map, 2021, 2001).depth - 3) < .1);
});

test("la mer à hauteur d'œil est un disque plat tourné vers le ciel, sans trou", () => {
  const g = createIslesSeaMeshV1(), p = g.getAttribute("position"), index = g.getIndex(), edges = new Map();
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => index.getX(i + k));
    const area = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) - (p.getX(c) - p.getX(a)) * (p.getY(b) - p.getY(a));
    assert.ok(area > 0, `triangle ${i / 3} retourné`);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const key = u < v ? `${u},${v}` : `${v},${u}`; edges.set(key, (edges.get(key) ?? 0) + 1); }
  }
  assert.equal([...edges.values()].filter(n => n === 1).length, ISLES_WATER_V1.mesh.sectors, "seul le bord extérieur est libre");
  assert.ok(index.count / 3 < 9000);
});

test("l'eau reste du rendu : les règles ne la lisent pas et la nuance des visions la remplace", () => {
  const surface = readFileSync(new URL("../app/game/isles/islesFpsSurfaceV1.ts", import.meta.url), "utf8");
  assert.match(surface, /uIslesVision < \.5\) diffuseColor\.rgb = islesWaterBody/);
  const folder = new URL("../app/game/isles/", import.meta.url);
  const readers = readdirSync(folder).filter(file => /\.tsx?$/.test(file) && /from "\.\/islesWaterV1/.test(readFileSync(new URL(file, folder), "utf8")));
  assert.deepEqual(readers.sort(), ["islesFpsSurfaceV1.ts", "islesSceneV1.ts"]);
});

test("l'œil descend avec le corps qui plonge et reste debout ailleurs", () => {
  assert.equal(islesFpsEyeHeightV1(2.2), 2.2 * .85); assert.equal(islesFpsEyeHeightV1(2.2, 0), 2.2 * .85);
  let last = Infinity; for (let depth = 0; depth <= 1.2; depth += .1) { const eye = islesFpsEyeHeightV1(2.2, depth); assert.ok(eye <= last); last = eye; }
  assert.equal(last, .7);
});

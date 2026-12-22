import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import sharp from "sharp";

const bundle = await build({ stdin: { contents: `
  export { resolveFpsHandsLayoutV1, projectFpsHandsPointV1 } from "./app/game/fps/fpsHandsV1";
  export { fpsSupportHingeV1 } from "./app/game/fps/fpsSupportHingeV1";
  export { solveModularWeapon } from "./app/game/modularWeapons";
  export { PRODUCED_ARSENAL } from "./app/game/producedArsenal";
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const { resolveFpsHandsLayoutV1: resolve, projectFpsHandsPointV1: project, fpsSupportHingeV1: liner,
  solveModularWeapon: solve, PRODUCED_ARSENAL: entries } =
  await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const supports = entries.filter(e => e.binding.id === "articulated-arm").map(e => ({
  ...e.binding, modelId: e.id, state: e.visuals.find(v => v.role === "main").state,
}));
const frame = (activeItem, remainingSeconds) => ({
  weaponId: activeItem.id, activeItem, attack: 0, charge: 0, seconds: 0,
  appearance: { bodyMorphId: "classic", armorStyleId: "classic", presetId: "jungle-hunter" },
  stabilizer: { modelId: activeItem.modelId, remainingSeconds },
});
const transformed = (model, m, x, y) => model.sourcePoint(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f);
const sizes = [[640, 480], [1280, 720], [844, 286], [390, 608], [390, 844], [360, 900]];

async function contours(visual) {
  const rows = new Map(), b = visual.bounds;
  for (const part of visual.kit.parts) {
    const data = await sharp("public" + part.src).extractChannel("alpha").raw().toBuffer();
    const rect = part.sourceRect, spans = [];
    for (let y = Math.max(b.y, rect.y); y < Math.min(b.y + b.height, rect.y + rect.height); y++) {
      let first = Infinity, last = -Infinity;
      for (let x = Math.max(b.x, rect.x); x < Math.min(b.x + b.width, rect.x + rect.width); x++) {
        if (data[(y - rect.y) * rect.width + x - rect.x] < 80) continue;
        first = Math.min(x, first);
        last = Math.max(x, last);
      }
      if (first <= last) spans.push([y, first, last]);
    }
    rows.set(part.id, spans);
  }
  return rows;
}

test("the painted shoulder exits the left edge below the meter and keeps the original top cut invisible", async () => {
  assert.equal(supports.length, 5);
  for (const item of supports) {
    const { visual } = resolve(frame(item, 0), 640, 480).items[0];
    const contour = await contours(visual);
    for (const [width, height] of sizes) for (const remaining of [8, 7.9, 7.8, 7.7, 7.5, 4, .3, .15, 0]) {
      const { camera, items, left } = resolve(frame(item, remaining), width, height);
      const model = items[0], aperture = Math.min(height, width * .75);
      const palm = project(left.grip, camera);
      const label = visual.id + " " + width + "×" + height + " t=" + remaining;
      // Deployment 1 also projects the unsegmented master, used if a layer is unavailable.
      for (const deployment of new Set([model.whipOrSupport.deployment, 1])) {
        let edgeRows = 0, topRows = 0, maxX = -Infinity;
        for (const { part, masterMatrix: matrix } of solve(visual.kit, { deployment })) {
          for (const [y, a, b] of contour.get(part.id)) {
            const p = project(transformed(model, matrix, a, y), camera);
            const q = project(transformed(model, matrix, b, y), camera);
            const low = Math.min(p.x, q.x), high = Math.max(p.x, q.x);
            if (y === visual.bounds.y) {
              assert.ok(high < 0, label + " source cut");
              topRows++;
            }
            if (high < 0) continue;
            maxX = Math.max(maxX, high);
            assert.ok(Math.min(p.y, q.y) > height * .50, label + " centre");
            if (low <= 0 && Math.max(p.y, q.y) < height) edgeRows++;
            // A projected row is a segment. Check both ends of its overlap
            // with the red gauge's gutter, including oblique corner exits.
            if (low > .07 * aperture) continue;
            for (const x of [Math.max(0, low), Math.min(high, .07 * aperture)]) {
              const screenY = p.x === q.x ? Math.min(p.y, q.y) : p.y + (q.y - p.y) * (x - p.x) / (q.x - p.x);
              assert.ok(screenY > aperture * .62, label + " gauge");
            }
          }
        }
        assert.ok(topRows && edgeRows > 5, label + " continuous shoulder");
        assert.ok(maxX > .12 * aperture && maxX < palm.x - .04 * aperture, label + " hand clearance");
      }
    }
  }
});

test("the rotating hinge follows both plate edges and reuses an opaque strip of the parent image", async () => {
  for (const item of supports) {
    const model = resolve(frame(item, 0), 640, 480).items[0], kit = model.visual.kit;
    const plate = kit.parts.find(part => !part.parentId);
    const alpha = await sharp("public" + plate.src).extractChannel("alpha").raw().toBuffer();
    for (const remaining of [8, 7.88, 7.75, 4, .12, 0]) {
      const model = resolve(frame(item, remaining), 640, 480).items[0];
      const deployment = model.whipOrSupport.deployment;
      const links = solve(kit, { deployment }), join = liner(model, links);
      if (deployment === 1) {
        assert.equal(join, null);
        continue;
      }
      const parent = links[join.parentIndex], child = links.find(link => link.part.parentId === parent.part.id);
      const [x, y, width, height] = join.crop, rect = parent.part.sourceRect;
      assert.equal(parent.part.id, plate.id);
      assert.ok(x >= 0 && y >= 0 && x + width <= rect.width && y + height <= rect.height);
      for (let i = x; i < x + width; i++) assert.ok(alpha[y * rect.width + i] > 127, model.visual.id);
      const from = rect.x + x, to = from + width, seam = rect.y + y;
      assert.deepEqual(join.quad, [
        transformed(model, child.masterMatrix, from, seam - 3), transformed(model, child.masterMatrix, to, seam - 3),
        transformed(model, parent.masterMatrix, to, seam + 3), transformed(model, parent.masterMatrix, from, seam + 3),
      ]);
    }
  }
});

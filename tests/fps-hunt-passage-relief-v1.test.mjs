import assert from "node:assert/strict";
import test from "node:test";
import { ENVIRONMENT_PROP_RUNTIME_ASSETS } from "../app/game/environmentPropRuntimeData.ts";
import { ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS } from "../app/game/environmentPropAvailabilityData.ts";
import { huntFirstPersonCameraV1, projectHuntFirstPersonPlatformV1, projectHuntFirstPersonV1 } from "../app/game/fps/huntFirstPersonV1.ts";
import { drawHuntGroundV1, drawHuntLedgeGrainV1, huntSurfaceRowV1 } from "../app/game/fps/huntGroundV1.ts";
import { drawHuntFpsLedgeV1, drawHuntFpsPlatformShadowV1, drawHuntFpsRockV1, loadHuntFpsReliefV1, shadeHuntFpsPlatformV1 } from "../app/game/fps/huntPassageReliefV1.ts";

const player = { x: 180, y: 508, width: 72, height: 116, facing: 1 };
const camera = huntFirstPersonCameraV1(player, 1280, 648);
const palette = { sky: "#303830", haze: "#9b916d", ground: "#39382e", platform: "#6c6550", accent: "#e8c48a", danger: "#f67a61" };
const level = { ledge: "carved-stone", cover: "wet-rock" };
const catalogue = ENVIRONMENT_PROP_RUNTIME_ASSETS.filter(a => ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS.includes(a.id));
const stone = { naturalWidth: 768, naturalHeight: 444 };
const ledge = { naturalWidth: 768, naturalHeight: 168 };
const rubble = { naturalWidth: 768, naturalHeight: 358 };
function fixture() {
  const sources = [], draws = [], shadows = [], layers = [];
  const light = { drawImage(image) { sources.push(image); }, createLinearGradient: () => ({ addColorStop() {} }), fillRect() {} };
  const ctx = { canvas: { ownerDocument: { createElement() {
    const layer = { getContext: () => light }; layers.push(layer); return layer;
  } } }, save() {}, restore() {}, translate() {}, scale() {}, fillRect() {},
    createRadialGradient() { shadows.push(1); return { addColorStop() {} }; },
    drawImage(...args) { draws.push(args); } };
  return { ctx, sources, draws, shadows, layers };
}

test("V19 relief resolves only matching materials with the host's available runtime catalogue", async () => {
  const urls = [], load = async url => { urls.push(url); return url; };
  assert.deepEqual(loadHuntFpsReliefV1(undefined, catalogue, load), {});
  assert.deepEqual(loadHuntFpsReliefV1({ ledge: "reserve-metal" }, catalogue, load), {});
  assert.deepEqual(loadHuntFpsReliefV1(level, [], load), {});
  assert.equal(urls.length, 0);
  const relief = loadHuntFpsReliefV1(level, catalogue, load);
  await Promise.resolve();
  assert.equal(new Set(urls).size, 4);
  assert.match(relief.cover, /ruin-pillar-02-broad/);
  assert.match(relief.rubble, /ruin-pillar-04-fallen/);
  assert.match(relief.climb, /canyon-rock-face-01/);
  assert.match(relief.ledge, /sandstone-ledge-01/);
});

test("wet stone and fallen masonry stay grounded and share the same light while the source and palette are unchanged", () => {
  const { ctx, sources, draws, shadows, layers } = fixture();
  const bounds = Object.freeze({ x: 630, y: 538, width: 118, height: 86 });
  assert.equal(drawHuntFpsRockV1(ctx, bounds, "cover", null, palette), false);
  assert.equal(shadows.length, 0);
  for (const kind of ["cover", "cover", "rubble"]) {
    const image = kind === "cover" ? stone : rubble;
    assert.ok(drawHuntFpsRockV1(ctx, bounds, kind, image, palette));
    const [layer, sx, sy, sw, sh, x, y, w, h] = draws.at(-1);
    assert.equal(layer, layers.at(-1));
    assert.deepEqual([sx, sy, sw, sh], [24, 24, image.naturalWidth - 48, image.naturalHeight - 48]);
    assert.ok(Math.abs(w / h - sw / sh) < 1e-8);
    assert.equal(x + w * .5, bounds.x + bounds.width * .5);
    assert.equal(y + h, 624);
    assert.equal(h, 86 * (kind === "cover" ? 1 : .38));
  }
  assert.equal(layers.length, 2);
  assert.deepEqual(sources, [stone, rubble]);
  assert.equal(shadows.length, 6);
  drawHuntFpsRockV1(ctx, bounds, "cover", stone, { ...palette, haze: "#405459" });
  assert.equal(layers.length, 3);
});

test("the stone lip follows the real near end at every zoom, without adding a wall while crossing it", () => {
  const { ctx, draws } = fixture();
  const platform = Object.freeze({ x: 1180, y: 470, width: 390, height: 22, collision: "one-way" });
  for (const facing of [1, -1]) for (const zoom of [1, 2, 4]) {
    const c = huntFirstPersonCameraV1({ ...player, x: facing === 1 ? 180 : 2600, facing }, 1280, 648, zoom);
    const frame = { camera: c, relief: { ledge }, palette };
    const faces = projectHuntFirstPersonPlatformV1(c, platform);
    const painted = faces.filter(face => drawHuntFpsLedgeV1(ctx, frame, platform, face, 80));
    assert.deepEqual(painted.map(face => face.kind), ["front"]);
    const near = projectHuntFirstPersonV1(c, { x: facing === 1 ? 1180 : 1570, y: platform.y }, -80);
    const [, , , , , x, y, width] = draws.at(-1);
    assert.ok(Math.abs((x + width / 2) - c.width / 2) < 1e-8);
    assert.equal(y, near.y);
    assert.equal(width, 160 * near.scale * 1.06);
    const crossing = { ...c, x: 1360 };
    assert.equal(projectHuntFirstPersonPlatformV1(crossing, platform).some(face =>
      drawHuntFpsLedgeV1(ctx, { ...frame, camera: crossing }, platform, face, 80)), false);
  }
  assert.equal(draws.length, 6);
});

test("camera travel expands the authored panorama slowly, while ledge grain stays fixed to space above and below the eye", () => {
  const { ctx, draws } = fixture();
  const frame = { camera, passageWidth: 5100, backdropParallax: .08, backdrop: { naturalWidth: 1800, naturalHeight: 960 }, floorY: 624, palette };
  for (const elapsed of [0, 40]) drawHuntGroundV1(ctx, { ...frame, seconds: elapsed });
  assert.deepEqual(draws[0], draws[1]);
  const next = { ...camera, x: camera.x + 450 };
  drawHuntGroundV1(ctx, { ...frame, camera: next });
  assert.ok(draws[2][3] > draws[1][3] && draws[2][3] < draws[1][3] * 1.08);
  assert.ok(Math.abs(draws[2][2] + draws[2][4] * .44 - camera.horizon) < 1e-6);
  for (const eye of [camera, next, { ...next, facing: -1, x: 2000 }]) for (const y of [492, 590]) {
    const screen = projectHuntFirstPersonV1(eye, { x: 1400, y }, 30 * eye.facing);
    const row = huntSurfaceRowV1(eye, y, screen.y);
    assert.ok(Math.abs(row.depth - screen.depth) < 1e-8);
    assert.ok(Math.abs((screen.x - eye.width / 2) * row.du - 30 / 420) < 1e-8);
    assert.ok(Math.abs(row.v + 1400 / 420) < 1e-8);
  }
});

test("visible ledges borrow one cached pattern in bounded bands and rear ledges cast no shadow", () => {
  const { ctx, shadows } = fixture();
  const tile = { complete: true, naturalWidth: 1254, naturalHeight: 1254 };
  const frame = { camera, groundTexture: tile, floorY: 624, palette };
  const sampled = [];
  let patterns = 0;
  const layer = { getContext: () => ({ save() {}, restore() {}, setTransform() {}, resetTransform() {}, fillRect() {},
    createPattern() { patterns++; return {}; }, createLinearGradient: () => ({ addColorStop() {} }) }) };
  ctx.canvas.ownerDocument.createElement = () => layer;
  ctx.setTransform = (...matrix) => sampled.push(matrix);
  drawHuntGroundV1(ctx, frame);
  for (const surface of [470, 590]) {
    const start = sampled.length;
    drawHuntLedgeGrainV1(ctx, frame, surface, 0, camera.height);
    const count = sampled.length - start;
    assert.ok(count > 0 && count <= 40);
  }
  assert.equal(patterns, 1);
  assert.ok(sampled.flat().every(Number.isFinite));
  const slab = { x: 1180, y: 470, width: 390, height: 22 };
  drawHuntFpsPlatformShadowV1(ctx, frame, { ...slab, x: -400 }, 80);
  drawHuntFpsPlatformShadowV1(ctx, frame, { ...slab, x: 4200 }, 80);
  assert.equal(shadows.length, 0);
  drawHuntFpsPlatformShadowV1(ctx, frame, slab, 80);
  assert.equal(shadows.length, 1);
});

test("the Cinder soffit samples the same stone at the same place after turning around, bounded to 96 bands", () => {
  const platform = { x: 100, y: 424, width: 1800, height: 24, collision: "one-way" };
  const draws = [], transforms = [];
  const ctx = { beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, save() {}, restore() {}, translate() {},
    scale(x, y) { transforms.push([x, y]); }, clip() {}, fillRect() {}, drawImage(...args) { draws.push(args); },
    createLinearGradient() { return { addColorStop() {} }; } };
  const plate = { naturalWidth: 768, naturalHeight: 210 };
  const render = (x, facing) => {
    draws.length = 0;
    const c = { ...camera, x, facing };
    const face = projectHuntFirstPersonPlatformV1(c, platform).find(f => f.kind === "underside");
    assert.ok(face);
    shadeHuntFpsPlatformV1(ctx, { camera: c, palette, relief: { basaltLip: plate }, scenery: {} }, platform, face);
    assert.deepEqual(transforms.at(-1), [facing, 1]);
    assert(draws.length > 10 && draws.length <= 96);
    for (const [image, sx, sy, sw, sh, dx, dy, dw, dh] of draws) {
      assert.equal(image, plate); assert.equal(sx, 24); assert.equal(sw, 720);
      assert(sy >= 24 && sy + sh <= 186.001 && sh >= 1);
      assert.equal(dx + dw / 2, 0); assert(dy < c.horizon && dh > 0);
    }
    return draws.map(([, , sy]) => sy);
  };
  const a = render(1000, 1), b = render(1000, -1);
  // A platform centred under the eye is sampled in opposite directions.
  assert.notDeepEqual(a, b);
  assert.deepEqual(render(1000, 1), a);
  // When both first bands look at the same spot the sampled row agrees.
  const d = (camera.eyeY - platform.y - platform.height) * camera.focal / (camera.horizon - 1.5);
  assert(Math.abs(render(1000 - d, 1)[0] - render(1000 + d, -1)[0]) < 1e-7);
});

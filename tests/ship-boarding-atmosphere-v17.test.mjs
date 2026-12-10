import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { contents: `
  export * from './app/game/shipBoardingArtV17';
  export * from './app/game/shipBoardingArtV16';
  export * from './app/game/systems/shipBoardingAtmosphereV17';
  export * from './app/game/systems/shipBoardingNativeSystemsV13';
  export * from './app/game/systems/shipBoardingResolutionV2';
  export * from './app/game/systems/shipBoardingV1';
`, resolveDir: root }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const r = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const ship = r.createShipBoardingV1({ direction: "attack", shipClassId: "barge-ecorcheuse", seed: 19, approach: "stealth" });
const escape = (method = "overload") => r.prepareBoardingEscapeV2(ship.briefing.decks, 19, method, "stealth");
const scene = state => ({ world: ship.level.world, elapsed: 3, cameraX: 0,
  player: { x: 400, y: 504, width: 64, height: 120, facing: 1 }, insertion: { origin: { x: 210 } },
  boardingReturnV13: { escape: state }, boardingCaptivesV10: [{ ...ship.captivesV10[0],
    x: 220, y: 530, grounded: true, status: "freed", velocityX: 0, velocityY: 0 }] });
const images = () => Object.fromEntries([...r.BOARDING_ART_SPRITES_V16, ...r.BOARDING_ART_SPRITES_V17]
  .map(sprite => [sprite.runtimeUrl, { naturalWidth: sprite.width, naturalHeight: sprite.height, src: sprite.runtimeUrl }]));
function recorder() {
  const calls = [];
  const context = new Proxy({}, { get: (target, key) => key in target ? target[key]
    : key === "measureText" ? text => ({ width: text.length * 7 })
      : (...args) => { calls.push([key, ...args]); }, set: (target, key, value) => { target[key] = value; return true; } });
  return { context, calls };
}

test("V17 compartment warnings agree with native exposure before arm, after disarm and after valve isolation", () => {
  for (const method of ["overload", "charges", "delayed"]) {
    const state = escape(method), value = scene(state);
    assert.equal(r.boardingBreachRegionsV17(state, value.world).length, 0);
    assert.equal(r.boardingAtmosphereV17(state).active.length, 0);
    state.sabotageArmed = true;
    const armed = r.boardingBreachRegionsV17(state, value.world);
    assert.equal(armed.length, state.breaches.length);
    state.sabotageArmed = false; state.reactorDisarmedV5 = true;
    assert.deepEqual(r.boardingBreachRegionsV17(state, value.world), armed,
      "stopping the reactor cannot erase an open atmospheric failure");
    for (const region of armed) {
      const breach = state.breaches.find(item => item.id === region.id);
      assert.equal(region.x, value.world.width - breach.to);
      assert.equal(region.x + region.width, value.world.width - breach.from);
      assert.equal(region.y + region.height, value.world.floorY);
      assert.equal(region.y, value.world.minY ?? 0);
      const progress = (breach.from + breach.to) / 2;
      state.progress = progress;
      assert.equal(r.boardingNativePressureExposureV13(state, progress, progress, .1).exposed, true);
      assert.ok(r.boardingAtmosphereV17(state).exposed.some(item => item.id === region.id));
      state.sealedBreaches = [...state.sealedBreaches, region.id];
      assert.equal(r.boardingNativePressureExposureV13(state, progress, progress, .1).exposed, false);
      assert.ok(!r.boardingBreachRegionsV17(state, value.world).some(item => item.id === region.id));
    }
    assert.equal(r.boardingAtmosphereV17(state).state, "stable");
    state.oxygenPercent = 42;
    assert.equal(r.boardingAtmosphereV17(state).state, "recovering");
    state.hatchSealed = true;
    assert.equal(r.boardingAtmosphereV17(state).state, "sealed");
  }
});

test("V17 valve directions convert reverse progress correctly and identify the existing interaction reach", () => {
  const state = escape(); state.sabotageArmed = true;
  const valve = state.breaches[0].from - 24;
  state.progress = valve - 150;
  assert.equal(r.boardingAtmosphereV17(state).nearestValve.direction, "left");
  state.progress = valve + 150;
  assert.equal(r.boardingAtmosphereV17(state).nearestValve.direction, "right");
  for (const offset of [-34, 0, 34]) {
    state.progress = valve + offset;
    assert.equal(r.boardingAtmosphereV17(state).nearestValve.direction, "here");
  }
  state.sealedBreaches = state.breaches.map(item => item.id);
  assert.equal(r.boardingAtmosphereV17(state).nearestValve, null);
});

test("V17 the three raster effects follow live compartment bounds without mutating simulation state", () => {
  for (const [method, suffix] of [["overload", "vacuum"], ["charges", "fire"], ["delayed", "cryo"]]) {
    const state = escape(method); state.sabotageArmed = true;
    const value = scene(state), region = r.boardingBreachRegionsV17(state, value.world)[0];
    value.cameraX = region.x;
    const before = JSON.stringify(value), recorded = recorder();
    r.drawBoardingAtmosphereV17(recorded.context, value, images());
    const draws = recorded.calls.filter(call => call[0] === "drawImage");
    assert.ok(draws.length > 0);
    assert.ok(draws.every(call => call[1].src.endsWith(`breach-${suffix}.png`)));
    assert.equal(JSON.stringify(value), before);
    assert.ok(recorded.calls.some(call => call[0] === "rect" && call[1] === region.x && call[2] === region.y));
    assert.equal(recorded.calls.filter(call => call[0] === "save").length,
      recorded.calls.filter(call => call[0] === "restore").length);
    const first = recorder(), second = recorder();
    r.drawBoardingAtmosphereV17(first.context, value, images(), true);
    r.drawBoardingAtmosphereV17(second.context, { ...value, elapsed: 900 }, images(), true);
    assert.deepEqual(first.calls, second.calls, "reduced motion is static while native exposure remains unchanged");
    state.sealedBreaches = state.breaches.map(item => item.id);
    const closed = recorder(); r.drawBoardingAtmosphereV17(closed.context, value, images());
    assert.equal(closed.calls.length, 0);
  }
});

test("V17 protective artwork never replaces carried, wounded, moving or unknown actors and keeps V16 fallback", () => {
  const value = scene(null), before = JSON.stringify(value), bank = images();
  const brace = recorder();
  r.drawBoardingCaptivesV17(brace.context, value, bank, "ground", false, () => ({ kind: "brace" }));
  assert.ok(brace.calls.some(call => call[0] === "drawImage" && call[1].src.includes("captive-brace-")));
  assert.equal(JSON.stringify(value), before, "display does not shorten or protect the collider");
  for (const patch of [{ velocityX: 115 }, { status: "downed", health: 0 }, { grounded: false }]) {
    const changed = { ...value, boardingCaptivesV10: [{ ...value.boardingCaptivesV10[0], ...patch }] };
    const recorded = recorder();
    r.drawBoardingCaptivesV17(recorded.context, changed, bank, "ground", false, () => ({ kind: "shelter" }));
    assert.ok(!recorded.calls.some(call => call[0] === "drawImage" && call[1].src.includes("captive-brace-")));
  }
  const absent = recorder();
  r.drawBoardingCaptivesV17(absent.context, value, {}, "ground", false, () => ({ kind: "brace" }));
  assert.ok(absent.calls.some(call => call[0] === "ellipse"), "failed textures leave a visible physical actor");
  const person = value.boardingCaptivesV10[0];
  value.boardingReturnV13 = { escape: { captivesV10: [{ id: person.id, status: "carried" }] } };
  const carried = recorder();
  for (const pass of ["ground", "carried"])
    r.drawBoardingCaptivesV17(carried.context, value, bank, pass, false, () => ({ kind: "shelter" }));
  assert.equal(carried.calls.filter(call => call[0] === "drawImage").length, 1);
  assert.ok(carried.calls.some(call => call[0] === "drawImage" && call[1].src.endsWith("captive-carried.png")));
});

test("V17 supplied PNGs have measured alpha, visible content, margins and preserved original status", async () => {
  const catalogue = JSON.parse(await readFile(new URL("../app/game/data/shipBoardingArtV17.json", import.meta.url), "utf8"));
  assert.equal(catalogue.artisticApproval, "pending-human-review");
  assert.equal(new Set(catalogue.assets.map(item => item.id)).size, catalogue.assets.length);
  assert.deepEqual(catalogue.assets.map(item => item.id).sort(),
    ["captive-brace-01", "captive-brace-02", "breach-vacuum", "breach-fire", "breach-cryo"].sort());
  assert.ok(r.boardingArtRuntimeUrlsV17(false).every(url => !url.includes("captive-")));
  for (const asset of catalogue.assets) {
    const bytes = await readFile(new URL("../public" + asset.runtimeUrl, import.meta.url));
    const meta = await sharp(bytes).metadata();
    assert.deepEqual([meta.width, meta.height, meta.hasAlpha], [asset.width, asset.height, true], asset.id);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let left = info.width, top = info.height, right = 0, bottom = 0, transparent = 0, visible = 0, border = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const alpha = data[(y * info.width + x) * 4 + 3];
      if (!alpha) transparent++;
      if (alpha > 8) {
        visible++; left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1);
        if (x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1) border++;
      }
    }
    assert.ok(visible > 100 && transparent > 100, asset.id);
    assert.equal(border, 0, asset.id + " remains entirely in frame");
    assert.deepEqual([left, top, right, bottom], asset.alphaBounds, asset.id);
  }
});

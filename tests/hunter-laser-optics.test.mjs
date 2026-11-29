import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import {
  HUNTER_LASER_SPECTRA, customHunterLaserHex, hunterLaserEmitter, hunterLaserHex,
  hunterLaserRays, setHunterLaserAppearance,
} from "../app/game/hunterLaserOptics.ts";
import { solveHunterRig } from "../app/game/hunterRig.ts";

const qa = homeworldSceneSsrV78();
const { defaultSave, exportSave, parseSaveImport, normalizeHunterAppearanceV146 } = qa.load("app/game/save.ts");
const makeSave = () => defaultSave("2026-11-29T08:00:00.000Z");

test("legacy spectra and a normalized free laser survive a campaign export and import", () => {
  for (const { id, swatch } of HUNTER_LASER_SPECTRA) {
    const legacy = normalizeHunterAppearanceV146({ ...makeSave().appearance, laserColorId: id });
    assert.equal(hunterLaserHex(legacy), swatch);
  }
  assert.equal(hunterLaserHex({}), "#ff302a");
  assert.equal(hunterLaserHex({ laserColorId: "historic-unknown", lightsV146: { laser: "url(untrusted)" } }), "#ff302a");
  const save = makeSave();
  save.appearance = setHunterLaserAppearance({
    ...save.appearance, lightsV146: { plasma: "#bb8800", display: "#8844ff" },
  }, "cyan", "#3f9");
  const imported = parseSaveImport(exportSave(save));
  assert.equal(imported.failure, null);
  assert.equal(hunterLaserHex(imported.save.appearance), "#33ff99");
  assert.equal(imported.save.appearance.laserColorId, "cyan");
  assert.equal(imported.save.appearance.lightsV146.plasma, "#bb8800");
  assert.equal(imported.save.appearance.lightsV146.display, "#8844ff");
  const original = setHunterLaserAppearance(imported.save.appearance, "cyan", null);
  assert.equal(customHunterLaserHex(original), null);
  assert.equal(hunterLaserHex(original), "#40efff");
  assert.deepEqual(original.lightsV146, { plasma: "#bb8800", display: "#8844ff" });
});

test("switching a spectrum preserves the painted mask lineage and other illumination", () => {
  const { appearance } = makeSave();
  const painted = setHunterLaserAppearance({
    ...appearance, presetId: "alpha", biomaskId: "feral", lightsV146: { eyes: "#111111" },
  }, "electric", "#d00");
  assert.equal(painted.presetId, "custom");
  assert.equal(painted.chromaticsV113.maskOriginId, "alpha");
  const named = setHunterLaserAppearance(painted, "amber", null);
  assert.equal(hunterLaserHex(named), "#ffb12b");
  assert.equal(named.chromaticsV113.maskOriginId, "alpha");
  assert.deepEqual(named.lightsV146, { eyes: "#111111" });
});

test("all three rays are rooted on the mask head bone while the reticle preserves aim", () => {
  const bind = solveHunterRig({ pose: "idle", phase: 0, facing: 1 });
  const ports = hunterLaserEmitter(bind, "jungle");
  const housing = [{ x: 130, y: 55.5 }, { x: 128.4, y: 58.2 }, { x: 131.6, y: 58.2 }];
  for (let index = 0; index < 3; index++) {
    assert.ok(Math.hypot(ports[index].x - housing[index].x, ports[index].y - housing[index].y) < 1e-7);
  }
  assert.notDeepEqual(ports, hunterLaserEmitter(bind, "clan-voile-argent"));
  const otherSide = solveHunterRig({ pose: "idle", phase: 0, facing: -1 });
  const mirror = hunterLaserEmitter(otherSide, "jungle");
  for (let index = 0; index < 3; index++) {
    assert.ok(Math.abs(ports[index].x + mirror[index].x - 2 * bind.bones.root.e) < 1e-7);
    assert.ok(Math.abs(ports[index].y - mirror[index].y) < 1e-7);
  }
  const target = { x: 432, y: 123 };
  const rays = hunterLaserRays(ports, target);
  assert.deepEqual(rays.map(ray => ray.origin), ports);
  assert.deepEqual(rays.map(ray => ray.point), [{ x: 432, y: 115 }, { x: 425, y: 128 }, { x: 439, y: 128 }]);
  assert.deepEqual(target, { x: 432, y: 123 });
});

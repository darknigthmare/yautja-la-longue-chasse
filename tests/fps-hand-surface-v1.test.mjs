import assert from "node:assert/strict";
import test from "node:test";
import {
  huntHandSurfaceV1 as hunt, islesHandSurfaceV1 as isles, resolveFpsHandSurfaceV1 as resolve,
} from "../app/game/fps/fpsHandSurfaceV1.ts";

const condition = { health: 100, maxHealth: 100, reducedGore: false, reducedMotion: false };
const island = { ...condition, sheltered: false, swimming: false, wading: false, secondsSinceContact: Infinity };
const player = { health: 160, maxHealth: 160, x: 0, y: 0, width: 40, height: 80, grounded: true };
const scene = { player, reducedMotion: false, reducedGore: false,
  hazards: [], particles: [], active: hazard => hazard.phase === "active" };
const hit = { x: 20, y: 38.4, fluid: "xenomorph", life: .6, maxLife: .8 };

test("dry, healthy, invalid and fully healed frames skip the extra rendering pass", () => {
  assert.equal(resolve(), null);
  assert.equal(resolve(isles(island)), null);
  assert.equal(resolve(hunt(scene)), null);
  for (const [health, maxHealth] of [[100, 100], [150, 100], [NaN, 100], [-50, NaN], [10, 0]]) {
    assert.equal(resolve({ ...condition, health, maxHealth, weather: "rain", intensity: NaN }), null);
  }
  const state = Object.freeze({ ...condition, health: 36, weather: "rain", intensity: 1.8 });
  const a = resolve(state);
  assert.equal(a.intensity, 1);
  assert.equal(a.injury, .64);
  assert.equal(a.bleed, .8);
  assert.deepEqual(resolve(state), a);
});

test("Isles responds to the actual outdoor climate, shelter, immersion and contact age", () => {
  for (const [climate, weather] of Object.entries({
    pluie: "rain", orage: "rain", tempete: "rain", neige: "snow", blizzard: "snow",
    "tempete-de-sable": "dust", cendres: "ash", brouillard: "fog",
  })) {
    const current = isles({ ...island, climate });
    assert.equal(current.weather, weather);
    assert.ok(current.intensity > 0 && current.intensity <= 1);
    assert.equal(resolve(isles({ ...island, climate, sheltered: true })), null);
  }
  const recent = { ...island, secondsSinceContact: 1 };
  assert.deepEqual(isles(recent).contact, { fluid: "human", strength: .75 });
  assert.ok(isles({ ...recent, climate: "pluie" }).contact.strength < .75);
  assert.equal(isles({ ...recent, swimming: true }).contact, null);
  assert.equal(isles({ ...recent, swimming: true, sheltered: true }).weather, "rain");
  assert.equal(isles({ ...island, wading: true }).weather, "rain");
  for (const secondsSinceContact of [-1, 4, Infinity, NaN])
    assert.equal(isles({ ...island, secondsSinceContact }).contact, null);
});

test("native deposits require actual ground contact or an active overlapping zone", () => {
  const track = { material: "water", x: 0, y: 66, width: 100, height: 50 };
  assert.equal(hunt({ ...scene, track }).weather, "rain");
  assert.equal(resolve(hunt({ ...scene, track, player: { ...player, grounded: false } })), null);
  assert.equal(resolve(hunt({ ...scene, track: { ...track, y: 165 } })), null);
  const hazard = { ...track, kind: "whiteout", phase: "active" };
  for (const zone of [{ ...hazard, x: 40 }, { ...hazard, phase: "telegraph" },
    { ...hazard, phase: "inactive" }, { ...hazard, kind: "laser-grid" }])
    assert.equal(resolve(hunt({ ...scene, hazards: [zone] })), null);
  for (const [kind, weather] of Object.entries({
    whiteout: "snow", "ash-squall": "ash", "glass-storm": "dust", "rogue-wave": "rain", "steam-vent": "fog",
  })) assert.equal(hunt({ ...scene, hazards: [{ ...hazard, kind }] }).weather, weather);
});

test("native contact retains the nearest fresh fluid and ignores scenery stains or distant hits", () => {
  const particles = Object.freeze([{ ...hit, x: 65, fluid: "human" }, hit]);
  const active = hunt({ ...scene, particles });
  assert.equal(active.contact.fluid, "xenomorph");
  assert.ok(Math.abs(active.contact.strength - .75) < 1e-8);
  for (const rejected of [{ settled: true }, { hasSettled: true }, { reduced: true }, { x: 180 },
    { fluid: "mechanical" }, { fluid: undefined }, { life: 0 }, { maxLife: 0 }]) {
    assert.equal(resolve(hunt({ ...scene, particles: [{ ...hit, ...rejected }] })), null);
  }
});

test("reduced gore blocks player and external fluids in both hosts while preserving non-blood feedback", () => {
  const native = hunt({ ...scene, player: { ...player, health: 40 }, particles: [hit], reducedGore: true });
  const coastal = isles({ ...island, health: 25, secondsSinceContact: 0, reducedGore: true });
  for (const state of [native, coastal]) {
    assert.equal(state.contact, null);
    const safe = resolve({ ...state, reducedMotion: true, contact: { fluid: "human", strength: 1 } });
    assert.equal(safe.contact, null);
    assert.equal(safe.bleed, 0);
    assert.equal(safe.injury, .75);
    assert.ok(safe.still);
  }
});

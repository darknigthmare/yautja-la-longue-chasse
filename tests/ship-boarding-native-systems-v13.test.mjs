import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { contents: `
  export * from './app/game/systems/shipBoardingResolutionV2';
  export * from './app/game/systems/shipBoardingNativeSystemsV13';
`, resolveDir: root }, bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const decks = [
  { kind: "airlock", label: "Sas", startX: 0, width: 700 },
  { kind: "cargo-bay", label: "Soute", startX: 700, width: 900 },
  { kind: "engine-room", label: "Machines", startX: 1600, width: 800 },
  { kind: "exit-airlock", label: "Sortie", startX: 2400, width: 700 },
];
function initial(method = null) {
  const world = { width: 3100, floorY: 624, minY: 0,
    player: { x: 2400, y: 504, width: 64, height: 120, velocityY: 0, grounded: true },
    platforms: [], climbables: [], hazards: [] };
  const args = [decks, 25, ...(method ? [method] : []), "stealth", 0,
    { health: 100, maxHealth: 100, energy: 80, maxEnergy: 100 }, [],
    { x: 2432, worldWidth: 3100 }, 100, [], 31, undefined, world];
  const state = method ? m.prepareBoardingEscapeV2(...args) : m.prepareBoardingReturnV2(...args);
  return { ...state, hatchAtV13: 2968, hazards: [], cleared: [] };
}
function place(state, progress) {
  return { ...state, progress, returnBodyV7: { ...state.returnBodyV7,
    x: progress - state.returnBodyV7.width / 2, y: 624 - state.returnBodyV7.height,
    velocityX: 0, velocityY: 0, grounded: true, climbing: false } };
}
const physical = (state, overrides = {}) => ({
  progress: state.progress, atHatch: false, atFloorConsole: true, stationary: true,
  integrity: state.integrity, energyPercent: state.energyPercent, cloaked: state.cloaked,
  crewV6: state.crewV6, captivesV10: state.captivesV10, ...overrides,
});
const step = (state, input = {}, dt = .1, observation = {}) =>
  m.stepBoardingNativeSystemsV13(state, input, dt, physical(state, observation));
function hold(state, input, seconds, observation = {}) {
  for (let remaining = seconds; remaining > 1e-8; remaining -= .1)
    state = step(state, input, Math.min(.1, remaining), observation).state;
  return state;
}

test("V13 ship systems never move the hunter, tick native hazards or synthesize combat", () => {
  const state = { ...initial(), contacts: [{ id: "live-guard", kind: "human", archetype: "rifleman",
    at: 700, healthRatio: 1, damage: 100, status: "active", encounterSeconds: 0, retaliationSeconds: 0 }] };
  const result = step(state, { forward: true, sprint: true, repel: true, cloak: true }, .1);
  assert.equal(result.state.progress, state.progress);
  assert.equal(result.state.returnBodyV7, state.returnBodyV7);
  assert.equal(result.state.nativeElapsedV5, state.nativeElapsedV5);
  assert.equal(result.state.energyPercent, state.energyPercent);
  assert.equal(result.state.cloaked, false);
  assert.equal(result.state.contacts, state.contacts);
  assert.equal(result.pressureDamagePercent, 0);
});

test("V13 native wounds and genuine medical recovery are observed without a second health simulation", () => {
  let state = step(initial(), {}, .1, { integrity: 24, energyPercent: 17 }).state;
  assert.equal(state.integrity, 24);
  state = step(state, {}, .1, { integrity: 70, energyPercent: 12, cloaked: true }).state;
  assert.equal(state.integrity, 70);
  assert.equal(state.energyPercent, 12);
  assert.equal(state.cloaked, true);
});

test("V13 arming needs the actual console, a stationary supported body and an uninterrupted hold", () => {
  const initialState = initial("overload");
  const atConsole = place(initialState, initialState.armingAt - 24);
  for (const observation of [{ atFloorConsole: false }, { stationary: false }, { progress: atConsole.progress + 100 }]) {
    const state = hold(atConsole, { interact: true }, 3, observation);
    assert.equal(state.sabotageArmed, false);
    assert.equal(state.armingSeconds, 0);
  }
  let state = hold(atConsole, { interact: true }, 1);
  assert.ok(state.armingSeconds > .9);
  state = step(state).state;
  assert.equal(state.armingSeconds, 0);
  state = hold(state, { interact: true }, 2.3);
  assert.equal(state.sabotageArmed, true);
  assert.ok(state.secondsLeft > state.secondsTotal - .2);
});

test("V13 an armed reactor cannot be cancelled remotely and keeps counting during disarm attempts", () => {
  const seed = initial("charges");
  const state = { ...place(seed, seed.armingAt + 200), sabotageArmed: true,
    armingSeconds: seed.armingRequiredSeconds, secondsLeft: 20 };
  const result = step(state, { cancelSabotage: true, disarm: true }, .1).state;
  assert.equal(result.mission, "sabotage");
  assert.equal(result.sabotageArmed, true);
  assert.equal(result.disarmHoldSecondsV5, 0);
  assert.equal(result.secondsLeft, 19.9);
});

test("V13 physical disarm still applies atmosphere damage on its completion frame", () => {
  const seed = initial("overload");
  const position = seed.armingAt - 24;
  const state = { ...place(seed, position), sabotageArmed: true,
    armingSeconds: seed.armingRequiredSeconds, disarmHoldSecondsV5: 5.45,
    breaches: [{ id: "reactor-overload", from: position - 20, to: position + 20,
      kind: "vacuum", label: "Brèche", damagePerSecond: 10, oxygenPerSecond: 10, sealRequiredSeconds: 2 }] };
  const result = step(state, { disarm: true }, .1);
  assert.equal(result.state.mission, "return");
  assert.equal(result.state.reactorDisarmedV5, true);
  assert.equal(result.state.secondsLeft, 0);
  assert.equal(result.pressureDamagePercent, 1);
  assert.equal(result.state.integrity, 99);
  assert.equal(result.state.oxygenPercent, 99);
  assert.equal(result.state.breaches, state.breaches);
});

test("V13 a valve hold resets on movement and seals only from its physical floor", () => {
  const seed = initial("charges");
  let state = { ...place(seed, seed.breaches[0].from - 24), sabotageArmed: true,
    armingSeconds: seed.armingRequiredSeconds };
  state = hold(state, { interact: true }, .7);
  assert.ok(state.valveSeconds > .6);
  state = step(state, { interact: true }, .1, { stationary: false }).state;
  assert.equal(state.valveSeconds, 0);
  assert.equal(hold(state, { interact: true }, 4, { atFloorConsole: false }).sealedBreaches.length, 0);
  state = hold(state, { interact: true }, state.breaches[0].sealRequiredSeconds + .1);
  assert.deepEqual(state.sealedBreaches, [state.breaches[0].id]);
});

test("V13 compartment exposure follows real movement in either direction and returns damage once", () => {
  const seed = initial("overload");
  const state = { ...seed, sabotageArmed: true, breaches: [{ id: "reactor-overload", from: 100, to: 150,
    kind: "vacuum", label: "Brèche", damagePerSecond: 20, oxygenPerSecond: 10, sealRequiredSeconds: 2 }] };
  for (const [from, to] of [[75, 175], [175, 75]]) {
    const exposure = m.boardingNativePressureExposureV13(state, from, to, .1);
    assert.equal(exposure.damage, 1);
    assert.equal(exposure.oxygenLoss, .5);
    const result = step({ ...state, progress: from }, {}, .1, { progress: to });
    assert.equal(result.pressureDamagePercent, 1);
    assert.equal(result.state.integrity, 99);
  }
  assert.equal(m.boardingNativePressureExposureV13({ ...state, sealedBreaches: ["reactor-overload"] }, 75, 175, .1).damage, 0);
});

test("V13 native hatch is the original insertion, not the legacy route endpoint", () => {
  let state = place(initial(), 2968);
  assert.ok(state.progress < state.distance);
  state = hold(state, { interact: true }, 1.8, { atHatch: true });
  assert.equal(state.hatchSealed, true);
  assert.equal(state.progress, 2968);
  assert.equal(state.status, "running");
  assert.equal(step(state).state.shipSeparation, 0);
  state = hold(state, { forward: true }, 3);
  assert.equal(state.status, "docked");
  assert.equal(m.boardingEscapeDockedV2(state), true);
});

test("V13 hatch refuses an upper deck, motion, a distant position or an unaccounted passenger", () => {
  const seed = place(initial(), 2968);
  for (const observation of [{ atHatch: false }, { atHatch: true, atFloorConsole: false },
    { atHatch: true, stationary: false }, { atHatch: true, progress: 2300 }]) {
    const state = hold(seed, { interact: true }, 2, observation);
    assert.equal(state.hatchSealed, false);
  }
  const crew = [{ id: "karhek", at: 2700, health: 0, maxHealth: 100, order: "follow", status: "downed" }];
  const state = hold({ ...seed, crewV6: crew }, { interact: true }, 2, { atHatch: true });
  assert.equal(state.hatchSealed, false);
  assert.match(state.event, /acolyte/);
});

test("V13 unarmed sabotage cannot bypass the console by sealing the hatch", () => {
  let state = place(initial("overload"), 2968);
  state = hold(state, { interact: true }, 2, { atHatch: true });
  assert.equal(state.hatchSealed, false);
  state = step(state, { cancelSabotage: true }, .1).state;
  assert.equal(state.mission, "return");
  state = hold(state, { interact: true }, 2, { atHatch: true });
  assert.equal(state.hatchSealed, true);
});

test("V13 closing the hatch is not safety while the armed reactor still has a countdown", () => {
  const state = { ...place(initial("overload"), 2968), sabotageArmed: true,
    hatchSealed: true, hatchSeconds: 1.65, secondsLeft: .05 };
  const result = step(state, { forward: true, sprint: true }, .1).state;
  assert.equal(result.status, "lost");
  assert.equal(result.shipSeparation, 0);
  assert.equal(m.boardingEscapeDockedV2(result), false);
});

test("V13 surviving native guards become evaded only after a real safe separation", () => {
  const state = { ...place(initial(), 2968), hatchSealed: true, hatchSeconds: 1.65,
    contacts: [{ id: "guard", kind: "human", archetype: "rifleman", at: 700,
      healthRatio: .5, damage: 10, status: "active", encounterSeconds: 0, retaliationSeconds: 0 }] };
  assert.equal(step(state).state.contacts[0].status, "active");
  const escaped = hold(state, { forward: true }, 3);
  assert.equal(escaped.status, "docked");
  assert.equal(escaped.contacts[0].status, "evaded");
  assert.equal(escaped.contacts[0].healthRatio, .5);
});

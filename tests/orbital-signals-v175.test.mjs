import assert from "node:assert/strict";
import test from "node:test";
import { firstVoyageAdmissionV173, OWNER, qa, saves, SHIP } from "./helpers/first-interstellar-fixture-v173.mjs";

const signals = qa.load("app/game/systems/orbitalSignalsV175.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const { save } = firstVoyageAdmissionV173();
const context = { ownerCreatedAt: OWNER, ship: routes.spacePersonalShipV159(save) };
const [probe, distress] = signals.orbitalSignalsInV175("system-oseris");
const [winterProbe] = signals.orbitalSignalsInV175("system-nivalis");

function gesture(signal, step, overrides = {}) {
  const { order, position } = signal.steps[step];
  return { kind: "orbital-act", signalId: signal.id, flightHull: SHIP,
    observation: { order, position, aspect: 16 / 9 }, ...overrides };
}
function act(state, action) {
  const result = routes.actSpaceRoutesV159(state, action, context);
  assert.equal(result.accepted, true, result.message);
  return result.state;
}
function refuse(state, action, ctx = context) {
  const result = routes.actSpaceRoutesV159(state, action, ctx);
  assert.equal(result.accepted, false);
  assert.equal(result.changed, false);
  assert.deepEqual(result.state, state);
}
function importCampaign(state) {
  return saves.parseSaveImport(JSON.stringify({ ...save, spaceRoutesV159: state }));
}

test("Les signaux attendent une coque possédée et un geste à portée dans le système réel", () => {
  assert.equal(context.ship.owned, true);
  refuse(null, gesture(probe, 0), { ...context, ship: { ...context.ship, owned: false } });
  refuse(null, gesture(probe, 0), { ...context, ship: { ...context.ship, docked: true } });
  refuse(null, gesture(probe, 0, { flightHull: "other" }));
  refuse(null, gesture(probe, 1));
  refuse(null, gesture(winterProbe, 0));

  const attempt = gesture(probe, 0);
  refuse(null, { ...attempt, observation: { ...attempt.observation, position: { x: 12, y: 78 } } });
  refuse(null, { ...attempt, observation: { ...attempt.observation, aspect: 0.001 } });
  const legacy = routes.createSpaceRoutesV159(OWNER);
  assert.deepEqual(routes.inspectSpaceRoutesV159(legacy, OWNER).state, legacy);
  assert.equal(Object.hasOwn(legacy, "orbitalSignals"), false);
});

test("Sonde et détresse gardent leurs gestes distincts, y compris après export et changement de système", () => {
  let state = act(null, gesture(probe, 0));
  const snapshot = importCampaign(state);
  assert.ok(snapshot.save, snapshot.failure);
  state = snapshot.save.spaceRoutesV159;
  refuse(state, gesture(probe, 2));
  assert.equal(state.orbitalSignals[0].observations.length, 1);
  state = act(state, gesture(probe, 1));
  state = act(state, gesture(probe, 2));
  refuse(state, gesture(probe, 2));

  state = act(state, gesture(distress, 0));
  assert.equal(state.orbitalSignals[1].observations.length, 1);
  state = act(state, { kind: "engage", routeId: "route-oseris-nivalis" });
  refuse(state, gesture(distress, 1));
  while (state.trip) {
    state = act(state, routes.pendingSpaceIncidentV159(state) ? { kind: "choose", option: 0 } : { kind: "advance" });
  }
  assert.equal(state.currentSystemId, "system-nivalis");
  refuse(state, gesture(distress, 1));
  for (let index = 0; index < winterProbe.steps.length; index += 1) {
    state = act(state, gesture(winterProbe, index));
  }
  const reloaded = importCampaign(state);
  assert.deepEqual(reloaded.save.spaceRoutesV159, state);
  assert.deepEqual(state.orbitalSignals.map(receipt => receipt.observations.map(entry => entry.order)), [
    ["analyser", "aligner", "recuperer"], ["analyser"], ["analyser", "aligner", "recuperer"],
  ]);
});

test("L'import refuse les signaux inventés, les gestes hors portée et les reçus dupliqués", () => {
  const original = act(null, gesture(distress, 0));
  for (const mutate of [
    item => { item.orbitalSignals[0].signalId = "absent"; },
    item => { item.orbitalSignals[0].observations[0].position = { x: 0, y: 0 }; },
    item => { item.orbitalSignals.push(structuredClone(item.orbitalSignals[0])); },
    item => { item.orbitalSignals[0].observations.push(item.orbitalSignals[0].observations[0]); },
  ]) {
    const forged = structuredClone(original);
    mutate(forged);
    assert.equal(routes.inspectSpaceRoutesV159(forged, OWNER).status, "invalid-save");
    assert.equal(importCampaign(forged).failure, "invalid-save");
  }
});

test("Le graphe de vol dessert quarante-deux repères distincts, sur écran large et étroit", () => {
  const flight = qa.load("app/game/galaxyFlight.ts");
  const seen = new Set();
  for (const signal of signals.ORBITAL_SIGNALS_V175) {
    for (const step of signal.steps) {
      const id = [signal.systemId, step.position.x, step.position.y].join("/");
      assert(!seen.has(id), id);
      seen.add(id);
      for (const aspect of [390 / 650, 16 / 9]) {
        const position = flight.galaxyFlightPointFromMapPosition(step.position, aspect);
        let ship = flight.engageGalaxyAutopilot(flight.createGalaxyFlightState({
          position: { x: 12 * aspect, y: 78 },
          bounds: { minX: 0, maxX: 100 * aspect, minY: 0, maxY: 100 },
        }), signal.id);
        for (let turn = 0; turn < 3600 && ship.mode === "autopilot"; turn += 1) {
          ship = flight.stepGalaxyFlight(ship, { x: 0, y: 0 }, 16.67, { id: signal.id, position }, {
            bounds: { minX: 4 * aspect, maxX: 96 * aspect, minY: 8, maxY: 82 },
          });
        }
        assert.equal(ship.mode, "manual", id);
        assert(flight.isGalaxyFlightNear(ship.position, position, signals.ORBITAL_SIGNAL_RANGE_V175), id);
      }
    }
  }
  // Four original V175 signals are immutable. SPACE-03 adds one original
  // telemetric, three-gesture patrol per other authored system.
  assert.equal(signals.orbitalSignalsInV175("system-oseris").length, 2);
  assert.equal(signals.orbitalSignalsInV175("system-nivalis").length, 2);
  const registry = qa.load("app/game/galaxyRegistry.ts").GALAXY_SYSTEM_REGISTRY;
  for (const system of registry) {
    assert(signals.orbitalSignalsInV175(system.id).length > 0, system.id);
  }
  assert.equal(signals.ORBITAL_SIGNALS_V175.length, 14);
  assert.equal(seen.size, signals.ORBITAL_SIGNALS_V175.reduce((total, signal) =>
    total + signal.steps.length, 0));
});

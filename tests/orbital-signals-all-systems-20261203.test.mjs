import assert from "node:assert/strict";
import test from "node:test";
import { firstVoyageAdmissionV173, OWNER, qa, saves, SHIP } from "./helpers/first-interstellar-fixture-v173.mjs";

const signals = qa.load("app/game/systems/orbitalSignalsV175.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const registry = qa.load("app/game/galaxyRegistry.ts").GALAXY_SYSTEM_REGISTRY;
const flight = qa.load("app/game/galaxyFlight.ts");
const { save } = firstVoyageAdmissionV173();
const context = { ownerCreatedAt: OWNER, ship: routes.spacePersonalShipV159(save) };
const initial = () => routes.createSpaceRoutesV159(OWNER);
const gesture = (signal, index) => ({ kind: "orbital-act", signalId: signal.id, flightHull: SHIP,
  observation: { order: signal.steps[index].order, position: signal.steps[index].position, aspect: 16 / 9 } });

function act(state, action) {
  const result = routes.actSpaceRoutesV159(state, action, context);
  assert.equal(result.accepted, true, result.message);
  assert.equal(result.changed, true);
  return result.state;
}
function denied(state, action) {
  const result = routes.actSpaceRoutesV159(state, action, context);
  assert.equal(result.accepted, false);
  assert.equal(result.changed, false);
  assert.deepEqual(result.state, state);
}
function reload(state) {
  const imported = saves.parseSaveImport(JSON.stringify({ ...save, spaceRoutesV159: state }));
  assert.ok(imported.save, imported.failure);
  assert.deepEqual(imported.save.spaceRoutesV159, state);
  assert.deepEqual(imported.save.profile, save.profile);
  return imported.save.spaceRoutesV159;
}
function travel(state, destination) {
  const plan = routes.planSpaceRouteV159(state.currentSystemId, destination);
  assert.ok(plan, destination);
  for (const { route } of plan.segments) {
    state = act(state, { kind: "engage", routeId: route.id });
    let count = 0;
    while (state.trip && count++ < 12) {
      state = act(state, routes.pendingSpaceIncidentV159(state) ? { kind: "choose", option: 0 } : { kind: "advance" });
    }
    assert.equal(state.trip, null, route.id);
  }
  assert.equal(state.currentSystemId, destination);
  return state;
}

test("Les douze systèmes reliés ont un signal local, sans créer un monde ou remplacer les quatre reçus historiques", () => {
  assert.equal(registry.length, 12);
  assert.equal(signals.ORBITAL_SIGNALS_V175.length, 14);
  assert.deepEqual(signals.ORBITAL_SIGNALS_V175.slice(0, 4).map(signal => signal.id), [
    "oseris-sonde", "oseris-detresse", "nivalis-sonde", "nivalis-detresse",
  ]);
  assert.equal(new Set(signals.ORBITAL_SIGNALS_V175.map(signal => signal.id)).size, 14);
  for (const system of registry) {
    assert(signals.orbitalSignalsInV175(system.id).length > 0, system.id);
    assert.ok(routes.planSpaceRouteV159("system-oseris", system.id), system.id);
  }
  assert.deepEqual(signals.orbitalSignalsInV175("unknown-system"), []);
});

test("Les quatorze rencontres se jouent après les vrais trajets et survivent à chaque import sans toucher au profil", () => {
  let state = initial();
  let gestures = 0;
  for (const system of registry) {
    const local = signals.orbitalSignalsInV175(system.id);
    if (system.id !== state.currentSystemId) denied(state, gesture(local[0], 0));
    state = travel(state, system.id);
    for (const signal of local) {
      denied(state, gesture(signal, 1));
      for (let index = 0; index < signal.steps.length; index += 1) {
        const action = gesture(signal, index);
        denied(state, { ...action, flightHull: "other-hull" });
        denied(state, { ...action, observation: { ...action.observation, position: { x: 0, y: 0 } } });
        state = reload(act(state, action));
        const receipt = state.orbitalSignals.find(item => item.signalId === signal.id);
        assert.equal(receipt.shipId, SHIP);
        assert.equal(receipt.observations.length, index + 1);
        gestures += 1;
      }
      denied(state, gesture(signal, 2));
    }
  }
  assert.equal(gestures, 42);
  assert.equal(state.orbitalSignals.length, 14);
  assert(state.orbitalSignals.every(receipt => receipt.observations.length === 3));
  assert.deepEqual(signals.readOrbitalSignalJournalV175(state.orbitalSignals), state.orbitalSignals);
});

test("Un ancien journal à quatre signaux reste valide ; le maximum augmenté ne légitime aucune identité ou observation inventée", () => {
  let state = initial();
  for (const systemId of ["system-oseris", "system-nivalis"]) {
    state = travel(state, systemId);
    for (const signal of signals.orbitalSignalsInV175(systemId)) {
      for (let index = 0; index < 3; index += 1) state = act(state, gesture(signal, index));
    }
  }
  assert.equal(state.orbitalSignals.length, 4);
  state = reload(state);
  for (const mutate of [
    journal => journal.push(structuredClone(journal[0])),
    journal => { journal[0].signalId = "invented-signal"; },
    journal => { journal[0].observations[1].order = "recuperer"; },
    journal => { journal[0].observations[0].position.x = 100; },
    journal => { journal[0].observations[0].aspect = Number.NaN; },
  ]) {
    const forged = structuredClone(state);
    mutate(forged.orbitalSignals);
    assert.equal(routes.inspectSpaceRoutesV159(forged, OWNER).status, "invalid-save");
    assert.equal(saves.parseSaveImport(JSON.stringify({ ...save, spaceRoutesV159: forged })).failure, "invalid-save");
  }
});

test("Les quarante-deux repères restent atteignables par le vrai pilote en 1440,390 et320px", () => {
  for (const signal of signals.ORBITAL_SIGNALS_V175) {
    for (const step of signal.steps) {
      for (const aspect of [1440 / 900, 390 / 650, 320 / 650]) {
        const position = flight.galaxyFlightPointFromMapPosition(step.position, aspect);
        let ship = flight.engageGalaxyAutopilot(flight.createGalaxyFlightState({
          position: { x: 12 * aspect, y: 78 },
          bounds: { minX: 0, maxX: 100 * aspect, minY: 0, maxY: 100 },
        }), signal.id);
        for (let frame = 0; frame < 3600 && ship.mode === "autopilot"; frame += 1) {
          ship = flight.stepGalaxyFlight(ship, { x: 0, y: 0 }, 16.67, { id: signal.id, position }, {
            bounds: { minX: 4 * aspect, maxX: 96 * aspect, minY: 8, maxY: 82 },
          });
        }
        assert.equal(ship.mode, "manual", signal.id);
        assert(flight.isGalaxyFlightNear(ship.position, position, signals.ORBITAL_SIGNAL_RANGE_V175), signal.id);
      }
    }
  }
});

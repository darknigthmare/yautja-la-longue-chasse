import test from "node:test";
import assert from "node:assert/strict";
import { homeworldQaModelV64 } from "../scripts/homeworld-qa-model-v64.mjs";

const api = homeworldQaModelV64(process.cwd(), [
  "../../dev/strategic-fixtures.ts", "../../dev/destinations.ts", "../../dev/exercise-fixtures.ts",
  "orbitalSignalsV175.ts", "spaceRoutesV159.ts", "clanWarHeroContractV116.ts",
]);
const owner = "2000-01-02T00:00:00.000Z";

test("every registered orbital system has a native navigation fixture and an admissible isolated ledger", () => {
  assert.equal(api.DEV_ORBITAL_SYSTEMS.length, 12);
  for (const system of api.DEV_ORBITAL_SYSTEMS) {
    const nav = api.devOrbitalNavigation(system.id);
    assert.equal(nav.level, "system");
    assert.equal(nav.systemId, system.id);
    const ledger = api.devOrbitalRoutes(owner, system.id);
    assert.equal(api.inspectSpaceRoutesV159(ledger, owner).status, "valid");
    assert.equal(ledger.location.systemId, system.id);
  }
  assert.throws(() => api.devOrbitalNavigation("missing"), /inconnu/);
  assert.throws(() => api.devOrbitalRoutes(owner, "missing"), /inconnu/);
});

test("orbital test journal survives a system switch without sharing mutable receipts or crossing owners", () => {
  const signal = api.ORBITAL_SIGNALS_V175[0];
  const ship = api.devOrbitalShip();
  let ledger = api.devOrbitalRoutes(owner, signal.systemId);
  for (const step of signal.steps) {
    const update = api.actSpaceRoutesV159(ledger, {
      kind: "orbital-act", signalId: signal.id, flightHull: ship.shipId,
      observation: { order: step.order, position: { ...step.position }, aspect: 16 / 9 },
    }, { ownerCreatedAt: owner, ship });
    assert.equal(update.accepted, true, update.message);
    ledger = update.state;
  }
  const bytes = JSON.stringify(ledger);
  const target = api.DEV_ORBITAL_SYSTEMS.find(system => system.id !== signal.systemId).id;
  const switched = api.devOrbitalRoutes(owner, target, ledger);
  assert.deepEqual(switched.orbitalSignals, ledger.orbitalSignals);
  assert.notEqual(switched.orbitalSignals, ledger.orbitalSignals);
  assert.equal(switched.currentSystemId, target);
  assert.equal(api.inspectSpaceRoutesV159(switched, owner).status, "valid");
  assert.throws(() => api.devOrbitalRoutes("2000-01-03T00:00:00.000Z", target, ledger), /autre essai/);
  assert.equal(JSON.stringify(ledger), bytes);
  assert.equal(api.devOrbitalRoutes(owner, signal.systemId).orbitalSignals, undefined);
});

test("the war exercise imports its real test hunter without borrowing campaign progress", () => {
  const destination = api.resolveDevDestination("dev-war-operations");
  const save = api.prepareDevExercise(api.createDevSave(destination), destination.id);
  const bytes = JSON.stringify(save);
  const hunter = api.importWarHeroHunterV116(save, save.appearance);
  assert.ok(hunter);
  assert.equal(hunter.ownerCreatedAt, save.createdAt);
  assert.deepEqual(hunter.loadout.weaponIds, ["plasma-caster", "smart-disc"]);
  assert.notEqual(hunter.inventory, save.inventory);
  assert.equal(JSON.stringify(save), bytes);
  assert.equal(api.resolveDevDestination("dev-orbital-signals").exercise, "orbital-signals");
});

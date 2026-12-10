import assert from "node:assert/strict";
import test from "node:test";
import { solveEarthField } from "./helpers/earth-field-route.mjs";
import { okavangoAdmissionV171, OWNER, qa, SHIP, saves } from "./helpers/earth-okavango-fixture-v171.mjs";

const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const register = qa.load("app/game/systems/earthFieldJournal.ts");
const hunt = qa.load("app/game/systems/earthFieldHunts.ts");
const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const sundarbans = qa.load("app/game/systems/earthSundarbans.ts");
const field = command => ({ kind: "field-act", command });
const prepare = contractId => ({ kind: "field-prepare", contractId });
const duel = action => ({ kind: "hunt-act", action });

test("Each field hunt requires its original report and yields at most one authenticated trophy after return", () => {
  assert.equal(hunt.EARTH_FIELD_HUNT_CONTRACTS.length, 6);
  for (const contract of hunt.EARTH_FIELD_HUNT_CONTRACTS) {
    assert.equal(register.earthFieldContract(contract.id).hunt.sourceId, contract.prerequisite);
    assert(contract.tiles.every(row => row.length === contract.tiles[0].length), contract.id);
    const journal = register.createEarthFieldJournal();
    assert.equal(register.advanceEarthFieldJournal(journal, prepare(contract.id), []), null, contract.id);
    const route = solveEarthField(engine, contract);
    assert(route, contract.id);
    assert.equal(route.view.hunt.phase, "secured", contract.id);
    assert.equal(route.view.hunt.playerHealth, hunt.EARTH_HUNT_HEALTH);
    assert.equal(route.view.hunt.targetHealth, 0);
    assert.equal(route.orders.at(-1).kind, "extract");
    let next = register.advanceEarthFieldJournal(journal, prepare(contract.id), [contract.prerequisite]);
    for (const command of route.orders.slice(0, -1)) {
      next = register.advanceEarthFieldJournal(next, field(command), [contract.prerequisite]);
      assert(next, contract.id);
    }
    assert.equal(hunt.earthFieldHuntTrophies(next.archives).length, 0, contract.id);
    const final = register.advanceEarthFieldJournal(next, field(route.orders.at(-1)), [contract.prerequisite]);
    assert.equal(final.last.view.stage, "archived");
    assert.equal(hunt.earthFieldHuntTrophies(final.archives).length, contract.hunt.trophy ? 1 : 0);
    if (contract.hunt.trophy) assert.equal(hunt.earthFieldHuntTrophies(final.archives)[0].sourceId, contract.prerequisite);
    assert.equal(register.advanceEarthFieldJournal(final, prepare(contract.id), [contract.prerequisite]), null);
  }
});

test("Reject counterfeit handling and record flight or defeat before a clean retry", () => {
  const contract = register.earthFieldContract("T-CT-02A-chasse");
  const route = solveEarthField(engine, contract);
  const openingIndex = route.orders.findIndex(command => command.kind === "hunt-act");
  let journal = register.advanceEarthFieldJournal(register.createEarthFieldJournal(), prepare(contract.id), [contract.prerequisite]);
  const apply = command => {
    const updated = register.advanceEarthFieldJournal(journal, field(command), [contract.prerequisite]);
    assert(updated, JSON.stringify(command));
    journal = updated;
    return journal.active?.view ?? journal.last.view;
  };
  const reject = command => assert.equal(register.advanceEarthFieldJournal(journal, field(command), [contract.prerequisite]), null);
  assert.equal(engine.readEarthFieldCommand(duel("")), null);
  reject(duel("harvest"));
  for (const command of route.orders.slice(0, openingIndex)) apply(command);
  reject(duel("harvest"));
  reject({ kind: "move", direction: "left" });
  reject({ kind: "extract" });
  assert.equal(apply(duel("strike")).hunt.playerHealth, 2);
  assert.equal(apply(duel("strike")).hunt.playerHealth, 1);
  assert.equal(apply(duel("strike")).hunt.phase, "escaped");
  assert.equal(journal.active, null);
  assert.equal(journal.last.view.stage, "withdrawn");
  assert.deepEqual(hunt.earthFieldHuntTrophies(journal.archives), []);

  const lion = hunt.EARTH_FIELD_HUNT_CONTRACTS[0].hunt;
  let outcome = hunt.createEarthHunt(lion);
  for (let attempt = 0; attempt < 3; attempt++) outcome = hunt.advanceEarthHunt(lion, outcome, "strike");
  assert.equal(outcome.phase, "defeated");

  journal = register.advanceEarthFieldJournal(journal, prepare(contract.id), [contract.prerequisite]);
  assert(journal.active);
  for (const command of route.orders) apply(command);
  assert.equal(hunt.earthFieldHuntTrophies(journal.archives)[0].target, "Viktor Sahl");
});

test("The campaign save replays Sahl through the genuine Sundarbans admission, combat and archive", () => {
  const { save } = okavangoAdmissionV171();
  const access = earth.earthOkavangoAccessV171(save, SHIP);
  assert(access.allowed);
  const storage = new Map();
  const adapter = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  let current = saves.writeSaveWithStatus(save, adapter).save;
  assert(current);
  const play = order => {
    const result = earth.commitEarthOkavangoV171(current.earthV171, order, access);
    assert(result.accepted, JSON.stringify(order) + " " + result.reason);
    const written = saves.writeSaveWithStatus({ ...current, earthV171: result.state }, adapter);
    assert(written.persisted);
    current = written.save;
    return result.view;
  };
  const move = direction => play({ kind: "sundarbans-move", direction });
  const repeat = (count, action) => { for (let i = 0; i < count; i++) action(); };
  const tideHigh = () => sundarbans.sundarbansTide(earth.inspectEarthOkavangoV171(current.earthV171, OWNER).view.sundarbans).high;
  const type = kind => play({ kind: "sundarbans-" + kind });
  const id = "T-CT-02A-chasse";
  assert.equal(earth.commitEarthOkavangoV171(current.earthV171, prepare(id), access).accepted, false);
  type("prepare");
  type("land");
  move("north");
  repeat(5, () => move("east"));
  move("south");
  while (!tideHigh()) type("wait");
  type("listen");
  repeat(3, () => move("east"));
  while (tideHigh()) type("wait");
  move("south");
  type("recon");
  repeat(2, () => move("north"));
  repeat(8, () => move("west"));
  move("south");
  type("extract");
  type("archive");

  const contract = register.earthFieldContract(id);
  const route = solveEarthField(engine, contract);
  play(prepare(id));
  const checkpoint = route.orders.findIndex(command => command.kind === "hunt-act" && command.action === "strike") + 1;
  assert(checkpoint > 0);
  for (const command of route.orders.slice(0, checkpoint)) play(field(command));
  const paused = earth.inspectEarthOkavangoV171(current.earthV171, OWNER).view.field.active.view;
  const forged = { ...current.earthV171, orders: [...current.earthV171.orders, field(duel("harvest"))] };
  assert.equal(earth.inspectEarthOkavangoV171(forged, OWNER).status, "invalid");
  const restored = saves.parseSaveImport(saves.exportSave(current));
  assert.equal(restored.failure, null);
  assert.deepEqual(earth.inspectEarthOkavangoV171(restored.save.earthV171, OWNER).view.field.active.view, paused);
  assert.deepEqual(restored.save.trophies, save.trophies);
  for (const command of route.orders.slice(checkpoint)) play(field(command));
  const archive = saves.parseSaveImport(saves.exportSave(current));
  assert.equal(archive.failure, null);
  assert.deepEqual(hunt.earthFieldHuntTrophies(earth.inspectEarthOkavangoV171(archive.save.earthV171, OWNER).view.field.archives),
    [{ id, sourceId: "T-CT-02A", region: "Sundarbans", target: "Viktor Sahl", title: "Crâne de Viktor Sahl" }]);
  assert.deepEqual(archive.save.missionProgress, save.missionProgress);
  assert.deepEqual(archive.save.firstInterstellarV173, save.firstInterstellarV173);
});

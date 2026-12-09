import assert from "node:assert/strict";
import test from "node:test";
import { solveEarthField } from "./helpers/earth-field-route.mjs";
import { okavangoAdmissionV171, OWNER, qa, SHIP, saves } from "./helpers/earth-okavango-fixture-v171.mjs";

const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const register = qa.load("app/game/systems/earthFieldJournal.ts");
const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const { save } = okavangoAdmissionV171();
const access = earth.earthOkavangoAccessV171(save, SHIP);
assert(access.allowed);
const view = state => earth.inspectEarthOkavangoV171(state, OWNER).view;
const prepare = id => ({ kind: "field-prepare", contractId: id });
const command = value => ({ kind: "field-act", command: value });

test("Le catalogue des 56 contrats et son dossier annexe encode des routes joignables sans cycle", () => {
  const contracts = register.EARTH_FIELD_CONTRACTS;
  assert.equal(contracts.length, 57);
  const catalogue = new Map(contracts.map(route => [route.id, route]));
  const preexisting = new Set(["T-CT-01A", "T-CT-01B", "T-CT-02A", "T-CT-03A"]);
  assert.equal(catalogue.size, contracts.length);
  for (const contract of contracts) {
    assert.match(contract.id, /^T-CT-(?:\d{2}[A-E]|PAT-01)$/);
    assert.equal(contract.goals.length >= 2, true, contract.id);
    const goals = new Set(contract.goals.map(goal => goal.id));
    assert.equal(goals.size, contract.goals.length, contract.id);
    assert(contract.tiles.every(row => row.length === contract.tiles[0].length && /^[#+.]+$/.test(row)), contract.id);
    for (const point of [contract.start, ...contract.exits, ...contract.goals.map(goal => goal.at)]) {
      assert.notEqual(engine.earthFieldTile(contract, point), "#", contract.id + " " + JSON.stringify(point));
    }
    assert(contract.gates?.every(gate => goals.has(gate.after)) ?? true, contract.id);
    for (const goal of contract.goals) assert(!goal.mode || !contract.visorModes || contract.visorModes.includes(goal.mode), contract.id);
    const visited = new Set([contract.id]);
    let dependency = contract.prerequisite;
    while (dependency && !preexisting.has(dependency)) {
      assert(!visited.has(dependency), "Cycle " + contract.id);
      visited.add(dependency);
      const node = catalogue.get(dependency);
      assert(node, "Prérequis absent " + dependency);
      dependency = node.prerequisite;
    }
    if (contract.requiresChoice) {
      const { contractId, goalId, choiceIds } = contract.requiresChoice;
      const goal = catalogue.get(contractId)?.goals.find(element => element.id === goalId);
      assert(choiceIds.length > 0 && choiceIds.every(id => goal?.choices?.some(choice => choice.id === id)), contract.id);
    }
    const path = solveEarthField(engine, contract);
    assert(path, "Le parcours doit revenir sans émission d'image : " + contract.id);
    assert.equal(path.view.stage, "archived");
    assert.deepEqual(path.view.completed, [...goals]);
  }
});

test("Le registre V7 conserve la marche, les choix et le débrief sans modifier les anciens reçus ni le rang", () => {
  assert(earth.earthOkavangoAccessV171(save, SHIP).allowed);
  const contract = register.earthFieldContract("T-CT-04A");
  const route = solveEarthField(engine, contract);
  let state = null;
  const apply = order => {
    const next = earth.commitEarthOkavangoV171(state, order, access);
    assert(next.accepted, next.reason);
    assert(earth.earthOkavangoSuccessorV171(state, next.state, access.fieldAdmission));
    state = next.state;
  };
  const denied = order => assert.equal(earth.commitEarthOkavangoV171(state, order, access).accepted, false);
  denied(prepare("T-CT-02B"));
  denied(prepare("T-CT-07A"));
  denied(prepare("T-CT-13A"));
  denied(prepare("T-CT-19A"));
  denied(prepare("T-CT-01C"));
  apply(prepare(contract.id));
  denied({ kind: "sundarbans-prepare" });
  denied(command({ kind: "extract" }));
  denied(prepare("T-CT-06A"));
  const portion = Math.floor(route.orders.length / 2);
  for (const action of route.orders.slice(0, portion)) apply(command(action));
  const saved = JSON.parse(JSON.stringify({ ...save, earthV171: state }));
  const imported = saves.parseSaveImport(JSON.stringify(saved));
  assert.equal(imported.failure, null);
  assert.deepEqual(view(imported.save.earthV171).field, view(state).field);
  state = imported.save.earthV171;
  for (const action of route.orders.slice(portion)) apply(command(action));
  assert.equal(state.version, 7);
  assert.equal(view(state).field.active, null);
  assert.equal(view(state).field.archives[contract.id].choices.surrender, "spared");
  denied(prepare(contract.id));
  const final = saves.parseSaveImport(JSON.stringify({ ...saved, earthV171: state }));
  assert.equal(final.failure, null);
  assert.deepEqual(final.save.firstInterstellarV173, imported.save.firstInterstellarV173);
  assert.deepEqual(final.save.trophies, imported.save.trophies);
  assert.deepEqual(final.save.missionProgress, imported.save.missionProgress);
  assert.equal(final.save.profile.rankId, imported.save.profile.rankId);
  assert.equal(earth.inspectEarthOkavangoV171({ ...state, version: 6 }, OWNER).status, "invalid");
  assert.equal(earth.inspectEarthOkavangoV171({ ...state, version: 10 }, OWNER).status, "future-version");
});

test("Seules les transmissions de terrain font monter l’Indice, et les dénouements lisent leurs vrais verrous", () => {
  const fixtureAccess = { ...access, fieldAdmission: { rank: "elder", era: "E4" } };
  let state = null;
  const apply = order => {
    const next = earth.commitEarthOkavangoV171(state, order, fixtureAccess);
    assert(next.accepted, next.reason);
    state = next.state;
  };
  const move = direction => command({ kind: "move", direction });
  const denied = order => assert.equal(earth.commitEarthOkavangoV171(state, order, fixtureAccess).accepted, false);
  denied(prepare("T-CT-19A"));
  denied(prepare("T-CT-20A"));
  denied(prepare("T-CT-20B"));
  denied(prepare("T-CT-20D"));
  apply(prepare("T-CT-20C"));
  apply(command({ kind: "withdraw" }));
  assert.equal(Object.keys(view(state).field.archives).length, 0);
  for (let i = 1; i <= 10; i++) {
    apply(prepare("T-CT-05A"));
    apply(move("right"));
    apply(move("right"));
    assert.equal(view(state).field.indice, i * 8);
    apply(command({ kind: "withdraw" }));
  }
  denied(prepare("T-CT-20C"));
  apply(prepare("T-CT-19A"));
  assert.equal(view(state).field.active.contractId, "T-CT-19A");
  assert.equal(view(state).field.indice, 80);
});

test("Les suites de Strand suivent le dernier duel archivé et les anciennes admissions restent rejouables", () => {
  const { earthFieldHuntTrophies } = qa.load("app/game/systems/earthFieldHunts.ts");
  const reconId = "T-CT-17A";
  const chaseId = reconId + "-chasse";
  const recon = solveEarthField(engine, register.earthFieldContract(reconId));
  const chase = register.earthFieldContract(chaseId);
  const route = solveEarthField(engine, { ...chase, hunt: undefined });
  assert(recon && route);
  const encounter = route.orders.findLastIndex(order => order.kind === "interact") + 1;
  assert(encounter > 0);
  const hunt = action => command({ kind: "hunt-act", action });
  const exchanges = ["dodge", "strike", "feint", "strike", "parry", "strike", "dodge", "strike"].map(hunt);
  const elderAccess = { ...access, fieldAdmission: { rank: "elder", era: "E4" } };
  const next = (state, orders) => {
    for (const order of orders) {
      const result = earth.commitEarthOkavangoV171(state, order, elderAccess);
      assert(result.accepted, JSON.stringify(order) + " · " + result.reason);
      state = result.state;
    }
    return state;
  };

  for (const [choice, verdict] of [["honore", "finish"], ["refus", "spare"]]) {
    const returnsAlive = verdict === "spare";
    const original = next(null, [prepare(reconId), ...recon.orders.map(order =>
      command(order.choice ? { ...order, choice } : order))]);
    const pending = next(original, [prepare(chaseId), ...route.orders.slice(0, encounter).map(command), ...exchanges]);
    const decision = next(pending, [hunt(verdict), ...(returnsAlive ? [] : [hunt("identify"), hunt("harvest")])]);
    const retreated = next(decision, [command({ kind: "withdraw" })]);
    const archived = next(decision, route.orders.slice(encounter).map(command));
    const replay = earth.inspectEarthOkavangoV171(JSON.parse(JSON.stringify(archived)), OWNER);
    assert.equal(replay.status, "valid");
    assert.equal(replay.view.field.archives[chaseId].hunt.phase, returnsAlive ? "honored" : "secured");
    assert.deepEqual(earthFieldHuntTrophies(replay.view.field.archives).map(trophy => trophy.title),
      returnsAlive ? [] : ["Crâne de Strand"]);

    for (const id of ["T-CT-17C", "T-CT-20B"]) {
      const enter = state => earth.commitEarthOkavangoV171(state, prepare(id), elderAccess);
      assert.equal(enter(original).accepted, choice === "honore");
      assert.equal(enter(retreated).accepted, choice === "honore");
      assert.equal(enter(archived).accepted, returnsAlive);
      if (returnsAlive) {
        const opened = enter(archived).state;
        assert.equal(opened.orders.at(-1).currentHuntRules, true);
        assert.equal(earth.inspectEarthOkavangoV171(opened, OWNER).status, "valid");
      }
      // Existing saves carried the original reconnaissance rule on unmarked admissions.
      const oldSave = { ...archived, orders: [...archived.orders, prepare(id)] };
      assert.equal(earth.inspectEarthOkavangoV171(oldSave, OWNER).status, choice === "honore" ? "valid" : "invalid");
    }
  }
});

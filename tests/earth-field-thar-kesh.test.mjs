import assert from "node:assert/strict";
import test from "node:test";
import { solveEarthField } from "./helpers/earth-field-route.mjs";
import { okavangoAdmissionV171, OWNER, qa, SHIP } from "./helpers/earth-okavango-fixture-v171.mjs";

const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const register = qa.load("app/game/systems/earthFieldJournal.ts");
const { THAR_KESH_SIGHTING: sighting, tharKeshWitnessFrame } = qa.load("app/game/systems/earthFieldTharKesh.ts");

test("La fenêtre de témoignage exige le bon viseur, le couvert et le passage de la proie", () => {
  const entry = engine.createEarthFieldView(sighting);
  const watch = { ...entry, x: 6, lane: 1, crouched: true, mode: "movement", completed: ["seuil-empreintes"], turn: 4 };
  assert.equal(tharKeshWitnessFrame(sighting.id, entry), null);
  assert.equal(tharKeshWitnessFrame(sighting.id, { ...watch, mode: "thermal" }), null);
  const frame = tharKeshWitnessFrame(sighting.id, watch);
  assert.deepEqual(frame.hunter, frame.quarry);
  assert.equal(engine.earthFieldCanInteract(sighting, { ...watch, turn: 3 }), false);
  assert.equal(engine.earthFieldCanInteract(sighting, { ...watch, crouched: false }), false);
  assert.equal(engine.earthFieldCanInteract(sighting, watch), true);
  const next = engine.advanceEarthField(sighting, watch, { kind: "interact" });
  assert.equal(tharKeshWitnessFrame(sighting.id, next), null);
});

test("Le relevé extrait et rejoué permet le mandat Thar-Kesh aux seuls Anciens", () => {
  const { save } = okavangoAdmissionV171();
  const access = earth.earthOkavangoAccessV171(save, SHIP);
  assert(access.allowed);
  const elder = { ...access, fieldAdmission: { rank: "elder", era: "E4" } };
  const prepare = id => ({ kind: "field-prepare", contractId: id });
  let state = null;
  const act = order => {
    const next = earth.commitEarthOkavangoV171(state, order, elder);
    assert(next.accepted, next.reason);
    state = next.state;
  };
  const inspection = () => earth.inspectEarthOkavangoV171(state, OWNER);
  assert.equal(earth.commitEarthOkavangoV171(state, prepare("T-CT-20D"), elder).accepted, false);
  act(prepare(sighting.id));
  act({ kind: "field-act", command: { kind: "withdraw" } });
  assert.equal(earth.commitEarthOkavangoV171(state, prepare("T-CT-20D"), elder).accepted, false);
  act(prepare(sighting.id));
  const route = solveEarthField(engine, sighting);
  assert(route);
  for (const command of route.orders) act({ kind: "field-act", command });
  const archived = inspection().view.field;
  assert.ok(archived.archives[sighting.id]);
  assert.equal(archived.active, null);
  state = JSON.parse(JSON.stringify(state));
  assert.deepEqual(inspection().view.field, archived);
  assert(register.earthFieldAdmissionBlocker(register.earthFieldContract("T-CT-20D"), { rank: "elite", era: "E4" }));
  act(prepare("T-CT-20D"));
  assert.equal(inspection().view.field.active.contractId, "T-CT-20D");
});

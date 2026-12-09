import test from "node:test";
import assert from "node:assert/strict";
import { homeworldQaModelV64 } from "../scripts/homeworld-qa-model-v64.mjs";
const api = homeworldQaModelV64(process.cwd(), ["earthFieldJournal.ts", "earthFieldContracts.ts"]);
test("a legacy hunt refuses an unrelated gift order without reading a nonexistent field command", () => {
  const contract = api.EARTH_FIELD_ROUTES.find(entry => entry.hunt?.duel?.surrenderRequired && entry.id !== api.EARTH_ARGOS_CONTRACT_ID);
  assert.ok(contract, "a surrender-aware legacy hunt exercises the replay guard");
  const journal = api.createEarthFieldJournal();
  journal.active = { contractId: contract.id, view: api.createEarthFieldView(contract) };
  const before = JSON.stringify(journal);
  assert.equal(api.advanceEarthFieldJournal(journal, { kind: "field-gift", gift: "carver-flintlock" }, [], true), null);
  assert.equal(JSON.stringify(journal), before, "a rejected gift cannot mutate the historical hunt");
});

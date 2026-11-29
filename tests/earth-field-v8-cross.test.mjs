import assert from "node:assert/strict";
import test from "node:test";
import { qa, saves } from "./helpers/earth-okavango-fixture-v171.mjs";
import { admittedEarthArgosFixture, earth, earthArgosCampaign, field, prepare } from "./helpers/earth-argos-fixture.mjs";
import { solveEarthField } from "./helpers/earth-field-route.mjs";

const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const journal = qa.load("app/game/systems/earthFieldJournal.ts");
const hunts = qa.load("app/game/systems/earthFieldHunts.ts");

test("Le même journal garde une prise V7 après ARGOS et admet le duel Thar-Kesh en V8", () => {
  const campaign = earthArgosCampaign({ fixture: admittedEarthArgosFixture(), admitted: true });
  function extract(id) {
    const route = solveEarthField(engine, journal.earthFieldContract(id));
    assert(route, id);
    campaign.apply(prepare(id), ...route.orders.map(field));
    assert.equal(campaign.replay().view.field.archives[id].stage, "archived");
  }
  extract("T-CT-04A");
  extract("T-CT-04B");
  extract("T-CT-04B-chasse");
  assert.equal(campaign.state.version, 7);
  const old = campaign.replay().view.field;
  const trophy = hunts.earthFieldHuntTrophies(old.archives);
  assert.equal(trophy.length, 1);
  assert.equal(trophy[0].sourceId, "T-CT-04B");
  const prior = campaign.state;
  campaign.restore({
    ...prior, version: 8,
    orders: [...prior.orders, { ...prepare("T-CT-19A"), argosCapture: true }, field({ kind: "withdraw" })],
  });
  assert.equal(campaign.state.version, 8);
  assert.deepEqual(campaign.state.orders.slice(0, prior.orders.length), prior.orders);
  assert.equal(earth.inspectEarthOkavangoV171({ ...campaign.state, version: 7 }, campaign.owner).status, "invalid");
  assert.equal(earth.commitEarthOkavangoV171(campaign.state, prepare("T-CT-20D-duel"), campaign.access).accepted, false);
  extract("T-CT-PAT-01");
  extract("T-CT-20D");
  extract("T-CT-20D-duel");
  const result = saves.parseSaveImport(saves.exportSave({ ...campaign.save, earthV171: campaign.state }));
  assert.equal(result.failure, null);
  const restored = earth.inspectEarthOkavangoV171(result.save.earthV171, campaign.owner);
  assert.equal(restored.status, "valid");
  assert.equal(restored.state.version, 8);
  assert.deepEqual(hunts.earthFieldHuntTrophies(restored.view.field.archives), trophy);
  assert.equal(restored.view.field.archives["T-CT-20D-duel"].hunt.phase, "secured");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const output = await build({ stdin: { contents: `
export * from "./app/game/systems/justice.ts";
export * from "./app/game/systems/hunterSocialStandingV1.ts";
export { emptyHonorTribunalV147 } from "./app/game/systems/honorTribunalV147.ts";
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(output.outputFiles[0].text).toString("base64"));

test("birth, bodily appearance, prostheses, low honour and defeats do not create social guilt", () => {
  const justice = api.defaultJusticeProgress();
  const source = { justice, profile: { honor: -500 }, race: "feral", prostheticsV1: { limbs: ["left-arm"] }, failedHunts: 99 };
  const before = JSON.stringify(source);
  const status = api.getHunterSocialStandingV1(source);
  assert.equal(status.badBlood, false);
  assert.equal(status.exile, "none");
  assert.equal(status.clanOfficeAllowed, true);
  assert.equal(status.personalHuntsAllowed, true);
  assert.equal(JSON.stringify(source), before, "derived rights never rewrite a dossier");
});

test("voluntary exile gives independent routes without warrants or official clan authority", () => {
  const justice = api.applyJusticeAction(api.defaultJusticeProgress(), { type: "choose-origin", choice: "rupture" }).progress;
  const status = api.getHunterSocialStandingV1({ justice });
  assert.equal(status.exile, "voluntary");
  assert.equal(status.badBlood, false);
  assert.equal(status.clanOfficeAllowed, false);
  assert.equal(status.clanTrainingAllowed, false);
  assert.equal(status.personalHuntsAllowed, true);
  assert.equal(status.clandestineContacts, true);
  assert.deepEqual(justice.warrants, []);
});

test("a sentenced exile is distinguished from Bad Blood while historical declarations stay effective", () => {
  const tribunal = { ...api.emptyHonorTribunalV147(), exile: { verdictId: "v", definitive: true,
    surrendered: false, previousDeclaration: "recognized", sanctionDeclaration: "exiled" } };
  const save = { justice: api.defaultJusticeProgress(), tribunalV147: tribunal };
  const exiled = api.getHunterSocialStandingV1(save);
  assert.equal(exiled.exile, "sentence");
  assert.equal(exiled.badBlood, false);
  assert.equal(exiled.clanOfficeAllowed, false);
  const legacy = structuredClone(save);
  delete legacy.tribunalV147.exile.sanctionDeclaration;
  assert.equal(api.getHunterSocialStandingV1(legacy).badBlood, true);
  assert.equal("sanctionDeclaration" in legacy.tribunalV147.exile, false);
  const distinctCase = { ...save, justice: { ...save.justice, declaration: "bad-blood" } };
  assert.equal(api.getHunterSocialStandingV1(distinctCase).badBlood, true);
});

test("an acquitted false accusation restores candidature; temporary custody blocks departure without inventing guilt", () => {
  let justice = api.applyJusticeAction(api.defaultJusticeProgress(), { type: "choose-origin", choice: "investigator" }).progress;
  for (const action of [
    { type: "transmit-evidence", evidenceId: "forged-signature", jurisdictionId: "homeworld" },
    { type: "identify", source: "transponder", jurisdictionId: "homeworld" },
    { type: "request-control", jurisdictionId: "homeworld" },
    { type: "answer-control", response: "surrender" },
  ]) justice = api.applyJusticeAction(justice, action).progress;
  const detained = api.getHunterSocialStandingV1({ justice });
  assert.equal(detained.accused, true);
  assert.equal(detained.badBlood, false);
  assert.equal(detained.personalHuntsAllowed, false);
  assert.equal(detained.clanOfficeAllowed, false);
  justice = api.applyJusticeAction(justice, { type: "inspect-alibi" }).progress;
  justice = api.applyJusticeAction(justice, { type: "resolve-case", incidentId: "falsified-mark-case", method: "exoneration" }).progress;
  const cleared = api.getHunterSocialStandingV1({ justice });
  assert.equal(cleared.clanOfficeAllowed, true);
  assert.equal(cleared.personalHuntsAllowed, true);
  assert.equal(cleared.badBlood, false);
});

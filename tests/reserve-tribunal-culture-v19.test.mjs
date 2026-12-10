import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { reserveCampaignFixtureV19 } from "./helpers/reserve-campaign-fixture-v19.mjs";

const qa = homeworldSceneSsrV78();
const api = Object.assign({}, ...["save", "systems/clanLeaderV212", "systems/queenDescent", "systems/endgameV213", "systems/endgameCampaignV213"]
  .map(file => qa.load("app/game/" + file + ".ts")));
const admitted = reserveCampaignFixtureV19(api, { civilians: 2 });
function command(save, action) {
  const result = api.actEndgameV213(save.endgameV213, action, api.endgameContextFromSaveV213(save));
  assert.ok(result.ok, result.message);
  return { ...save, endgameV213: result.state };
}
function decision(masked = true) {
  const save = structuredClone(admitted);
  if (!masked) save.appearance.biomaskId = null;
  return command(save, { type: "arena-start", captive: "civilian" });
}
function disk() {
  const values = new Map(); let blocked = false;
  return { getItem: key => values.get(key) ?? null,
    setItem(key, value) { if (blocked && key === api.SAVE_STORAGE_KEY) throw Error("quota"); values.set(key, value); },
    removeItem: key => values.delete(key), block: value => { blocked = value; } };
}

test("a newly played unarmed arena killing supplies only its actual mask record", () => {
  const before = decision(), after = command(before, { type: "arena", action: "finish" });
  const record = api.endgameArenaInfractionV213(before, after);
  assert.equal(record.kind, "kill-defenseless-or-unworthy");
  assert.deepEqual(record.witnesses, []);
  assert.equal(record.traces.length, 1);
  assert.equal(record.traces[0].kind, "mask-recording");
  assert.match(record.traces[0].label, /civil ne portait aucune arme/);
  assert.equal(after.endgameV213.arenaHunts, before.endgameV213.arenaHunts);
  assert.equal(after.endgameV213.reserve.length, before.endgameV213.reserve.length - 1);
  assert.equal(api.endgameArenaInfractionV213(after, after), null);
  assert.equal(api.endgameArenaInfractionV213(null, after), null);
});

test("an unmasked scene, mercy and an unrelated counter cannot invent a case", () => {
  const unmasked = decision(false), after = command(unmasked, { type: "arena", action: "finish" });
  assert.equal(api.endgameArenaInfractionV213(unmasked, after), null);
  assert.equal(api.endgameArenaInfractionV213(unmasked, { ...after, appearance: admitted.appearance }), null,
    "equipping after the act cannot create a past recording");
  const before = decision();
  assert.equal(api.endgameArenaInfractionV213(before, command(before, { type: "arena", action: "spare" })), null);
  assert.equal(api.endgameArenaInfractionV213(before, { ...before, endgameV213: { ...before.endgameV213, dishonor: 50 } }), null);
  const html = qa.render("app/game/EndgamePanelV213.tsx", { state: unmasked.endgameV213,
    ctx: api.endgameContextFromSaveV213(unmasked), disabled: false, onCommand() {} });
  assert.doesNotMatch(html, /data-earth-duel-biomask/);
  assert.match(html, /aucun enregistrement du masque ne sera ajouté/);
});

test("the source requires the matching campaign, a present captive and the exact played successor", () => {
  const before = decision(), after = command(before, { type: "arena", action: "finish" });
  for (const change of [s => s.createdAt = "2026-12-02T00:00:00.000Z", s => s.endgameV213.owner = "elsewhere",
    s => s.endgameV213.arenaHunts++, s => s.endgameV213.reserve.push("mercenary"),
    s => s.endgameV213.held = {}, s => s.endgameV213.dishonor = -1]) {
    const changed = structuredClone(after); change(changed);
    assert.equal(api.endgameArenaInfractionV213(before, changed), null);
  }
  for (const change of [s => s.clanLeaderV212.leads = false, s => s.endgameV213.reserve = [],
    s => s.endgameV213.arena.view = null, s => s.endgameV213.arena.view.playerHealth = 0,
    s => s.endgameV213.arena.view.exchange = NaN]) {
    const changed = structuredClone(before); change(changed);
    assert.equal(api.endgameArenaInfractionV213(changed, after), null);
  }
});

test("the durable write commits act and case together, with refusal, retry and stale-write protection", () => {
  const storage = disk(), initial = api.writeSaveWithStatus(decision(), storage);
  assert.ok(initial.persisted, initial.failure);
  const request = command(initial.save, { type: "arena", action: "finish" });
  const bytes = storage.getItem(api.SAVE_STORAGE_KEY);
  storage.block(true);
  const failure = api.writeSaveWithStatus(request, storage);
  assert.equal(failure.persisted, false);
  assert.equal(failure.failure, "write-failed");
  assert.equal(storage.getItem(api.SAVE_STORAGE_KEY), bytes);
  storage.block(false);
  const committed = api.writeSaveWithStatus(failure.save, storage);
  assert.ok(committed.persisted, committed.failure);
  assert.equal(committed.save.tribunalV147.infractions.length, 1);
  assert.deepEqual(committed.save.tribunalV147.verdicts, []);
  assert.equal(committed.save.profile.honor, initial.save.profile.honor);
  assert.equal(api.writeSaveWithStatus(request, storage).failure, "save-conflict");
  const repeat = api.writeSaveWithStatus(committed.save, storage);
  assert.ok(repeat.persisted);
  assert.equal(repeat.save.tribunalV147.infractions.length, 1);
  const imported = api.parseSaveImport(api.exportSave(repeat.save));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.tribunalV147, repeat.save.tribunalV147);
  assert.deepEqual(imported.save.endgameV213, repeat.save.endgameV213);
});

test("two distinct acts retain two sources; the existing tribunal alone determines a sentence", () => {
  const storage = disk(); let current = api.writeSaveWithStatus(decision(), storage);
  const honorBefore = current.save.profile.honor;
  for (let index = 0; index < 2; index++) {
    if (index) current = api.writeSaveWithStatus(command(current.save, { type: "arena-start", captive: "civilian" }), storage);
    current = api.writeSaveWithStatus(command(current.save, { type: "arena", action: "finish" }), storage);
    assert.ok(current.persisted, current.failure);
  }
  const sources = current.save.tribunalV147.infractions.map(item => item.traces[0].id);
  assert.deepEqual(sources, ["reserve-unarmed:1", "reserve-unarmed:2"]);
  assert.equal(current.save.profile.honor, honorBefore);
  const acquired = current.save.profile.rankId;
  for (const action of [{ type: "open-trial", infractionId: current.save.tribunalV147.infractions[0].id },
    { type: "hear-accusation" }, { type: "close-evidence" }, { type: "close-witnesses" }, { type: "hear-verdict" }]) {
    const next = api.applyTribunalActionToSaveV147(current.save, action);
    assert.ok(next.result.ok, next.result.message);
    current = api.writeSaveWithStatus({ ...current.save, ...next.update }, storage);
    assert.ok(current.persisted, current.failure);
  }
  assert.equal(current.save.tribunalV147.verdicts[0].honorLost, 500);
  assert.equal(current.save.profile.honor, honorBefore - 500);
  assert.equal(current.save.profile.rankId, acquired);
  assert.ok(current.save.tribunalV147.freeze);
});

test("historical imports and explicit replacement do not create a retroactive accusation", () => {
  const historical = command(decision(), { type: "arena", action: "finish" });
  const parsed = api.parseSaveImport(api.exportSave(historical));
  assert.equal(parsed.failure, null);
  assert.equal(parsed.save.tribunalV147, undefined);
  const fresh = api.writeSaveWithStatus(parsed.save, disk());
  assert.ok(fresh.persisted);
  assert.equal(fresh.save.tribunalV147, undefined);
  const storage = disk();
  assert.ok(api.writeSaveWithStatus(decision(), storage).persisted);
  const replaced = api.replaceSaveWithStatus(parsed.save, storage);
  assert.ok(replaced.persisted, replaced.failure);
  assert.equal(replaced.save.tribunalV147, undefined);
});

test("ordinary writes preserve a recorded unmasked act and a known mask is rendered only when equipped", () => {
  const storage = disk(), initial = api.writeSaveWithStatus(decision(false), storage);
  const result = api.writeSaveWithStatus(command(initial.save, { type: "arena", action: "finish" }), storage);
  assert.ok(result.persisted);
  assert.equal(result.save.tribunalV147, undefined);
  for (const next of [undefined, { ...result.save.endgameV213, dishonor: 0 }]) {
    assert.equal(api.writeSaveWithStatus({ ...result.save, endgameV213: next }, storage).failure, "save-conflict");
  }
  const save = decision();
  const html = qa.render("app/game/EndgamePanelV213.tsx", { state: save.endgameV213,
    ctx: api.endgameContextFromSaveV213(save), disabled: false, onCommand() {} });
  assert.match(html, /data-earth-duel-biomask/);
  assert.match(html, /actes à présenter au tribunal du clan/);
});

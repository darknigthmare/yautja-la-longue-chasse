import assert from "node:assert/strict";
import { test } from "node:test";
import { hall, installTrophy, original, owner, preparedTrophy, qa, saves, styled, time, usage } from "./helpers/trophy-display-v147-fixture.mjs";

const config = qa.load("app/game/systems/trophyDisplayPresentationV147.ts");
const { personalShipTrophyExhibitsV147 } = qa.load("app/game/trophyHallExhibitsV147.ts");
const defaults = config.DEFAULT_TROPHY_DISPLAY_PRESENTATION_V147;
const order = { kind: "style-display", trophyId: original, since: time, expected: defaults, presentation: styled };
const apply = (save, command = order, station = hall) => usage.applyTrophyUsageV147(save, command, time, station);
const assignment = save => save.trophyUsagesV147.assignments[original];

function memoryStorage() {
  const values = new Map();
  return {
    get length() { return values.size; },
    key(index) { return [...values.keys()][index] ?? null; },
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
}

test("legacy installation keeps its shape, all three colors and a support survive a normal confirmed write and reload", () => {
  const older = installTrophy(preparedTrophy(saves.defaultSave(owner)));
  const legacy = saves.parseSaveImport(saves.exportSave(older)).save;
  assert.deepEqual(assignment(legacy), { usage: "displayed", site: "ship", since: time });
  assert.ok(personalShipTrophyExhibitsV147(legacy).find(exhibit => exhibit.id === original)?.image);
  const storage = memoryStorage();
  assert.ok(saves.writeSaveWithStatus(legacy, storage).persisted);
  const dressed = apply(legacy);
  assert.ok(dressed);
  assert.deepEqual(assignment(legacy), { usage: "displayed", site: "ship", since: time });
  const write = saves.writeSaveWithStatus(dressed, storage);
  assert.ok(write.persisted, write.failure);
  const reloaded = saves.loadSaveWithStatus(storage).save;
  assert.deepEqual(assignment(reloaded).presentation, styled);
  assert.deepEqual(personalShipTrophyExhibitsV147(reloaded)[0].presentation, styled);
  assert.deepEqual(reloaded.trophies, legacy.trophies);
  assert.equal(reloaded.profile.honor, legacy.profile.honor);
  assert.deepEqual(usage.communityRespectV147(reloaded), usage.communityRespectV147(legacy));

  const restored = apply(reloaded, { ...order, expected: styled, presentation: defaults });
  assert.deepEqual(assignment(restored), assignment(legacy));
});

test("altering an unavailable installation, invalid color or stale snapshot fails without moving the original", () => {
  const reserve = preparedTrophy(saves.defaultSave(owner));
  const aboard = installTrophy(reserve);
  assert.equal(apply(reserve), null);
  assert.equal(apply(installTrophy(reserve, original, time, "home")), null);
  assert.equal(apply(aboard, order, { ...hall, atPersonalTrophyHall: false }), null);
  assert.equal(apply(aboard, order, { ...hall, personalShipDisplayVisible: false }), null);
  assert.equal(apply(aboard, { ...order, since: owner }), null);
  assert.equal(apply(aboard, { ...order, trophyId: "other-original" }), null);
  assert.equal(apply(aboard, { ...order, presentation: { ...styled, lighting: "url(https://example.org)" } }), null);
  const changed = apply(aboard);
  assert.equal(apply(changed, order), null);

  const moved = usage.applyTrophyUsageV147(changed, { kind: "store", trophyId: original }, time, hall);
  const reinstalled = installTrophy(moved, original, "2026-11-29T00:11:00.000Z");
  assert.equal(assignment(reinstalled).presentation, undefined);
  assert.equal(apply(reinstalled, order), null);
});

test("migration drops malformed or foreign dressing yet retains the same physical trophy and placement", () => {
  const old = installTrophy(preparedTrophy(saves.defaultSave(owner)));
  for (const [invalid, site] of [
    [{ ...styled, support: "#17" }, "ship"],
    [{ ...styled, mount: "invalid" }, "ship"],
    [styled, "base"],
  ]) {
    const imported = JSON.parse(saves.exportSave(old));
    imported.save.trophyUsagesV147.assignments[original] = { ...assignment(old), site, presentation: invalid };
    const loaded = saves.parseSaveImport(JSON.stringify(imported)).save;
    assert.ok(loaded);
    assert.deepEqual(assignment(loaded), { ...assignment(old), site });
    assert.equal(loaded.trophies[0].id, original);
  }
});

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { build } from "esbuild";

const compiled = await build({ stdin: { contents: `
export * from "./app/game/systems/mainMenuSceneV1";
export * from "./app/game/systems/menuSceneKeyV1";
export * from "./app/game/systems/campaignSlots";
export {defaultSave, SAVE_STORAGE_KEY} from "./app/game/save";
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const p = await import("data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].text).toString("base64"));

Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: { async request(_n, _o, callback) { return callback({ name: "lock" }); } } } });

// ---- fixtures -------------------------------------------------------------
const layer = (id, extra = {}) => ({ id, src: `/game/main-menu/v1/x/${id}.webp`, box: [0, 0, 100, 100], z: 0.02, a: { t: "static" }, d: 1, ...extra });
const bg = (id, loc, keys, v, extra = {}) => ({ id, loc, keys, v, layers: [layer("l0-sky"), layer("l1-far", { box: [35, 30, 65, 30], z: 0.07 })], ...extra });
const fixtureData = () => ({ version: 1, defaultId: "MMB-001", backgrounds: [
  bg("MMB-001", "new-game", ["new-game"], "dawn"),
  bg("MMB-002", "new-game", ["new-game"], "night"),
  bg("MMB-018", "homeworld", ["homeworld:port"], "day"),
  bg("MMB-019", "homeworld", ["homeworld:port"], "night"),
  bg("MMB-036", "homeworld", ["homeworld:ash-marches"], "ash-haze"),
  bg("MMB-031", "homeworld", ["homeworld:temple"], "ceremonial-night", { when: 1 }),
  bg("MMB-055", "clan-ship", ["clan-ship:hangar"], "interior"),
  bg("MMB-056", "clan-ship", ["clan-ship:conseil"], "interior"),
  bg("MMB-077", "buried-cradle", ["buried-cradle:roots-fault", "buried-cradle:room:10", "buried-cradle:room:11"], "deep-hive"),
  bg("MMB-095", null, ["isles:calder"], "night-rain"),
  { ...bg("MMB-090", "deck", ["deck:warp:w-03"], "misty-morning"), layers: [layer("l0-sky", { d: undefined })] },
] });
const day = (key, resumeLocation, seed = "1:2026-12-01T10:00:00.000Z") => ({ menuSceneKey: key, resumeLocation, isNight: false, seed });

// ---- selection ------------------------------------------------------------
test("selection_exact_key_picks_matching_background", () => {
  const data = fixtureData();
  const scene = p.selectMainMenuSceneV1(day("homeworld:ash-marches", "homeworld"), { data });
  assert.equal(scene.backgroundId, "MMB-036");
  assert.equal(scene.source, "key");
  assert.equal(scene.layers.length, 2);
  assert.equal(scene.layers[0].sky, true);
  assert.equal(scene.layers[1].sky, false);
});

test("selection_range_alias_and_prefix_match_finer_keys", () => {
  const data = fixtureData();
  const room = p.selectMainMenuSceneV1(day("buried-cradle:room:10", "buried-cradle"), { data });
  const deeper = p.selectMainMenuSceneV1(day("clan-ship:conseil:balcony", "clan-ship"), { data });
  assert.equal(room.backgroundId, "MMB-077");
  assert.equal(deeper.backgroundId, "MMB-056");
});

test("selection_unknown_key_falls_back_to_resume_location", () => {
  const data = fixtureData();
  const scene = p.selectMainMenuSceneV1(day("clan-ship:unknown-room", "clan-ship"), { data });
  assert.equal(scene.source, "location");
  assert.ok(["MMB-055", "MMB-056"].includes(scene.backgroundId));
});

test("selection_without_location_match_falls_back_to_default_then_village", () => {
  const data = fixtureData();
  const toDefault = p.selectMainMenuSceneV1(day(null, "wolf-castle"), { data });
  const noDefault = p.selectMainMenuSceneV1(day(null, "wolf-castle"), { data: { ...data, defaultId: "MMB-404" } });
  assert.equal(toDefault.backgroundId, "MMB-001");
  assert.equal(toDefault.source, "default");
  assert.equal(noDefault.backgroundId, null);
  assert.equal(noDefault.source, "fallback");
  assert.deepEqual(noDefault.layers, []);
  assert.equal(noDefault.fallbackSrc, "/game/prologue/v47/village.png");
});

test("selection_skips_when_conditions_and_undelivered_layers", () => {
  const data = fixtureData();
  const conditional = p.selectMainMenuSceneV1(day("homeworld:temple", "homeworld"), { data });
  const undelivered = p.selectMainMenuSceneV1(day("deck:warp:w-03", "deck"), { data });
  const forced = p.selectMainMenuSceneV1(day("deck:warp:w-03", "deck"), { data, includeUndelivered: true });
  assert.notEqual(conditional.backgroundId, "MMB-031");
  assert.notEqual(undelivered.backgroundId, "MMB-090");
  assert.equal(forced.backgroundId, "MMB-090");
});

test("selection_prefers_night_variant_at_night_and_day_variant_by_day", () => {
  const data = fixtureData();
  for (const seed of ["a", "b", "c", "d", "e"]) {
    assert.equal(p.selectMainMenuSceneV1({ menuSceneKey: "homeworld:port", resumeLocation: "homeworld", isNight: true, seed }, { data }).backgroundId, "MMB-019");
    assert.equal(p.selectMainMenuSceneV1({ menuSceneKey: "homeworld:port", resumeLocation: "homeworld", isNight: false, seed }, { data }).backgroundId, "MMB-018");
  }
  assert.equal(p.selectMainMenuSceneV1({ menuSceneKey: "isles:calder", isNight: false, seed: "x" }, { data }).backgroundId, "MMB-095");
});

test("selection_is_stable_for_a_seed_and_spreads_across_seeds", () => {
  const data = fixtureData();
  const input = seed => ({ menuSceneKey: null, resumeLocation: "homeworld", isNight: false, seed });
  const first = p.selectMainMenuSceneV1(input("2:2026-12-04T08:00:00.000Z"), { data }).backgroundId;
  const again = p.selectMainMenuSceneV1(input("2:2026-12-04T08:00:00.000Z"), { data }).backgroundId;
  const seen = new Set(Array.from({ length: 40 }, (_, i) => p.selectMainMenuSceneV1(input(`seed-${i}`), { data }).backgroundId));
  assert.equal(first, again);
  assert.equal(p.stableHashV1("abc"), p.stableHashV1("abc"));
  assert.ok(seen.size >= 2, [...seen].join());
});

test("actor_layers_follow_variant_visibility_sibling_night_art_and_path", () => {
  const walk = { fromX: 52, toX: 70, s: 9, loop: "pingpong", pause: 3, dir: "right" };
  const data = { version: 1, defaultId: "MMB-001", backgrounds: [{ id: "MMB-001", loc: "new-game", keys: ["new-game"], v: "dawn", layers: [
    layer("l0-sky", { ns: "/game/main-menu/v1/mmb-002/l0-sky.webp" }),
    layer("ac1-walker", { box: [52, 64, 3, 8], a: { t: "sheet", frames: 8, fps: 10, loop: "loop" }, path: walk }),
    layer("ac2-bats", { vis: "night" }),
    layer("ac3-parrots", { vis: "day", path: { ...walk, toX: 52 } }),
  ] }] };
  const byDay = p.selectMainMenuSceneV1(day(null, "new-game"), { data });
  assert.deepEqual(byDay.layers.map(l => l.id), ["l0-sky", "ac1-walker", "ac3-parrots"]);
  assert.equal(byDay.layers[0].nightSrc, null);
  assert.deepEqual(byDay.layers[1].path, walk);
  assert.equal(byDay.layers[2].path, null, "a path that goes nowhere is dropped");
  const atNight = p.selectMainMenuSceneV1({ ...day(null, "new-game"), isNight: true }, { data });
  assert.deepEqual(atNight.layers.map(l => l.id), ["l0-sky", "ac1-walker", "ac2-bats"]);
  assert.equal(atNight.layers[0].nightSrc, "/game/main-menu/v1/mmb-002/l0-sky.webp");
});

test("actor_walk_keyframes_cover_pingpong_turns_and_wrap_pauses", () => {
  const pingpong = p.actorWalkKeyframesV1({ fromX: 52, toX: 70, s: 9, loop: "pingpong", pause: 3, dir: "right" }, 3);
  assert.equal(pingpong.durationMs, 24000);
  assert.deepEqual(pingpong.keyframes.map(k => +k.offset.toFixed(3)), [0, 0.375, 0.5, 0.5, 0.875, 1]);
  assert.equal(pingpong.keyframes[1].transform, "translateX(600.000%) scaleX(1)");
  assert.equal(pingpong.keyframes[3].transform, "translateX(600.000%) scaleX(-1)");
  assert.equal(pingpong.keyframes[5].transform, "translateX(0%) scaleX(-1)");
  const wrap = p.actorWalkKeyframesV1({ fromX: 90, toX: -10, s: 20, loop: "wrap", pause: 5, dir: "left" }, 5);
  assert.equal(wrap.durationMs, 25000);
  assert.deepEqual(wrap.keyframes.map(k => [k.offset, k.opacity]), [[0, 1], [0.8, 1], [0.8, 0], [1, 0]]);
  assert.equal(wrap.keyframes[1].transform, "translateX(-2000.000%) scaleX(-1)");
  assert.equal(p.actorWalkKeyframesV1({ fromX: 0, toX: 10, s: 4, loop: "wrap", pause: 0, dir: "right" }, 2).keyframes.length, 2);
});

test("night_hour_uses_local_time_window", () => {
  assert.equal(p.isMenuNightV1(new Date(2026, 11, 5, 21, 0)), true);
  assert.equal(p.isMenuNightV1(new Date(2026, 11, 5, 5, 59)), true);
  assert.equal(p.isMenuNightV1(new Date(2026, 11, 5, 6, 0)), false);
  assert.equal(p.isMenuNightV1(new Date(2026, 11, 5, 19, 59)), false);
});

test("generated_runtime_data_without_delivered_art_falls_back_to_village", () => {
  const scene = p.selectMainMenuSceneV1(day("homeworld:port", "homeworld"));
  const forced = p.selectMainMenuSceneV1(day("homeworld:port", "homeworld"), { includeUndelivered: true });
  assert.equal(scene.source, "fallback");
  assert.deepEqual(scene.layers, []);
  assert.ok(["MMB-018", "MMB-019"].includes(forced.backgroundId));
  assert.ok(forced.layers.every(l => l.src.startsWith("/game/main-menu/v1/")));
});

test("generated_runtime_data_is_current_with_manifest", () => {
  const manifest = JSON.parse(fs.readFileSync("art-source/main-menu-backgrounds-v1/manifest.v1.json", "utf8"));
  const data = JSON.parse(fs.readFileSync("app/game/data/mainMenuSceneV1.json", "utf8"));
  assert.deepEqual(data.backgrounds.map(b => b.id), manifest.backgrounds.map(b => b.id));
  assert.ok(data.backgrounds.every(b => b.keys.every(k => p.isMenuSceneKeyV1(k))));
});

// ---- key grammar and derivation -------------------------------------------
test("menu_scene_key_grammar_rejects_malformed_values", () => {
  for (const ok of ["homeworld", "homeworld:ash-marches", "buried-cradle:room:07", "deck:warp:w-01"]) assert.equal(p.isMenuSceneKeyV1(ok), true, ok);
  for (const bad of ["", "Homeworld", "home world", "a::b", ":a", "a:", "a/b", "<script>", "é", "x".repeat(65), 42, null, {}]) assert.equal(p.isMenuSceneKeyV1(bad), false, String(bad));
});

test("derive_menu_scene_key_uses_finest_available_state", () => {
  assert.equal(p.deriveMenuSceneKeyV1({ location: "homeworld", screen: "homeworld-region-v68", homeworldRegionId: "ash-marches" }), "homeworld:ash-marches");
  assert.equal(p.deriveMenuSceneKeyV1({ location: "clan-ship", clanShipStatus: "aboard", clanShipRoomId: "conseil" }), "clan-ship:conseil");
  assert.equal(p.deriveMenuSceneKeyV1({ location: "clan-ship", clanShipStatus: "approach", clanShipRoomId: "hangar" }), "clan-ship:status:approach");
  assert.equal(p.deriveMenuSceneKeyV1({ location: "deck", screen: "trophies" }), "deck:trophy-hall");
  assert.equal(p.deriveMenuSceneKeyV1({ location: "buried-cradle", cradleCheckpointId: "07" }), "buried-cradle:room:07");
  assert.equal(p.deriveMenuSceneKeyV1({ location: "planet-arrival", planetId: "oseris-iv" }), "planet-arrival:oseris-iv");
  assert.equal(p.deriveMenuSceneKeyV1({ location: "game-reserve", gameReserveId: "vharuun-lookout-expedition" }), "game-reserve:vharuun:lookout");
  assert.equal(p.deriveMenuSceneKeyV1({ location: "wolf-castle", wolfCastleRoomId: "Bad Room" }), "wolf-castle");
  assert.equal(p.deriveMenuSceneKeyV1({ location: "prologue", screen: "prologue" }), "prologue");
});

// ---- persistence on campaign checkpoints ----------------------------------
const owner = "2026-09-01T12:00:00.000Z";
function store(entries = []) {
  const values = new Map(entries);
  return { values, getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: key => { values.delete(key); } };
}
async function slotStore() {
  const campaign = p.defaultSave(owner);
  const s = store([[p.SAVE_STORAGE_KEY, JSON.stringify(campaign)]]);
  const migrated = await p.migrateLegacyCampaignSlot(s);
  assert.equal(migrated.ok, true, migrated.message);
  return s;
}
const slotDoc = s => JSON.parse(s.getItem(p.campaignSlotStorageKey(1)));
const lastSummary = s => { const slot = p.loadCampaignSlots(s).slots[0]; return slot.checkpoints.find(c => c.id === slot.lastCheckpointId); };
const advance = (s, seconds) => { const save = JSON.parse(s.getItem(p.SAVE_STORAGE_KEY)); save.profile.playTimeSeconds = seconds; s.values.set(p.SAVE_STORAGE_KEY, JSON.stringify(save)); };

test("checkpoint_round_trip_keeps_menu_scene_key_in_slot_summary", async () => {
  const s = await slotStore();
  advance(s, 120);
  assert.equal(lastSummary(s).resumeLocation, "deck");
  const result = await p.saveCampaignCheckpoint(1, { kind: "manual", index: 1, expectedRevision: slotDoc(s).revision, menuSceneKey: "deck:trophy-hall" }, s);
  assert.equal(result.ok, true, result.message);
  assert.equal(result.checkpoint.menuSceneKey, "deck:trophy-hall");
  assert.equal(lastSummary(s).menuSceneKey, "deck:trophy-hall");
  assert.equal(slotDoc(s).checkpoints.find(c => c.id === "manual-1").menuSceneKey, "deck:trophy-hall");
});

test("checkpoint_without_menu_scene_key_and_legacy_documents_stay_valid", async () => {
  const s = await slotStore();
  const legacy = slotDoc(s);
  assert.equal("menuSceneKey" in legacy.checkpoints[0], false);
  const result = await p.saveCampaignCheckpoint(1, { kind: "manual", index: 2, expectedRevision: legacy.revision }, s);
  assert.equal(result.ok, true, result.message);
  assert.equal(p.loadCampaignSlots(s).slots[0].status, "ready");
  assert.equal("menuSceneKey" in lastSummary(s), false);
});

test("unchanged_autosave_still_records_a_changed_menu_scene_key", async () => {
  const s = await slotStore();
  const before = slotDoc(s).revision;
  const result = await p.saveCampaignCheckpoint(1, { kind: "auto", expectedRevision: before, menuSceneKey: "deck:armory" }, s);
  assert.equal(result.ok, true, result.message);
  assert.equal(lastSummary(s).menuSceneKey, "deck:armory");
  const same = await p.saveCampaignCheckpoint(1, { kind: "auto", expectedRevision: slotDoc(s).revision, menuSceneKey: "deck:armory" }, s);
  assert.equal(same.ok, true);
  assert.equal(slotDoc(s).revision, before + 1);
});

test("menu_scene_key_naming_another_resume_location_is_dropped_but_free_keys_kept", async () => {
  const s = await slotStore();
  const stale = await p.saveCampaignCheckpoint(1, { kind: "manual", index: 4, expectedRevision: slotDoc(s).revision, menuSceneKey: "clan-ship:conseil" }, s);
  const free = await p.saveCampaignCheckpoint(1, { kind: "manual", index: 5, expectedRevision: slotDoc(s).revision, menuSceneKey: "isles:calder" }, s);
  assert.equal(stale.ok && free.ok, true);
  assert.equal("menuSceneKey" in slotDoc(s).checkpoints.find(c => c.id === "manual-4"), false);
  assert.equal(slotDoc(s).checkpoints.find(c => c.id === "manual-5").menuSceneKey, "isles:calder");
});

test("malformed_menu_scene_key_option_is_not_persisted", async () => {
  const s = await slotStore();
  const result = await p.saveCampaignCheckpoint(1, { kind: "manual", index: 3, expectedRevision: slotDoc(s).revision, menuSceneKey: "Bad Key<>" }, s);
  assert.equal(result.ok, true, result.message);
  assert.equal("menuSceneKey" in slotDoc(s).checkpoints.find(c => c.id === "manual-3"), false);
});

test("imported_slot_document_with_malformed_menu_scene_key_is_rejected", async () => {
  const s = await slotStore();
  const good = slotDoc(s);
  for (const bad of ["Homeworld", "x".repeat(65), "a b", 12, null]) {
    const tampered = { ...good, checkpoints: good.checkpoints.map(c => ({ ...c, menuSceneKey: bad })) };
    const imported = store([[p.campaignSlotStorageKey(1), JSON.stringify(tampered)]]);
    const slot = p.loadCampaignSlots(imported).slots[0];
    assert.equal(slot.status, "blocked", String(bad));
    assert.equal(slot.failure, "invalid-slot", String(bad));
  }
  const accepted = store([[p.campaignSlotStorageKey(1), JSON.stringify({ ...good, checkpoints: good.checkpoints.map(c => ({ ...c, menuSceneKey: "isles:calder" })) })]]);
  assert.equal(p.loadCampaignSlots(accepted).slots[0].status, "ready");
});

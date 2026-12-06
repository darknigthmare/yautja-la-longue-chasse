import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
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

// ---- runtime fields and animation helpers ---------------------------------
test("runtime_lighting_dims_extras_at_night_keeps_emissive_and_fades_lights_by_day", () => {
  const data = { version: 1, defaultId: "MMB-001", backgrounds: [{ id: "MMB-001", loc: "new-game", keys: ["new-game"], v: "dawn", layers: [
    layer("l0-sky"),
    layer("a1-smoke", { nb: 0.55, o: 0.5 }),
    layer("a2-lamps", { nb: 1, dop: 0.5 }),
  ] }] };
  const byDay = p.selectMainMenuSceneV1(day(null, "new-game"), { data });
  const atNight = p.selectMainMenuSceneV1({ ...day(null, "new-game"), isNight: true }, { data });
  assert.deepEqual(byDay.layers.map(l => [l.brightness, l.opacity]), [[1, 1], [1, 0.5], [1, 0.5]]);
  assert.deepEqual(atNight.layers.map(l => [l.brightness, l.opacity]), [[1, 1], [0.55, 0.5], [1, 1]]);
});

test("instances_expand_to_copies_with_their_tints_speeds_and_seeded_frame_offsets", () => {
  const sheet = { t: "sheet", frames: 8, fps: 8, loop: "pingpong", off: "random" };
  const data = { version: 1, defaultId: "MMB-001", backgrounds: [{ id: "MMB-001", loc: "new-game", keys: ["new-game"], v: "dawn", layers: [
    layer("l0-sky"),
    layer("a1-banners", { box: [50, 16, 40, 22], a: sheet, tint: "#ffffff", inst: [[50, 18, 5.6, 20], [66, 16, 5.6, 20], [84, 18, 5.6, 20]], tints: ["#4e6a72", "#8a3a2a"], mir: 1, sc: 0.8, pv: "50% 0%" }),
    layer("a2-fog", { a: { t: "scroll", dir: "left", pxs: 6 }, inst: [[0, 25, 100, 25], [0, 50, 100, 25]], ip: [6, 12] }),
    layer("a3-torch", { a: { ...sheet, off: 3 } }),
  ] }] };
  const scene = p.selectMainMenuSceneV1(day(null, "new-game"), { data });
  const banners = scene.layers.filter(l => l.baseId === "a1-banners");
  assert.deepEqual(banners.map(l => l.id), ["a1-banners~0", "a1-banners~1", "a1-banners~2"]);
  assert.deepEqual(banners.map(l => l.tint), ["#4e6a72", "#8a3a2a", "#ffffff"]);
  assert.deepEqual(banners[1].box, [66, 16, 5.6, 20]);
  assert.ok(banners.every(l => l.mirror && l.scale === 0.8 && l.pivot === "50% 0%" && l.frameOffset >= 0 && l.frameOffset < 8));
  const again = p.selectMainMenuSceneV1(day(null, "new-game"), { data });
  assert.deepEqual(again.layers.map(l => l.frameOffset), scene.layers.map(l => l.frameOffset), "random offsets are seeded");
  assert.deepEqual(scene.layers.filter(l => l.baseId === "a2-fog").map(l => l.animation.pxs), [6, 12]);
  assert.equal(scene.layers.find(l => l.id === "a3-torch").frameOffset, 3);
  assert.equal(p.sheetFrameOffsetV1({ t: "sheet", frames: 6, fps: 4, loop: "loop", off: 8 }, "x"), 2);
  assert.equal(p.sheetFrameOffsetV1({ t: "static" }, "x"), 0);
});

test("walker_sheet_holds_frame_zero_while_the_actor_pauses", () => {
  const walk = { fromX: 52, toX: 70, s: 2, loop: "pingpong", pause: 1, dir: "right" };
  const { keyframes, durationMs } = p.walkerSheetKeyframesV1(walk, { frames: 4, fps: 2, loop: "loop" });
  assert.equal(durationMs, p.actorWalkKeyframesV1(walk, 3).durationMs);
  const frameAt = seconds => { // value held at time t (step-end keyframes)
    const offset = seconds * 1000 / durationMs;
    return [...keyframes].reverse().find(k => k.offset <= offset + 1e-9).transform;
  };
  assert.equal(frameAt(0), "translateX(0%)");
  assert.equal(frameAt(0.5), "translateX(-25%)");
  assert.equal(frameAt(1.5), "translateX(-75%)");
  assert.equal(frameAt(2.4), "translateX(0%)", "first pause holds frame 0");
  assert.equal(frameAt(3.5), "translateX(-25%)", "walks again on the way back");
  assert.equal(frameAt(5.5), "translateX(0%)", "second pause holds frame 0");
  assert.ok(keyframes.every((k, i) => i === 0 || k.offset >= keyframes[i - 1].offset) && keyframes.at(-1).offset === 1);
  assert.ok(keyframes.every(k => k.easing === "step-end"));
  const pingpong = p.walkerSheetKeyframesV1({ ...walk, loop: "wrap", pause: 0 }, { frames: 4, fps: 4, loop: "pingpong" });
  assert.deepEqual(pingpong.keyframes.slice(0, 7).map(k => k.transform.match(/-?[\d.]+/)[0]), ["0", "-25", "-50", "-75", "-50", "-25", "0"]);
});

test("sheet_drift_travels_off_frame_wraps_and_returns_to_its_box", () => {
  const right = p.sheetDriftKeyframesV1([55, 15, 10, 8], 40);
  assert.equal(Math.round(right.durationMs), Math.round(110 / 100 * 2560 / 40 * 1000));
  assert.deepEqual(right.keyframes.map(k => k.transform), ["translateX(0%)", "translateX(450%)", "translateX(-650%)", "translateX(0%)"]);
  assert.equal(right.keyframes[1].offset, right.keyframes[2].offset);
  const left = p.sheetDriftKeyframesV1([55, 15, 10, 8], -4);
  assert.deepEqual(left.keyframes.map(k => k.transform), ["translateX(0%)", "translateX(-650%)", "translateX(450%)", "translateX(0%)"]);
});

test("scroll_layout_slides_exactly_one_tile_per_cycle", () => {
  const fog = p.scrollLayoutV1({ t: "scroll", dir: "left", pxs: 10, tile: [2048, 512] }, [0, 25, 100, 25]);
  // box 2560x360 px, tile scaled to the box height: 1440x360 px
  assert.equal(fog.tileH, 100);
  assert.ok(Math.abs(fog.width - (2560 + 1440) / 2560 * 100) < 1e-3);
  assert.ok(Math.abs(-fog.to[0] - fog.tileW) < 1e-3, "translation equals one tile");
  assert.deepEqual(fog.from, [0, 0]);
  assert.equal(fog.durationS, 144);
  const rain = p.scrollLayoutV1({ t: "scroll", dir: "down", pxs: 1200, ang: 12, tile: [1024, 1024], both: 1 }, [0, 0, 100, 100]);
  assert.equal(rain.oversize, 1.6);
  assert.equal(rain.angle, 12);
  assert.deepEqual(rain.to, [0, 0], "down scrolls toward 0");
  assert.ok(rain.from[1] < 0 && Math.abs(-rain.from[1] - rain.tileH) < 1e-3);
  assert.ok(Math.abs(rain.durationS - 1024 / 1200) < 1e-3);
  assert.equal(p.scrollLayoutV1({ t: "scroll", dir: "up", pxs: 0 }, [0, 0, 10, 10]).durationS, 0);
});

test("pulse_keyframes_breathe_flicker_seeded_sweep_and_scale", () => {
  const breath = p.pulseKeyframesV1({ t: "pulse", min: 0.6, max: 1, s: 6 }, "a");
  assert.deepEqual(breath.keyframes.map(k => k.opacity), [0.6, 1, 0.6]);
  assert.equal(breath.durationMs, 6000);
  const flicker = p.pulseKeyframesV1({ t: "pulse", min: 0.5, max: 1, s: 0.15, irr: 1 }, "seed");
  assert.deepEqual(flicker, p.pulseKeyframesV1({ t: "pulse", min: 0.5, max: 1, s: 0.15, irr: 1 }, "seed"));
  assert.notDeepEqual(flicker.keyframes, p.pulseKeyframesV1({ t: "pulse", min: 0.5, max: 1, s: 0.15, irr: 1 }, "other").keyframes);
  assert.equal(flicker.keyframes.length, 9);
  assert.ok(flicker.keyframes.every(k => k.opacity >= 0.5 && k.opacity <= 1));
  assert.equal(flicker.keyframes.at(-1).offset, 1);
  assert.equal(p.pulseKeyframesV1({ t: "pulse", min: 0.3, max: 1, s: 3, seq: 1 }, "a").sweep, true);
  const egg = p.pulseKeyframesV1({ t: "pulse", min: 0.85, max: 1, s: 2.4, sc: [1, 1.03] }, "a");
  assert.deepEqual(egg.keyframes.map(k => k.transform), ["scale(1)", "scale(1.03)", "scale(1)"]);
});

test("events_fire_on_seeded_timers_with_their_motion", () => {
  const every = [10, 25];
  const delays = [0, 1, 2, 3].map(n => p.eventDelayMsV1("seed:a1", every, n));
  assert.deepEqual(delays, [0, 1, 2, 3].map(n => p.eventDelayMsV1("seed:a1", every, n)));
  assert.ok(delays.every(ms => ms >= 10000 && ms <= 25000));
  assert.ok(new Set(delays).size > 1);
  const flash = p.eventPlanV1({ t: "event", every, dur: 0.4, grid: [4, 1], flash: 1 }, [70, 20, 10, 18], "s", 0);
  assert.equal(flash.restOpacity, 0);
  assert.equal(flash.keyframes[0].opacity, 0);
  assert.equal(flash.keyframes.at(-1).opacity, 0);
  assert.ok(flash.cell >= 0 && flash.cell < 4);
  const cells = new Set(Array.from({ length: 20 }, (_, n) => p.eventPlanV1({ t: "event", every, dur: 0.4, grid: [4, 1], rnd: 1 }, [0, 0, 10, 10], "s", n).cell));
  assert.ok(cells.size > 1, "random cell changes between firings");
  const ship = p.eventPlanV1({ t: "event", every, dur: 12, from: 65, to: 100 }, [70, 20, 10, 6], "s", 0);
  assert.equal(ship.durationMs, 12000);
  assert.equal(ship.keyframes[0].transform, "translateX(-50%)");
  assert.equal(ship.keyframes.at(-1).transform, "translateX(300%)");
  const xeno = p.eventPlanV1({ t: "event", every, dur: 6, frames: 8, fps: 10, from: 40, to: 75 }, [48, 52, 10, 8], "s", 0);
  assert.equal(xeno.sheet.iterations, 8);
  assert.equal(xeno.sheet.durationMs, 800);
  const steam = p.eventPlanV1({ t: "event", every, dur: 10 / 12, frames: 10, fps: 12 }, [72, 42, 5, 8], "s", 0);
  assert.equal(steam.sheet.iterations, 1);
  assert.equal(steam.durationMs, steam.sheet.durationMs);
  const beast = p.eventPlanV1({ t: "event", every, dur: 6, fade: [0, 0.5, 0] }, [64, 22, 22, 30], "s", 0);
  assert.deepEqual(beast.keyframes.map(k => [k.offset, k.opacity]), [[0, 0], [0.5, 0.5], [1, 0]]);
  const wall = p.eventPlanV1({ t: "event", every, dur: 4, ty: 12 }, [35, 20, 20, 50], "s", 0);
  assert.equal(wall.restOpacity, 1, "a sliding wall stays visible between slides");
  assert.equal(wall.keyframes[1].transform, "translateY(24%)");
  const glint = p.eventPlanV1({ t: "event", every, dur: 0.6 }, [62, 30, 6, 8], "s", 0);
  assert.deepEqual(glint.keyframes.map(k => k.opacity), [0, 1, 0]);
  assert.equal(glint.cell, null);
});

test("emitters_share_a_capped_budget_and_lay_out_seeded_particles", () => {
  assert.deepEqual(p.allocateParticlesV1([10, 20]), [10, 20]);
  const capped = p.allocateParticlesV1([40, 40, 30, 1]);
  assert.ok(capped.reduce((a, b) => a + b, 0) <= p.MAIN_MENU_PARTICLE_CAP_V1);
  assert.ok(capped.every(n => n >= 1));
  assert.ok(p.allocateParticlesV1(Array(100).fill(5)).reduce((a, b) => a + b, 0) <= 80);
  const dust = { t: "emitter", count: 40, cell: "dust", flow: "left", grid: [4, 4], cells: [0, 9] };
  const layout = p.emitterParticlesV1("scene:fx-dust", 12, dust);
  assert.deepEqual(layout, p.emitterParticlesV1("scene:fx-dust", 12, dust));
  assert.notDeepEqual(layout, p.emitterParticlesV1("scene:fx-other", 12, dust));
  assert.ok(layout.every(q => [0, 9].includes(q.cell) && q.size >= 8 && q.size <= 18));
  for (const flow of ["left", "right", "up", "down", "wander", "swarm", "twinkle", "burst"]) {
    for (const t of [0, 1.3, 17, 240]) for (const q of layout) {
      const state = p.particleStateV1(q, { ...dust, flow }, t);
      assert.ok(state.alpha >= 0 && state.alpha <= 1, `${flow} alpha`);
      assert.ok(Number.isFinite(state.x) && Number.isFinite(state.y), flow);
      if (["left", "right", "up", "down"].includes(flow)) assert.ok(state.x > -0.1 && state.x < 1.1 && state.y > -0.1 && state.y < 1.1, `${flow} stays in its box`);
    }
  }
  const left = layout[0];
  assert.ok(p.particleStateV1(left, dust, 1).x !== p.particleStateV1(left, dust, 0).x, "particles move");
  const burst = { t: "emitter", count: 20, cell: "ember", flow: "burst", grid: [4, 4], cells: [1, 10], period: 1, delay: 0.625 };
  assert.ok(p.particleStateV1(layout[0], burst, 0.65).alpha > 0.8, "the burst starts on the synced frame");
  assert.equal(p.particleStateV1(layout[0], burst, 0.625 + 0.7).alpha, 0, "and is over before the next one");
});

test("reduced_motion_freezes_the_scene_without_particles_or_events", () => {
  const layers = [
    { id: "fx-dust", animation: { t: "emitter", count: 60 } },
    { id: "fx-embers", animation: { t: "emitter", count: 50 } },
    { id: "a1-lightning", animation: { t: "event", every: [8, 20], dur: 0.4 } },
    { id: "fx-flash", animation: { t: "event", every: [8, 20], dur: 0.25, sync: "a1-lightning" } },
    { id: "l0-sky", animation: { t: "drift", axis: "x", px: 12, s: 90 } },
  ];
  const full = p.sceneMotionPlanV1(layers, false);
  assert.equal(full.animate, true);
  assert.ok(Object.values(full.particles).reduce((a, b) => a + b, 0) <= 80);
  assert.deepEqual(Object.keys(full.particles), ["fx-dust", "fx-embers"]);
  assert.deepEqual(full.events, ["a1-lightning"], "a synced event follows its target instead of its own timer");
  assert.deepEqual(p.sceneMotionPlanV1(layers, true), { animate: false, particles: {}, events: [] });
});

// ---- generator mapping on a fixture manifest -------------------------------
test("generator_maps_every_animation_type_and_runtime_field_of_a_v2_fixture", () => {
  const generator = path.resolve("scripts/generate-main-menu-scene-v1.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mmb-scene-fixture-"));
  try {
    const put = file => { fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); fs.writeFileSync(path.join(dir, file), "x"); };
    for (const file of ["l0-sky.webp", "l0-sky.night.webp", "a1-banner.sheet.webp", "a3-lights.webp", "a4-smith.sheet.webp", "a6-holo.webp"]) put(`public/game/main-menu/v1/mmb-001/${file}`);
    for (const file of ["sh-01-particles.webp", "sh-02-fog-band.webp", "sh-04-rain.webp", "sh-10-clan-banner.sheet.webp", "sh-11-holo-scan.webp", "sh-13-hunter-crouched.sheet.webp"]) put(`public/game/main-menu/v1/shared/${file}`);
    const shared = (id, extra) => ({ id, file: `public/game/main-menu/v1/shared/${id}.webp`, ...extra });
    const manifest = { version: 2, sharedLibrary: [
      shared("sh-01-particles", { grid: [4, 4], animation: { type: "emitter" } }),
      shared("sh-02-fog-band", { size: [2048, 512], animation: { type: "scroll", pxPerS: 10, dir: "left" } }),
      shared("sh-04-rain", { size: [1024, 1024], tileable: "both", animation: { type: "scroll", pxPerS: 900, dir: "down", angleDeg: 6 } }),
      { ...shared("sh-10-clan-banner", { cell: [256, 512], pivot: "top centre", animation: { type: "sheet", frames: 8, fps: 8, loop: "pingpong" } }), file: "public/game/main-menu/v1/shared/sh-10-clan-banner.sheet.webp" },
      shared("sh-11-holo-scan", { size: [512, 512], tileable: "both", animation: { type: "scroll", pxPerS: 20, dir: "up" } }),
      { ...shared("sh-13-hunter-crouched", { cell: [512, 512], pivot: "knee and foot bottom centre", animation: { type: "sheet", frames: 6, fps: 4, loop: "pingpong" } }), file: "public/game/main-menu/v1/shared/sh-13-hunter-crouched.sheet.webp" },
      shared("sh-15-ship-flyby", { animation: { type: "event", everyS: [45, 120], drift: { axis: "x", fromPct: 0, toPct: 100, s: 40 } } }),
      shared("sh-16-lightning", { grid: [4, 1], animation: { type: "event", everyS: [8, 20], flashFrames: 2, afterglowFrames: 1 } }),
      { id: "sh-19-cloak-shimmer", animation: { type: "shader", effect: "cloak" } },
      { id: "sh-20-heat-haze", animation: { type: "shader", effect: "heat-haze" } },
    ], backgrounds: [{ id: "MMB-001", place: { resumeLocation: "new-game", detail: null }, variant: "dawn", layers: [
      { id: "l0-sky", box: [0, 0, 100, 100], depth: 0.02, animation: { type: "drift", axis: "x", px: 12, s: 90 }, variant: "day", file: "public/game/main-menu/v1/mmb-001/l0-sky.webp" },
      { id: "l0-sky", box: [0, 0, 100, 100], depth: 0.02, animation: { type: "drift", axis: "x", px: 12, s: 90 }, variant: "night", file: "public/game/main-menu/v1/mmb-001/l0-sky.night.webp" },
      { id: "a1-banners", box: [50, 16, 40, 22], depth: 0.07, ref: "sh-10-clan-banner", animation: { type: "sheet", frames: 8, fps: 8, loop: "pingpong", offsetFrames: "random" }, tints: ["#4e6a72", "#8a3a2a"], instances: [[50, 18], [66, 16]], variant: "both", runtime: { night: { brightness: 0.55 } } },
      { id: "a2-fog", box: [0, 25, 100, 50], depth: 0.12, ref: "sh-02-fog-band", animation: { type: "scroll", pxPerS: [6, 12], dir: "left" }, instances: [[0, 25], [0, 50]], tint: "#9a6a44", variant: "both" },
      { id: "a2-rain", box: [0, 0, 100, 100], depth: 0.35, ref: "sh-04-rain", animation: { type: "scroll", pxPerS: 1200, dir: "down", angleDeg: 12 }, opacity: 0.7, variant: "both" },
      { id: "a3-lights", box: [35, 20, 65, 35], depth: 0.06, file: "public/game/main-menu/v1/mmb-001/a3-lights.webp", animation: { type: "pulse", min: 0.5, max: 1, s: 3, irregular: true }, variant: "both", visibleIn: ["night"], runtime: { day: { brightness: 1, opacity: 0.5 } } },
      { id: "a4-smith", box: [60, 40, 10, 20], depth: 0.2, file: "public/game/main-menu/v1/mmb-001/a4-smith.sheet.webp", animation: { type: "sheet", frames: 8, fps: 8, loop: "loop" }, mirror: true, scale: 0.8, variant: "both", runtime: { night: { brightness: 1 } } },
      { id: "fx-sparks", box: [60, 35, 25, 25], depth: 0.2, ref: "sh-01-particles", animation: { type: "emitter", count: 20, cell: "ember", flow: "burst", syncTo: "a4-smith:frame5" }, tint: "#ffc070", variant: "both" },
      { id: "fx-flyby", box: [0, 15, 15, 6], depth: 0.07, ref: "sh-15-ship-flyby", animation: { type: "event", everyS: [30, 80] }, variant: "both" },
      { id: "a5-lightning", box: [70, 20, 10, 18], depth: 0.05, ref: "sh-16-lightning", animation: { type: "event", everyS: [10, 25] }, variant: "both" },
      { id: "fx-flash", box: [0, 0, 100, 100], depth: 0.02, file: "public/game/main-menu/v1/mmb-001/fx-flash.webp", animation: { type: "event", syncTo: "a5-lightning", durS: 0.25 }, variant: "both" },
      { id: "fx-haze", box: [0, 20, 100, 25], depth: 0.08, ref: "sh-20-heat-haze", animation: { type: "shader", effect: "heat-haze" }, variant: "both" },
      { id: "a6-holo", box: [62, 22, 16, 22], depth: 0.2, file: "public/game/main-menu/v1/mmb-001/a6-holo.webp", animation: { type: "pulse", min: 0.7, max: 1, s: 2.5, rotateDegPerS: 6 }, overlay: "sh-11-holo-scan", variant: "both" },
      { id: "a7-cloaked", box: [70, 30, 8, 14], depth: 0.2, ref: "sh-13-hunter-crouched", animation: { type: "sheet", frames: 6, fps: 4, loop: "pingpong", shader: "cloak" }, opacity: 0.35, overlay: "sh-19-cloak-shimmer", variant: "both" },
      { id: "a8-searchlight", box: [45, 5, 40, 45], depth: 0.1, file: "public/game/main-menu/v1/mmb-001/a8-searchlight.webp", animation: { type: "drift", rotateDeg: 40, s: 9, pivot: "bottom" }, variant: "both" },
      { id: "a9-flyers", box: [55, 15, 10, 8], depth: 0.06, ref: "sh-13-hunter-crouched", animation: { type: "sheet", frames: 6, fps: 10, loop: "loop", drift: { axis: "x", pxPerS: 40 } }, variant: "both" },
    ] }] };
    fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(manifest));
    const out = path.join(dir, "scene.json");
    execFileSync(process.execPath, [generator, "--manifest", path.join(dir, "manifest.json"), "--out", out], { cwd: dir, stdio: "pipe" });
    const layers = Object.fromEntries(JSON.parse(fs.readFileSync(out, "utf8")).backgrounds[0].layers.map(l => [l.id, l]));
    assert.deepEqual(Object.keys(layers), ["l0-sky", "a1-banners", "a2-fog", "a2-rain", "a3-lights", "a4-smith", "fx-sparks", "fx-flyby", "a5-lightning", "fx-flash", "fx-haze", "a6-holo", "a7-cloaked", "a8-searchlight", "a9-flyers"]);
    assert.equal(layers["l0-sky"].n, 1);
    assert.deepEqual(layers["a1-banners"].a, { t: "sheet", frames: 8, fps: 8, loop: "pingpong", off: "random" });
    assert.deepEqual(layers["a1-banners"].inst, [[50, 18, 5.625, 20], [66, 16, 5.625, 20]], "copies keep the 256x512 cell aspect");
    assert.deepEqual(layers["a1-banners"].tints, ["#4e6a72", "#8a3a2a"]);
    assert.equal(layers["a1-banners"].pv, "50% 0%");
    assert.equal(layers["a1-banners"].nb, 0.55);
    assert.deepEqual(layers["a2-fog"].a, { t: "scroll", dir: "left", pxs: 6, tile: [2048, 512] });
    assert.deepEqual(layers["a2-fog"].ip, [6, 12]);
    assert.deepEqual(layers["a2-fog"].inst, [[0, 25, 100, 25], [0, 50, 100, 25]]);
    assert.equal(layers["a2-fog"].tint, "#9a6a44");
    assert.deepEqual(layers["a2-rain"].a, { t: "scroll", dir: "down", pxs: 1200, ang: 12, tile: [1024, 1024], both: 1 });
    assert.equal(layers["a2-rain"].o, 0.7);
    assert.deepEqual(layers["a3-lights"].a, { t: "pulse", min: 0.5, max: 1, s: 3, irr: 1 });
    assert.equal(layers["a3-lights"].dop, 0.5);
    assert.equal(layers["a3-lights"].vis, "night");
    assert.equal(layers["a4-smith"].mir, 1);
    assert.equal(layers["a4-smith"].sc, 0.8);
    assert.equal(layers["a4-smith"].nb, 1, "emissive layers stay bright at night");
    assert.deepEqual(layers["fx-sparks"].a, { t: "emitter", count: 20, cell: "ember", flow: "burst", grid: [4, 4], cells: [1, 10], period: 1, delay: 0.625 });
    assert.equal(layers["fx-sparks"].src, "/game/main-menu/v1/shared/sh-01-particles.webp");
    assert.equal(layers["fx-sparks"].d, 1);
    assert.deepEqual(layers["fx-flyby"].a, { t: "event", every: [30, 80], dur: 40, from: 0, to: 100 }, "shared drift merged under the layer");
    assert.equal(layers["fx-flyby"].d, undefined, "undelivered art stays flagged");
    assert.deepEqual(layers["a5-lightning"].a, { t: "event", every: [10, 25], dur: 0.4, grid: [4, 1], flash: 1 });
    assert.deepEqual(layers["fx-flash"].a, { t: "event", every: [20, 40], dur: 0.25, sync: "a5-lightning" });
    assert.deepEqual(layers["fx-haze"], { id: "fx-haze", src: "", box: [0, 20, 100, 25], z: 0.08, a: { t: "shader", fx: "heat-haze" }, d: 1 });
    assert.deepEqual(layers["a6-holo"].a, { t: "pulse", min: 0.7, max: 1, s: 2.5, rot: 6 });
    assert.deepEqual(layers["a6-holo"].ov, { src: "/game/main-menu/v1/shared/sh-11-holo-scan.webp", tile: [512, 512], pxs: 20, dir: "up" });
    assert.equal(layers["a7-cloaked"].fx, "cloak");
    assert.equal(layers["a7-cloaked"].ov, undefined, "the cloak overlay is a shader, not an image");
    assert.equal(layers["a7-cloaked"].pv, "50% 100%");
    assert.deepEqual(layers["a8-searchlight"].a, { t: "drift", axis: "x", px: 0, s: 9, rot: 40 });
    assert.equal(layers["a8-searchlight"].pv, "50% 100%");
    assert.equal(layers["a9-flyers"].a.dx, 40);
    // The runtime takes the generated data as is.
    const scene = p.selectMainMenuSceneV1({ menuSceneKey: null, resumeLocation: "new-game", isNight: true, seed: "s" }, { data: JSON.parse(fs.readFileSync(out, "utf8")), includeUndelivered: true });
    assert.equal(scene.backgroundId, "MMB-001");
    assert.deepEqual(scene.layers.filter(l => l.baseId === "a1-banners").map(l => l.tint), ["#4e6a72", "#8a3a2a"]);
    assert.equal(scene.layers.find(l => l.id === "a1-banners~0").brightness, 0.55);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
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

// Main-menu backgrounds V2 (GPT Image plan, day + night, plate-first, living actors): manifest.v2.json + generation-queue.v2.jsonl.
// Each check runs on the real data (must pass) and on a deliberately broken fixture (must fail),
// so every assertion is proven able to fail.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  checkBackgroundCount, checkDayNightPairs, checkUniqueFiles, checkSceneKeys,
  checkQueueMatchesManifest, checkQueueOrder, checkPromptSyntax, checkNativeSizes, checkPlateFirst, checkActors, checkAll, NATIVE
} from "../scripts/menu-backgrounds-v2-checks.mjs";
import {
  parseArgs, selectLines, requestFields, DEFAULT_MODEL, EDIT_IMAGE_FIELD, ledgerEntry, mergeLedger, needsExport, exportLine
} from "../scripts/generate-menu-backgrounds-v2.mjs";
import { build, stripLead, canonResolver } from "../scripts/build-menu-backgrounds-v2.mjs";

const DIR = "art-source/main-menu-backgrounds-v1";
const loadManifest = () => JSON.parse(fs.readFileSync(`${DIR}/manifest.v2.json`, "utf8"));
const loadQueue = () => fs.readFileSync(`${DIR}/generation-queue.v2.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const M = loadManifest();
const Q = loadQueue();
/** Fresh deep copy so a fixture never leaks into another test. */
const clone = (x) => structuredClone(x);
const roleLayer = (m, bgId, layerId, variant) => m.backgrounds.find((b) => b.id === bgId).layers.find((l) => l.id === layerId && l.variant === variant);

test("v2 manifest parses, v1 is kept, 100 backgrounds MMB-001..100", () => {
  // Arrange
  const v1 = JSON.parse(fs.readFileSync(`${DIR}/manifest.v1.json`, "utf8"));
  // Act
  const errors = checkBackgroundCount(M);
  // Assert
  assert.equal(M.version, 2);
  assert.equal(v1.version, 1);
  assert.deepEqual(errors, []);
});

test("background count check fails on a broken fixture", () => {
  const broken = clone({ backgrounds: M.backgrounds.slice(0, 99) });
  assert.match(checkBackgroundCount(broken).join("\n"), /expected 100 backgrounds, got 99/);
  const renamed = clone({ backgrounds: M.backgrounds });
  renamed.backgrounds[4].id = "MMB-999";
  assert.match(checkBackgroundCount(renamed).join("\n"), /background #5 is MMB-999, expected MMB-005/);
});

test("every role layer l0-l3 has a day and a night variant with distinct .night.webp file", () => {
  assert.deepEqual(checkDayNightPairs(M), []);
});

test("day/night check fails when a night counterpart is missing or shares the day file", () => {
  // Arrange
  const missing = clone({ backgrounds: [M.backgrounds[54]] });
  missing.backgrounds[0].layers = missing.backgrounds[0].layers.filter((l) => !(l.id === "l2-mid" && l.variant === "night"));
  const shared = clone({ backgrounds: [M.backgrounds[54]] });
  const night = shared.backgrounds[0].layers.find((l) => l.id === "l0-sky" && l.variant === "night");
  night.file = shared.backgrounds[0].layers.find((l) => l.id === "l0-sky" && l.variant === "day").file;
  // Act + Assert
  assert.match(checkDayNightPairs(missing).join("\n"), /MMB-055\/l2-mid: missing night counterpart/);
  assert.match(checkDayNightPairs(shared).join("\n"), /MMB-055\/l0-sky: day and night share/);
});

test("generated layers have unique runtime files and source PNGs", () => {
  assert.deepEqual(checkUniqueFiles(M), []);
});

test("unique files check fails on a duplicated output", () => {
  const broken = clone(M);
  roleLayer(broken, "MMB-098", "l1-far", "night").file = roleLayer(broken, "MMB-098", "l1-far", "day").file;
  assert.match(checkUniqueFiles(broken).join("\n"), /file public\/game\/main-menu\/v1\/mmb-098\/l1-far\.webp used by/);
});

test("menuSceneKey is unique, game-grammar compliant and keeps resumeLocation as fallback", () => {
  // Act
  const errors = checkSceneKeys(M);
  const keys = M.backgrounds.map((b) => b.menuSceneKey);
  // Assert
  assert.deepEqual(errors, []);
  assert.equal(new Set(keys).size, 100);
  assert.equal(M.menuSceneKeys.length, 100);
  for (const k of M.menuSceneKeys) assert.equal(typeof k.verified, "boolean", k.id);
  assert.ok(M.backgrounds.every((b) => "resumeLocation" in b.place));
});

test("scene key check fails on duplicate, malformed and non-prefix place keys", () => {
  const dup = clone({ backgrounds: M.backgrounds.slice(0, 2) });
  dup.backgrounds[1].menuSceneKey = dup.backgrounds[0].menuSceneKey;
  dup.backgrounds[1].menuPlaceKey = dup.backgrounds[0].menuSceneKey;
  assert.match(checkSceneKeys(dup).join("\n"), /used by MMB-001 and MMB-002/);
  const bad = clone({ backgrounds: [M.backgrounds[87]] });
  bad.backgrounds[0].menuSceneKey = "deck:warp~W-01";
  assert.match(checkSceneKeys(bad).join("\n"), /bad menuSceneKey deck:warp~W-01/);
  const place = clone({ backgrounds: [M.backgrounds[18]] });
  place.backgrounds[0].menuPlaceKey = "homeworld:market";
  assert.match(checkSceneKeys(place).join("\n"), /is not a prefix of homeworld:port:night/);
});

test("queue lines match the manifest one to one", () => {
  // Act
  const errors = checkQueueMatchesManifest(M, Q);
  const generated = M.backgrounds.flatMap((b) => [...b.plates, ...b.layers.filter((l) => l.generated)]).length
    + M.sharedLibrary.filter((s) => s.generated).length + M.actorLibrary.filter((a) => a.generated).length;
  // Assert
  assert.deepEqual(errors, []);
  assert.equal(Q.length, generated);
  assert.equal(Q.length, M.counts.total);
});

test("queue/manifest check fails on a changed prompt, a missing line and an extra line", () => {
  const q = clone(Q);
  q[10].prompt += " extra";
  const removed = q.splice(20, 1)[0];
  q.push({ ...clone(Q[0]), id: "MMB-777/l0-sky@day" });
  const text = checkQueueMatchesManifest(M, q).join("\n");
  assert.match(text, new RegExp(`${q[10].id.replace(/[/@]/g, ".")} prompt differs`));
  assert.match(text, new RegExp(`missing ${removed.id.replace(/[/@]/g, ".")}`));
  assert.match(text, /MMB-777\/l0-sky@day not in manifest/);
});

test("pilots come first and every edit follows the line producing its input", () => {
  // Act
  const errors = checkQueueOrder(Q);
  const pilotBgs = new Set(Q.filter((x) => x.pilot && x.backgroundId).map((x) => x.backgroundId));
  // Assert
  assert.deepEqual(errors, []);
  assert.deepEqual([...pilotBgs].sort(), ["MMB-001", "MMB-002", "MMB-055", "MMB-072", "MMB-095", "MMB-098"]);
  assert.deepEqual(M.pilots, ["MMB-001", "MMB-055", "MMB-072", "MMB-095", "MMB-098"]);
  for (const id of M.pilots) {
    const b = M.backgrounds.find((x) => x.id === id);
    const pair = b.nightPolicy.startsWith("pair:") ? b.nightPolicy.slice(5) : id;
    const variants = new Set(Q.filter((x) => x.backgroundId === id || x.backgroundId === pair).map((x) => x.variant));
    assert.ok(variants.has("day") && variants.has("night"), `${id} pilot has day and night requests`);
  }
});

test("order check fails when a pilot line follows a non-pilot line or an edit precedes its input", () => {
  const late = clone(Q);
  late.push({ ...late.shift() });
  assert.match(checkQueueOrder(late).join("\n"), new RegExp(`pilot MMB-001/plate@day at line ${Q.length} after non-pilot line`));
  const edit = clone(Q);
  const i = edit.findIndex((x) => x.endpoint === "edits");
  edit.unshift(edit.splice(i, 1)[0]);
  assert.match(checkQueueOrder(edit).join("\n"), /needs .* before it is produced/);
});

test("prompts use plain 'Avoid:' sentences, never negative-prompt syntax", () => {
  assert.deepEqual(checkPromptSyntax(Q), []);
  assert.ok(Q.every((x) => !/negative prompt/i.test(x.prompt)));
});

test("prompt syntax check fails on negative-prompt syntax, placeholders and missing Avoid", () => {
  const q = clone(Q.slice(0, 4));
  q[0].prompt += "\nNegative prompt: blurry";
  q[1].prompt += " {RIG}";
  q[2].prompt = q[2].prompt.replace(/\nAvoid: [^\n]+/, "");
  q[3].prompt += " --no text";
  const text = checkPromptSyntax(q).join("\n");
  assert.match(text, new RegExp(`${q[0].id}: negative-prompt syntax`));
  assert.match(text, new RegExp(`${q[1].id}: unresolved placeholder`));
  assert.match(text, new RegExp(`${q[2].id}: missing 'Avoid`));
  assert.match(text, new RegExp(`${q[3].id}: negative-prompt syntax`));
});

test("every request uses a GPT Image native size and transparent|opaque background", () => {
  assert.deepEqual(checkNativeSizes(Q), []);
  assert.deepEqual([...new Set(Q.map((x) => x.size))].sort(), [...NATIVE].sort());
  assert.ok(Q.filter((x) => x.layerId === "l0-sky").every((x) => x.background === "opaque"));
  assert.ok(Q.filter((x) => /^l[1-3]-/.test(x.layerId)).every((x) => x.background === "transparent"));
});

test("native size check fails on 2048x512 and on a bad background", () => {
  const q = clone(Q.slice(0, 2));
  q[0].size = "2048x512";
  q[1].background = "auto";
  const text = checkNativeSizes(q).join("\n");
  assert.match(text, /size 2048x512 is not a GPT Image native size/);
  assert.match(text, /background auto/);
});

test("files on disk are exactly what the builder produces", () => {
  // Act
  const { manifest, lines } = build();
  // Assert
  assert.deepEqual(checkAll(manifest, lines), []);
  assert.equal(JSON.stringify(manifest, null, 1) + "\n", fs.readFileSync(`${DIR}/manifest.v2.json`, "utf8"));
  assert.equal(lines.map((x) => JSON.stringify(x)).join("\n") + "\n", fs.readFileSync(`${DIR}/generation-queue.v2.jsonl`, "utf8"));
});

test("generator defaults to gpt-image-2.6-flare, documented request fields only, pilot selection", () => {
  // Arrange
  const o = parseArgs(["--pilots"]);
  // Act
  const fields = requestFields(Q[0], o.model);
  const pilots = selectLines(Q, o);
  const only = selectLines(Q, parseArgs(["--only", "MMB-098"]));
  // Assert
  assert.equal(o.model, "gpt-image-2.6-flare");
  assert.equal(DEFAULT_MODEL, "gpt-image-2.6-flare");
  assert.equal(parseArgs(["--model", "gpt-image-1"]).model, "gpt-image-1");
  assert.deepEqual(Object.keys(fields).sort(), ["background", "model", "n", "output_format", "prompt", "quality", "size"]);
  assert.ok(!("input_fidelity" in fields));
  assert.equal(fields.n, 1);
  assert.equal(pilots.length, M.counts.pilotRequests);
  assert.ok(only.length === Q.filter((x) => x.backgroundId === "MMB-098").length && only.every((x) => x.backgroundId === "MMB-098"));
  assert.throws(() => parseArgs(["--bogus"]), /unknown option/);
});

// ---- plate-first -----------------------------------------------------------
test("plate_first_every_role_layer_full_frame_and_cut_from_its_variant_plate", () => {
  // Act
  const errors = checkPlateFirst(M);
  const b = M.backgrounds.find((x) => x.id === "MMB-055");
  // Assert
  assert.deepEqual(errors, []);
  assert.deepEqual(b.plates.map((p) => `${p.variant}:${p.gpt.endpoint}`), ["day:generations", "night:edits"]);
  assert.equal(b.plates[1].gpt.inputImage, b.plates[0].source);
  for (const l of b.layers.filter((x) => /^l[0-3]-/.test(x.id))) {
    assert.deepEqual(l.box, [0, 0, 100, 100]);
    assert.equal(l.gpt.inputImage, b.plates.find((p) => p.variant === l.variant).source);
  }
});

test("plate_first_check_fails_on_cropped_box_wrong_plate_transparent_sky_and_generated_night_plate", () => {
  // Arrange
  const broken = clone({ backgrounds: [M.backgrounds[54]] });
  const b = broken.backgrounds[0];
  b.layers.find((l) => l.id === "l2-mid" && l.variant === "day").box = [45, 30, 55, 40];
  b.layers.find((l) => l.id === "l1-far" && l.variant === "night").gpt.inputImage = b.plates[0].source;
  b.layers.find((l) => l.id === "l0-sky" && l.variant === "day").gpt.background = "transparent";
  b.layers.find((l) => l.id === "l3-near" && l.variant === "day").export.extract = { left: 0, top: 0, width: 10, height: 10 };
  b.plates[1].gpt = { ...b.plates[1].gpt, endpoint: "generations" };
  // Act
  const text = checkPlateFirst(broken).join("\n");
  // Assert
  assert.match(text, /MMB-055\/l2-mid@day: role layer box must be \[0,0,100,100\]/);
  assert.match(text, /MMB-055\/l1-far@night: must be an edit of .*plate\.night\.png/);
  assert.match(text, /MMB-055\/l0-sky@day: background must be opaque/);
  assert.match(text, /MMB-055\/l3-near@day: full-frame cut must not be cropped/);
  assert.match(text, /MMB-055\/plate@night: must be an edit of a day plate/);
});

test("plate_first_pairs_share_one_plate_per_variant_and_night_edits_the_sibling_day_plate", () => {
  // Arrange
  const d1 = M.backgrounds.find((x) => x.id === "MMB-001"), n2 = M.backgrounds.find((x) => x.id === "MMB-002");
  // Act
  const nightOf1 = d1.layers.find((l) => l.id === "l2-mid" && l.variant === "night");
  // Assert
  assert.deepEqual(d1.plates.map((p) => p.variant), ["day"]);
  assert.deepEqual(n2.plates.map((p) => p.variant), ["night"]);
  assert.equal(n2.plates[0].gpt.inputImage, d1.plates[0].source);
  assert.equal(nightOf1.reuse, "MMB-002/l2-mid@night");
  assert.match(n2.plates[0].fullPrompt, /^Same scene, same framing, at night: /);
});

test("plate_and_cut_prompts_follow_the_tested_wording", () => {
  // Arrange
  const plate = Q.find((x) => x.id === "MMB-001/plate@day");
  const cut = Q.find((x) => x.id === "MMB-001/l2-mid@day");
  const sky = Q.find((x) => x.id === "MMB-001/l0-sky@day");
  // Assert
  assert.match(plate.prompt, /^Painted key art for a video game main menu, 3:2 landscape, one single coherent scene\. /);
  assert.match(plate.prompt, /\nComposition from back to front: \(1\) .+; \(2\) far: .+; \(3\) middle: .+; \(4\) foreground: .+\.\n/);
  assert.match(plate.prompt, /The left 40% of the frame stays calm and low-detail \(menu text goes there\)\. No characters, no text, no logos, no film frames\./);
  assert.match(cut.prompt, /^Layer separation of this exact painting\. Keep ONLY the middle-ground layer — .+ —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it\. Make every other part of the image fully transparent \(alpha 0\)\./);
  assert.match(sky.prompt, /full, opaque backdrop with no holes/);
  assert.equal(stripLead("Relight to night: city dark blue."), "city dark blue");
  assert.equal(stripLead("Near: cliff top, dark.."), "cliff top, dark");
});

test("queue_order_check_fails_on_missing_dependsOn_and_night_plate_before_day_plate", () => {
  // Arrange
  const dep = clone(Q);
  dep.find((x) => x.id === "MMB-055/l1-far@day").dependsOn = [];
  const swapped = clone(Q);
  const iDay = swapped.findIndex((x) => x.id === "MMB-055/plate@day"), iNight = swapped.findIndex((x) => x.id === "MMB-055/plate@night");
  [swapped[iDay], swapped[iNight]] = [swapped[iNight], swapped[iDay]];
  // Act + Assert
  assert.match(checkQueueOrder(dep).join("\n"), /MMB-055\/l1-far@day dependsOn must name MMB-055\/plate@day/);
  const text = checkQueueOrder(swapped).join("\n");
  assert.match(text, /MMB-055\/plate@night comes before its day plate/);
  assert.match(text, /MMB-055\/plate@night needs .* before it is produced/);
});

test("pilot_queue_starts_with_plates_then_cuts_and_holds_extras_shared_and_actors", () => {
  // Act
  const pilots = Q.filter((x) => x.pilot);
  const firstCut = pilots.findIndex((x) => /^l[0-3]-/.test(x.layerId));
  const lastPlate = pilots.map((x) => x.layerId).lastIndexOf("plate");
  // Assert
  assert.equal(pilots.length, M.counts.pilotRequests);
  assert.equal(M.counts.pilotPlates, 10);
  assert.equal(M.counts.pilotCuts, 40);
  assert.ok(lastPlate < firstCut);
  assert.ok(pilots.some((x) => x.id.startsWith("actors/")) && pilots.some((x) => x.id.startsWith("shared/")));
  assert.equal(M.counts.total, M.counts.plates + M.counts.cuts + M.counts.extrasBothVariants + M.counts.sharedImages + M.counts.actorsGenerated);
});

// ---- actors -----------------------------------------------------------------
test("actors_one_to_three_per_background_from_the_library_with_placement_and_path", () => {
  // Act
  const errors = checkActors(M);
  const boat = M.backgrounds.find((b) => b.id === "MMB-098").layers.find((l) => l.actor === "ac-fishing-boat");
  const bat = M.backgrounds.find((b) => b.id === "MMB-072").layers.find((l) => l.actor === "ac-bat-flutter");
  // Assert
  assert.deepEqual(errors, []);
  assert.equal(M.counts.actorPlacements, M.backgrounds.reduce((n, b) => n + b.layers.filter((l) => l.role === "actor").length, 0));
  assert.deepEqual(Object.keys(boat.placement).sort(), ["anchor", "groundY", "scale", "xRange"]);
  assert.equal(boat.path.dir, "right");
  assert.deepEqual(bat.visibleIn, ["night"]);
  assert.ok(M.actorLibrary.filter((a) => a.xeno).every((a) => M.backgrounds.every((b) => !b.layers.some((l) => l.actor === a.id) || M.xenoCanonBackgrounds.includes(b.id))));
});

test("actor_check_fails_on_unknown_actor_too_many_actors_xeno_outside_canon_and_bad_path", () => {
  // Arrange
  const broken = clone({ actorLibrary: M.actorLibrary, xenoCanonBackgrounds: M.xenoCanonBackgrounds, backgrounds: [M.backgrounds[0], M.backgrounds[97]] });
  const [b1, b98] = broken.backgrounds;
  const acts = b1.layers.filter((l) => l.role === "actor");
  b1.layers.push({ ...clone(acts[0]), id: "ac4-extra" });
  acts[1].actor = "ac-unicorn";
  const xeno = M.actorLibrary.find((a) => a.xeno);
  Object.assign(b98.layers.find((l) => l.role === "actor"), { actor: xeno.id, file: xeno.file, animation: { type: "sheet", frames: xeno.frames } });
  acts[0].path = { ...acts[0].path, dir: "left" };
  // Act
  const text = checkActors(broken).join("\n");
  // Assert
  assert.match(text, /MMB-001: expected 1-3 actors, got 4/);
  assert.match(text, /MMB-001\/ac2-hound-idle: unknown actor ac-unicorn/);
  assert.match(text, /MMB-098\/ac1-fishing-boat: xenomorph actor outside a canon place/);
  assert.match(text, /MMB-001\/ac1-youngling-run: bad path/);
});

// ---- generator: edits, ledger, export -------------------------------------------
test("edits_send_the_input_as_image_array_field_and_ledger_records_sha256_sorted", () => {
  // Arrange
  const buf = Buffer.from("png-bytes");
  // Act
  const e = ledgerEntry(buf, "gpt-image-2.6-flare", "2026-12-05T00:00:00.000Z");
  const ledger = mergeLedger({ "z.png": { sha256: "x" } }, "a.png", e);
  // Assert
  assert.equal(EDIT_IMAGE_FIELD, "image[]");
  assert.equal(e.sha256, createHash("sha256").update(buf).digest("hex"));
  assert.match(e.sha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(Object.keys(e), ["sha256", "bytes", "model", "created"]);
  assert.equal(e.bytes, 9);
  assert.deepEqual(Object.keys(ledger), ["a.png", "z.png"]);
});

test("export_runs_when_runtime_file_is_missing_or_older_than_its_source", () => {
  assert.equal(needsExport({ force: false, srcExists: true, outExists: false, srcMtime: 1, outMtime: 0 }), true);
  assert.equal(needsExport({ force: false, srcExists: true, outExists: true, srcMtime: 2, outMtime: 1 }), true);
  assert.equal(needsExport({ force: false, srcExists: true, outExists: true, srcMtime: 1, outMtime: 2 }), false);
  assert.equal(needsExport({ force: true, srcExists: true, outExists: true, srcMtime: 1, outMtime: 2 }), true);
  assert.equal(needsExport({ force: true, srcExists: false, outExists: false, srcMtime: 0, outMtime: 0 }), false);
});

test("export_keeps_cuts_full_frame_and_fits_only_trim_contain_extras_into_their_box", async () => {
  // Arrange
  const sharp = (await import("sharp")).default;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mmb-export-"));
  try {
    const src = path.join(dir, "src.png");
    await sharp({ create: { width: 1536, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: { create: { width: 100, height: 100, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 1 } } }, left: 700, top: 500 }]).png().toFile(src);
    const cut = Q.find((x) => x.id === "MMB-001/l1-far@day");
    const extra = Q.find((x) => x.export?.fit === "trim-contain");
    // Act
    await exportLine(sharp, { ...cut, source: src, output: path.join(dir, "cut.webp") });
    await exportLine(sharp, { ...extra, source: src, output: path.join(dir, "extra.webp") });
    const a = await sharp(path.join(dir, "cut.webp")).metadata();
    const b = await sharp(path.join(dir, "extra.webp")).metadata();
    // Assert
    assert.equal(cut.export.extract, null);
    assert.deepEqual([a.width, a.height], [2560, 1440]);
    assert.deepEqual([b.width, b.height], [extra.export.extract.width, extra.export.extract.height]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("runtime_data_from_v2_manifest_has_full_frame_role_boxes_and_actor_paths", () => {
  // Arrange
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mmb-scene-"));
  try {
    const out = path.join(dir, "scene.json");
    // Act
    execFileSync(process.execPath, ["scripts/generate-main-menu-scene-v1.mjs", "--manifest", `${DIR}/manifest.v2.json`, "--out", out], { stdio: "pipe" });
    const data = JSON.parse(fs.readFileSync(out, "utf8"));
    const mmb001 = data.backgrounds.find((b) => b.id === "MMB-001");
    const walker = mmb001.layers.find((l) => l.id.startsWith("ac") && l.path);
    // Assert
    assert.equal(data.source, `${DIR}/manifest.v2.json`);
    assert.deepEqual(data.backgrounds.map((b) => b.id), M.backgrounds.map((b) => b.id));
    for (const id of ["l0-sky", "l1-far", "l2-mid", "l3-near"]) assert.deepEqual(mmb001.layers.find((l) => l.id === id).box, [0, 0, 100, 100]);
    assert.equal(mmb001.layers.filter((l) => l.id === "l0-sky").length, 1);
    assert.equal(walker.a.t, "sheet");
    assert.deepEqual(Object.keys(walker.path).sort(), ["dir", "fromX", "loop", "pause", "s", "toX"]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---- franchise visual canon ---------------------------------------------------
/** Real performers and franchise designers: no prompt may name them (likeness guard). */
const REAL_NAMES = [
  "Schwarzenegger", "Kevin Peter Hall", "Danny Glover", "Gary Busey", "Bill Paxton", "Adrien Brody", "Alice Braga", "Topher Grace",
  "Laurence Fishburne", "Brian Steele", "Derek Mears", "Ian Whyte", "Sanaa Lathan", "Boyd Holbrook", "Amber Midthunder",
  "Dane DiLiegro", "Elle Fanning", "Dimitrius Schuster", "Stan Winston", "Steve Wang", "Giger"
];
const realNameIn = (text) => REAL_NAMES.find((n) => text.toLowerCase().includes(n.toLowerCase())) ?? null;
const CANON = JSON.parse(fs.readFileSync(`${DIR}/canon-v2.json`, "utf8"));

test("homeworld_plate_and_hunter_actor_prompts_carry_the_house_design_canon", () => {
  // Arrange
  const plate = Q.find((x) => x.id === "MMB-001/plate@day");
  const hunter = Q.find((x) => x.id === "actors/ac-hunter-walk");
  const hound = Q.find((x) => x.id === "actors/ac-hound-idle");
  // Assert
  for (const p of [plate, hunter, hound]) assert.match(p.prompt, /\nHouse design of Yautja: The Long Hunt \(original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo\): /);
  for (const term of [/Yautja Prime, the Yautja homeworld/, /dark basalt/, /glyph motifs of dots and angular strokes/]) assert.match(plate.prompt, term);
  for (const term of [/backswept keratin quills/, /slate grey-green/, /hunting helm/, /narrow horizontal visor slit/, /lamellar/, /folding blade/, /bolt-thrower/]) assert.match(hunter.prompt, term);
  assert.match(hound.prompt, /house design of this game/);
  assert.match(hound.prompt, /never sits upright/);
});

/** Phrases that asked the image model to copy film/franchise character, creature or prop designs. */
const FRANCHISE_COPY = /match these established designs|triangular eye lenses|Jungle Hunter|Super Predators|as in AVP|dorsal tubes|plasmacaster/i;
const franchiseCopies = (queue) => queue.filter((x) => FRANCHISE_COPY.test(x.prompt)).map((x) => `${x.id}: ${x.prompt.match(FRANCHISE_COPY)[0]}`);

test("no_queue_prompt_asks_to_copy_a_film_or_franchise_design_and_the_guard_catches_one", () => {
  // Arrange: the former canon wording of the hunter actor
  const old = { id: "actors/ac-hunter-walk", prompt: "Predator-franchise canon (match these established designs): Classic Jungle Hunter kit, two triangular eye lenses, plasmacaster." };
  // Act
  const real = franchiseCopies(Q), fixture = franchiseCopies([old]);
  // Assert
  assert.deepEqual(real, []);
  assert.deepEqual(fixture, ["actors/ac-hunter-walk: match these established designs"]);
  assert.deepEqual(Object.entries(CANON.subjects).filter(([, v]) => FRANCHISE_COPY.test(v.text)).map(([k]) => k), []);
});

test("no_prompt_or_canon_subject_names_a_real_actor_and_the_guard_catches_one", () => {
  // Arrange
  const texts = [...Q.map((x) => [x.id, x.prompt]), ...Object.entries(CANON.subjects).map(([k, v]) => [`canon/${k}`, v.text])];
  // Act
  const hits = texts.filter(([, t]) => realNameIn(t)).map(([id, t]) => `${id}: ${realNameIn(t)}`);
  // Assert
  assert.deepEqual(hits, []);
  assert.equal(realNameIn("Actor: a hunter played by Kevin Peter Hall."), "Kevin Peter Hall");
});

test("canon_only_on_new_paintings_and_xenomorph_canon_only_on_canon_places", () => {
  // Arrange
  const xenoSubjects = Object.entries(CANON.subjects).filter(([, v]) => v.xeno).map(([k]) => k);
  const canonLine = /\nHouse design of Yautja: The Long Hunt /;
  // Assert: cuts and plate edits keep the "this exact painting" wording without canon
  assert.ok(Q.filter((x) => x.endpoint === "edits").every((x) => !canonLine.test(x.prompt)));
  assert.ok(Q.filter((x) => /^l[0-3]-/.test(x.layerId)).every((x) => /^Layer separation of this exact painting/.test(x.prompt)));
  for (const b of M.backgrounds) for (const p of b.plates) {
    if (p.template !== "PLATE") assert.equal(p.canon, undefined, `${b.id}/plate@${p.variant}`);
    if (!M.xenoCanonBackgrounds.includes(b.id)) assert.ok(!(p.canon ?? []).some((id) => xenoSubjects.includes(id)), `${b.id}: xenomorph canon`);
  }
  assert.ok(M.actorLibrary.filter((a) => a.generated && a.canon?.some((id) => xenoSubjects.includes(id))).every((a) => a.xeno));
});

test("canon_resolver_refuses_unknown_and_out_of_place_xenomorph_subjects", () => {
  // Arrange
  const canon = canonResolver(CANON);
  const b = { id: "MMB-999", rig: "Interior view of a xenomorph hive with resin walls", group: "Z", place: null };
  // Act
  const outside = canon.plate(b, ["resin", "eggs"], false);
  const inside = canon.plate(b, ["resin", "eggs"], true);
  // Assert
  assert.ok(!outside.includes("xeno-hive"));
  assert.ok(inside.includes("xeno-hive"));
  assert.throws(() => canon.check(["xeno-body"], "fixture", false), /outside a xenomorph-canon place/);
  assert.throws(() => canon.check(["unicorn"], "fixture", true), /unknown canon subject unicorn/);
  assert.throws(() => canonResolver({ ...CANON, plateRules: [{ subject: "unicorn", match: "x" }] }), /unknown subject unicorn/);
});

// ---- lore 1:1 closure: canon line per plate, registry fauna, safety-friendly actor wording ----------
/** Words that get an image request refused by the API safety system (ac-hunter-walk was refused with them). */
const RISKY_WORDS = /\b(blood(y|ied)?|gore|gory|kill(s|ed|ing|er)?|slaughter\w*|murder\w*|corpses?|carcass(es)?|severed|decapitat\w*|dismember\w*|mutilat\w*|skulls?|troph(y|ies)|serrated|lethal|deadly|weapons?|victims?)\b/i;
const riskyRequests = (queue) => queue.filter((x) => /^(actors|shared)\//.test(x.id) && RISKY_WORDS.test(x.prompt)).map((x) => `${x.id}: ${x.prompt.match(RISKY_WORDS)[0]}`);
const platesWithoutCanon = (m) => m.backgrounds.flatMap((b) => b.plates.filter((p) => p.template === "PLATE" && !(p.canon ?? []).length).map((p) => `${b.id}/plate@${p.variant}`));
/** Earth places: backgrounds whose painted plate carries a human-era, Earth-hunt or The Isles subject. */
const earthPlaces = (m) => new Set(m.backgrounds.filter((b) => b.plates.some((p) => (p.canon ?? []).some((id) => /^(era-|earth-|isles-)/.test(id)))).map((b) => b.id));
/** Animal actors without a canon subject (real Earth animals) placed outside an Earth place. */
const offWorldEarthAnimals = (m) => {
  const plain = new Set(m.actorLibrary.filter((a) => a.kind === "animal" && a.generated && !(a.canon ?? []).length).map((a) => a.id));
  const earth = earthPlaces(m);
  return m.backgrounds.flatMap((b) => b.layers.filter((l) => l.role === "actor" && plain.has(l.actor) && !earth.has(b.id)).map((l) => `${b.id}/${l.actor}`));
};

test("every_painted_plate_carries_a_canon_line_and_the_check_catches_a_missing_one", () => {
  // Arrange
  const broken = clone(M);
  delete broken.backgrounds.find((b) => b.id === "MMB-072").plates.find((p) => p.template === "PLATE").canon;
  // Act
  const real = platesWithoutCanon(M), fixture = platesWithoutCanon(broken);
  // Assert
  assert.deepEqual(real, []);
  assert.deepEqual(fixture, ["MMB-072/plate@day"]);
});

test("actor_and_shared_prompts_avoid_words_refused_by_the_image_safety_system", () => {
  // Arrange: the wording refused for ac-hunter-walk (HTTP 400, safety system)
  const refused = { id: "actors/ac-hunter-walk", prompt: "Actor: hunter with twin serrated wrist blades and small trophy bones at the belt." };
  // Act
  const real = riskyRequests(Q), fixture = riskyRequests([refused]);
  // Assert
  assert.deepEqual(real, []);
  assert.deepEqual(fixture, ["actors/ac-hunter-walk: serrated"]);
  // the hunter keeps its house-design gear, described neutrally
  const hunter = Q.find((x) => x.id === "actors/ac-hunter-walk").prompt;
  for (const term of [/hunting helm/, /scale-hide armour/, /blade folded flat/, /bolt-thrower slung across the back/]) assert.match(hunter, term);
});

test("real_earth_animals_only_on_earth_places_and_fauna_actors_name_their_canon", () => {
  // Arrange
  const broken = clone(M);
  const bg = broken.backgrounds.find((b) => b.id === "MMB-014");
  bg.layers.find((l) => l.role === "actor" && l.actor === "ac-kharha-walk").actor = "ac-bat-flutter";
  // Act
  const real = offWorldEarthAnimals(M), fixture = offWorldEarthAnimals(broken);
  // Assert
  assert.deepEqual(real, []);
  assert.deepEqual(fixture, ["MMB-014/ac-bat-flutter"]);
  for (const id of ["ac-hauler-beast-walk", "ac-raptor-glide", "ac-grazer-herd", "ac-desert-lizard", "ac-marsh-wader", "ac-kharha-walk", "ac-sand-mauler-walk", "ac-ice-fang-walk"]) {
    assert.ok(M.actorLibrary.find((a) => a.id === id).canon?.length, `${id} has no canon subject`);
  }
});

test("canon_subjects_are_sourced_and_none_comes_from_an_unverified_bestiary_sheet", () => {
  // Arrange
  const bad = (subjects) => Object.entries(subjects)
    .filter(([, v]) => !["film", "bible", "project"].includes(v.status) || !v.source || /unverified|bestiary-sheet/i.test(v.source))
    .map(([k]) => k);
  // Act
  const real = bad(CANON.subjects);
  const fixture = bad({ ...CANON.subjects, flier: { status: "project", source: "prime-bestiary-sheet-1.png (canonicalFidelity unverified)", text: "x" } });
  // Assert
  assert.deepEqual(real, []);
  assert.deepEqual(fixture, ["flier"]);
});

// Main-menu backgrounds V2 (GPT Image plan, day + night): manifest.v2.json + generation-queue.v2.jsonl.
// Each check runs on the real data (must pass) and on a deliberately broken fixture (must fail),
// so every assertion is proven able to fail.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  checkBackgroundCount, checkDayNightPairs, checkUniqueFiles, checkSceneKeys,
  checkQueueMatchesManifest, checkQueueOrder, checkPromptSyntax, checkNativeSizes, checkAll, NATIVE
} from "../scripts/menu-backgrounds-v2-checks.mjs";
import { parseArgs, selectLines, requestFields } from "../scripts/generate-menu-backgrounds-v2.mjs";
import { build } from "../scripts/build-menu-backgrounds-v2.mjs";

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
  const generated = M.backgrounds.flatMap((b) => b.layers.filter((l) => l.generated)).length + M.sharedLibrary.filter((s) => s.generated).length;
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
  assert.match(checkQueueOrder(late).join("\n"), /pilot shared\/sh-01-particles at line 886 after non-pilot line/);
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
  q[1].prompt = q[1].prompt.replace("Scene rig", "{RIG} Scene rig");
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

test("generator defaults to gpt-image-2, documented request fields only, pilot selection", () => {
  // Arrange
  const o = parseArgs(["--pilots"]);
  // Act
  const fields = requestFields(Q[0], o.model);
  const pilots = selectLines(Q, o);
  const only = selectLines(Q, parseArgs(["--only", "MMB-098"]));
  // Assert
  assert.equal(o.model, "gpt-image-2");
  assert.equal(parseArgs(["--model", "gpt-image-1"]).model, "gpt-image-1");
  assert.deepEqual(Object.keys(fields).sort(), ["background", "model", "n", "output_format", "prompt", "quality", "size"]);
  assert.equal(fields.n, 1);
  assert.equal(pilots.length, M.counts.pilotRequests);
  assert.ok(only.length === 8 && only.every((x) => x.backgroundId === "MMB-098"));
  assert.throws(() => parseArgs(["--bogus"]), /unknown option/);
});

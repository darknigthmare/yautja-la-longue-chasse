#!/usr/bin/env node
/**
 * Compose current runtime inputs from the untouched historical inventory.
 * Four registered youngling replacements and one separately pinned audio declaration
 * keep both historical and current byte proofs without rewriting the original receipts.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RUNTIME_AUDIO_ADMISSION_20261208 as audioAdmission } from "./lib/runtime-audio-admission-20261208.mjs";
import { RUNTIME_AUDIO_GENERATION_20261208 as audioGeneration } from "./lib/runtime-audio-generation-20261208.mjs";
import { RUNTIME_AUDIO_MIMICRY_20261209 as audioMimicry, runtimeAudioRecordingPins20261209, RUNTIME_AUDIO_ATOMIC_20261210 as audioAtomic } from "./lib/runtime-audio-mimicry-20261209.mjs";
import { RUNTIME_AUDIO_SOUND_V281 as audioSoundV281 } from "./lib/runtime-audio-sound-v281.mjs";
import { RUNTIME_AUDIO_COMPOSITION_20261210 as audioComposition, verifyRuntimeAudioComposition20261210 } from "./lib/runtime-audio-composition-20261210.mjs";

import {RUNTIME_AUDIO_FIELD_20261215 as field, runtimeAudioFieldPins20261215, withHistoricalAudio20261215, verifyRuntimeAudioField20261215} from "./lib/runtime-audio-field-20261215.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const inventoryPath = "docs/qa/current-integration-20261103/runtime-inputs.json";
const registerPath = "production/RUNTIME_REPLACEMENTS_20261203.json";
const historicalMain = "843c3e21a7a7f4f7e23facdeff85818a2e623f84";
const manifestPath = "production/CUSTOMISATION_INTEGRATION_20261203.inputs.json";
const manifestBlob = "016223d100dd0e9e7194a01764ded00841ad07ec";
const manifestSource = "5048a684368fd3f233650124ef5e9bfe50fd3f1e";
const replacementPaths = [
  "public/game/prologue/v47/youngling-player-left.png",
  "public/game/prologue/v47/youngling-player-right.png",
  "public/game/prologue/v47/youngling-rival-left.png",
  "public/game/prologue/v47/youngling-rival-right.png",
];
const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
const hash = (algorithm, bytes) => createHash(algorithm).update(bytes).digest("hex");
const blob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const local = file => typeof file === "string" && /^[A-Za-z0-9._/-]+$/.test(file)
  && !path.isAbsolute(file) && file.split("/").every(part => part && part !== "." && part !== "..");
function ensureCommit(commit) {
  assert.match(commit, /^[a-f0-9]{40}$/);
  if (spawnSync("git", ["cat-file", "-e", commit + "^{commit}"], { cwd: root, stdio: "ignore" }).status !== 0) {
    execFileSync("git", ["fetch", "--depth=1", "--filter=blob:none", "--no-tags", "origin", commit], { cwd: root, stdio: "inherit" });
  }
  assert.equal(git(["rev-parse", commit + "^{commit}"]), commit);
}
const sourceCommit = git(["rev-parse", "HEAD"]);
assert.match(sourceCommit, /^[a-f0-9]{40}$/);
if (process.env.SOURCE_COMMIT) assert.equal(sourceCommit, process.env.SOURCE_COMMIT);
if (process.env.ASSET_RACCORDS_SOURCE_COMMIT) assert.equal(sourceCommit, process.env.ASSET_RACCORDS_SOURCE_COMMIT);
assert.equal(git(["config", "--bool", "--default", "false", "--get", "core.sparseCheckoutCone"]), "false");
ensureCommit(historicalMain);
ensureCommit(manifestSource);
ensureCommit(audioAdmission.sourceCommit);
ensureCommit(audioAdmission.sourceParent);
ensureCommit(audioGeneration.sourceCommit);
ensureCommit(audioMimicry.sourceCommit);
ensureCommit(audioMimicry.sourceParent);
ensureCommit(audioAtomic.sourceCommit);
ensureCommit(audioAtomic.sourceParent);
ensureCommit(audioSoundV281.sourceCommit);
ensureCommit(audioSoundV281.sourceParent);
ensureCommit(audioComposition.sourceCommit);
ensureCommit(audioComposition.sourceParent);
ensureCommit(field.sourceCommit);
const inventoryBytes = execFileSync("git", ["show", historicalMain + ":" + inventoryPath], { cwd: root, maxBuffer: 16 * 1024 * 1024 });
const [registerBytes, manifestBytes] = await Promise.all([
  fs.readFile(path.join(root, registerPath)), fs.readFile(path.join(root, manifestPath)),
]);
assert.equal(blob(inventoryBytes), git(["rev-parse", historicalMain + ":" + inventoryPath]), "The historical inventory must be read from its original immutable commit.");
assert.equal(blob(registerBytes), git(["rev-parse", "HEAD:" + registerPath]), "Replacement register must be the exact source file.");
assert.equal(blob(manifestBytes), manifestBlob, "Only the immutable integration manifest may declare replacements.");
const inventory = JSON.parse(inventoryBytes);
const register = JSON.parse(registerBytes);
const manifest = JSON.parse(manifestBytes);
assert.equal(register.schema, "yautja.bible-runtime-replacements.v1");
assert.equal(register.historicalMain, historicalMain);
assert.equal(register.inventoryPath, inventoryPath);
assert.equal(register.historicalInventoryGitBlob, blob(inventoryBytes));
assert.equal(register.manifest.path, manifestPath);
assert.equal(register.manifest.gitBlob, manifestBlob);
assert.equal(register.manifest.sourceCommit, manifestSource);
assert.equal(register.manifest.sourceAppTree, manifest.sourceAppTree);
assert.equal(git(["rev-parse", manifestSource + ":app"]), register.manifest.sourceAppTree);
assert.equal(manifest.schema, "yautja.customisation-integration.inputs.v1");
assert.equal(manifest.sourceCommit, manifestSource);
assert.ok(Array.isArray(manifest.files));
assert.ok(Array.isArray(inventory.entries) && inventory.entries.length === inventory.files && inventory.files > 0 && inventory.files <= 5000);
assert.ok(inventory.entries.every(row => local(row.path) && Number.isSafeInteger(row.bytes) && row.bytes >= 0 && /^[a-f0-9]{64}$/.test(row.sha256)));
assert.equal(new Set(inventory.entries.map(row => row.path)).size, inventory.files);
assert.equal(inventory.entries.reduce((sum, row) => sum + row.bytes, 0), inventory.bytes);
assert.ok(inventory.bytes <= 2 * 1024 ** 3);
assert.ok(Array.isArray(register.replacements));
assert.deepEqual(register.replacements.map(row => row.path).sort(), [...replacementPaths].sort(), "The exception list is closed to exactly four explicit youngling PNGs.");
const pins = new Map(inventory.entries.filter(row => row.path.startsWith("public/")).map(row => [row.path, row]));
assert.equal(pins.size, 837);
// Coverage on the frozen register describes its original four-PNG admission only.
assert.deepEqual(register.coverage, { historicalPublicEntriesCompared: 837, replaced: 4, unchanged: 833, removed: 0 });
assert.equal(audioAdmission.historicalCommit, historicalMain);
for (const [commit, file, expectedBlob] of [
  [historicalMain, audioAdmission.path, audioAdmission.previous.gitBlob],
  [audioAdmission.sourceParent, audioAdmission.path, audioAdmission.previous.gitBlob],
  [audioAdmission.sourceCommit, audioAdmission.path, audioAdmission.current.gitBlob],
  [audioAdmission.sourceCommit, audioAdmission.producer.script, audioAdmission.producer.scriptGitBlob],
  [audioAdmission.sourceCommit, audioAdmission.producer.source, audioAdmission.producer.sourceGitBlob],
  [audioGeneration.sourceCommit, audioAdmission.path, audioAdmission.current.gitBlob],
  [audioGeneration.sourceCommit, audioGeneration.script.path, audioGeneration.script.gitBlob],
  [audioGeneration.sourceCommit, audioGeneration.sound.path, audioGeneration.sound.gitBlob],
  [audioMimicry.sourceParent, audioMimicry.path, audioGeneration.current.gitBlob],
  [audioMimicry.sourceCommit, audioMimicry.path, audioMimicry.current.gitBlob],
  [audioMimicry.sourceCommit, audioMimicry.script.path, audioMimicry.script.gitBlob],
  [audioMimicry.sourceCommit, audioMimicry.sound.path, audioMimicry.sound.gitBlob],
  [audioAtomic.sourceParent, audioMimicry.script.path, audioMimicry.script.gitBlob],
  [audioAtomic.sourceCommit, audioAtomic.script.path, audioAtomic.script.gitBlob],
  [audioAtomic.sourceParent, audioMimicry.path, audioMimicry.current.gitBlob],
  [audioAtomic.sourceCommit, audioMimicry.path, audioMimicry.current.gitBlob],
  [audioAtomic.sourceParent, audioMimicry.sound.path, audioMimicry.sound.gitBlob],
  [audioAtomic.sourceCommit, audioMimicry.sound.path, audioMimicry.sound.gitBlob],
  [audioSoundV281.sourceParent, audioMimicry.sound.path, audioMimicry.sound.gitBlob],
  [audioSoundV281.sourceCommit, audioSoundV281.sound.path, audioSoundV281.sound.gitBlob],
  [audioSoundV281.sourceParent, audioAtomic.script.path, audioAtomic.script.gitBlob],
  [audioSoundV281.sourceCommit, audioAtomic.script.path, audioAtomic.script.gitBlob],
  [audioSoundV281.sourceParent, audioMimicry.path, audioMimicry.current.gitBlob],
  [audioSoundV281.sourceCommit, audioMimicry.path, audioMimicry.current.gitBlob],
  [audioComposition.sourceCommit, audioComposition.sound.path, audioComposition.sound.gitBlob],
  [field.sourceCommit, audioMimicry.path, field.current.gitBlob],
  [field.sourceCommit, field.sound.path, field.sound.gitBlob],
  [field.sourceCommit, field.generator.path, field.generator.gitBlob],
  [audioComposition.sourceCommit, audioAtomic.script.path, audioAtomic.script.gitBlob],
  [audioComposition.sourceCommit, audioMimicry.path, audioMimicry.current.gitBlob],
]) assert.equal(git(["rev-parse", commit + ":" + file]), expectedBlob, "Audio admission must bind the exact historical/source object: " + file);
assert.deepEqual(git(["cat-file", "-p", audioAdmission.sourceCommit]).split("\n").filter(line => line.startsWith("parent ")),
  ["parent " + audioAdmission.sourceParent], "The audio producer revision must retain its exact parent");
assert.deepEqual(git(["cat-file", "-p", audioMimicry.sourceCommit]).split("\n").filter(line => line.startsWith("parent ")),
  ["parent " + audioMimicry.sourceParent], "The mimicry audio publication must retain its exact parent");
assert.equal(git(["rev-parse", audioAtomic.sourceCommit + "^{tree}"]), audioAtomic.sourceTree,
  "The atomic audio producer must retain its exact published source tree");
assert.deepEqual(git(["cat-file", "-p", audioAtomic.sourceCommit]).split("\n").filter(line => line.startsWith("parent ")),
  ["parent " + audioAtomic.sourceParent], "The atomic audio producer must retain its exact published parent");
for (const recording of audioMimicry.recordings) {
  assert.equal(git(["rev-parse", audioMimicry.sourceParent + ":" + recording.originPath]), recording.gitBlob,
    "The existing Congo recording must retain its original source: " + recording.originPath);
  assert.equal(git(["rev-parse", audioMimicry.sourceCommit + ":" + recording.path]), recording.gitBlob,
    "The mimicry recording must be the exact original Congo blob: " + recording.path);
}
const historicalAudioBytes = execFileSync("git", ["cat-file", "blob", audioAdmission.previous.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const previousAudioBytes = execFileSync("git", ["cat-file", "blob", audioAdmission.current.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const audioScriptBytes = execFileSync("git", ["cat-file", "blob", audioGeneration.script.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const audioSoundBytes = execFileSync("git", ["cat-file", "blob", audioGeneration.sound.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const mimicryScriptBytes = execFileSync("git", ["cat-file", "blob", audioMimicry.script.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const mimicrySoundBytes = execFileSync("git", ["cat-file", "blob", audioMimicry.sound.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const atomicScriptBytes = execFileSync("git", ["cat-file", "blob", audioAtomic.script.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const atomicSourceCommitBytes = execFileSync("git", ["cat-file", "commit", audioAtomic.sourceCommit], { cwd: root, maxBuffer: 1024 * 1024 });
const replacements = new Map();
for (const replacement of register.replacements) {
  const file = replacement.path;
  const historical = pins.get(file);
  assert.ok(historical, "Every explicit replacement must have a historical public pin: " + file);
  const matches = manifest.files.filter(row => row.path === file);
  assert.equal(matches.length, 1, file);
  const current = matches[0];
  assert.equal(current.mode, "100644");
  for (const pin of [replacement.previous, replacement.current]) {
    assert.match(pin.gitBlob, /^[a-f0-9]{40}$/);
    assert.ok(Number.isSafeInteger(pin.bytes) && pin.bytes > 0);
    assert.match(pin.sha256, /^[a-f0-9]{64}$/);
  }
  assert.equal(replacement.previous.gitBlob, current.previousGitBlob);
  assert.equal(replacement.previous.bytes, historical.bytes);
  assert.equal(replacement.previous.sha256, historical.sha256);
  assert.equal(replacement.current.gitBlob, current.gitBlob);
  assert.equal(replacement.current.bytes, current.bytes);
  assert.equal(git(["rev-parse", historicalMain + ":" + file]), replacement.previous.gitBlob, "Replacement must identify the historical main asset: " + file);
  assert.equal(git(["rev-parse", manifestSource + ":" + file]), replacement.current.gitBlob, "Replacement must identify its original integration source: " + file);
  const previous = execFileSync("git", ["cat-file", "blob", replacement.previous.gitBlob], { cwd: root, maxBuffer: 16 * 1024 * 1024 });
  assert.equal(blob(previous), replacement.previous.gitBlob);
  assert.equal(previous.length, replacement.previous.bytes, "Previous Git blob must retain the historical size: " + file);
  assert.equal(hash("sha256", previous), replacement.previous.sha256, "Previous Git blob must retain the historical SHA256: " + file);
  replacements.set(file, replacement);
}
const tree = new Map(git(["ls-tree", "-r", "-z", "--full-tree", sourceCommit]).split("\0").filter(Boolean).map(line => {
  const at = line.indexOf("\t");
  assert.ok(at > 0);
  const [mode, type, id] = line.slice(0, at).split(" ");
  return [line.slice(at + 1), { mode, type, id }];
}));
const files = inventory.entries.map(row => row.path).sort();
const pinnedAudioBytes = execFileSync("git", ["cat-file", "blob", audioGeneration.current.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const pinnedMimicryBytes = execFileSync("git", ["cat-file", "blob", audioMimicry.current.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 });
const historicalPins = runtimeAudioRecordingPins20261209(pinnedMimicryBytes, pinnedAudioBytes);
const historicalTracks = new Set(historicalPins.map(pin => pin.path));
const fieldManifest = execFileSync("git", ["cat-file", "blob", field.current.gitBlob], { cwd: root });
const audioRecordingPins = runtimeAudioFieldPins20261215(fieldManifest, pinnedMimicryBytes, pinnedAudioBytes);
const mimicryOrigins = new Map(audioMimicry.recordings.map(row => [row.path, row]));
for (const pin of audioRecordingPins) {
  const entry = tree.get(pin.path);
  assert.ok(entry?.type === "blob" && ["100644", "100755"].includes(entry.mode), "Missing regular audio recording: " + pin.path);
  const recordingCommit = !historicalTracks.has(pin.path) ? field.sourceCommit :
    mimicryOrigins.has(pin.path) ? audioMimicry.sourceCommit : audioGeneration.sourceCommit;
  assert.equal(entry.id, git(["rev-parse", recordingCommit + ":" + pin.path]), "Recording must preserve the published producer source: " + pin.path);
}
for (const file of files) {
  const entry = tree.get(file);
  assert.ok(entry?.type === "blob" && ["100644", "100755"].includes(entry.mode), "Missing regular HEAD blob: " + file);
  if (replacements.has(file)) assert.equal(entry.id, replacements.get(file).current.gitBlob, "Final source must preserve the declared replacement: " + file);
  if (file === audioAdmission.path) assert.equal(entry.id, field.current.gitBlob, "Final source must preserve the field audio declaration");
}
for (const producer of [audioAtomic.script, field.sound, field.generator])
  assert.equal(tree.get(producer.path)?.id, producer.gitBlob, "Final source must preserve the declared current audio producer: " + producer.path);
execFileSync("git", ["sparse-checkout", "add", "--stdin"], {
  cwd: root, input: [...new Set([...files, ...audioRecordingPins.map(pin => pin.path)])].sort().map(file => "/" + file).join("\n") + "\n", stdio: ["pipe", "inherit", "inherit"],
});
const currentAudioSourceReceipts = [];
for (const pin of audioRecordingPins) {
  const absolute = path.join(root, pin.path), stat = await fs.lstat(absolute);
  assert.ok(stat.isFile() && !stat.isSymbolicLink(), "Audio recording must be a regular file: " + pin.path);
  assert.equal(await fs.realpath(absolute), absolute, "Audio recording traverses a symlink: " + pin.path);
  const bytes = await fs.readFile(absolute);
  assert.equal(bytes.length, pin.bytes, "Pinned audio recording size changed: " + pin.path);
  assert.equal(hash("sha256", bytes), pin.sha256, "Pinned audio recording bytes changed: " + pin.path);
  assert.equal(blob(bytes), tree.get(pin.path).id, "Audio recording differs from HEAD: " + pin.path);
  const origin = mimicryOrigins.get(pin.path);
  currentAudioSourceReceipts.push({ ...pin, gitBlob: tree.get(pin.path).id,
    sourceCommit: !historicalTracks.has(pin.path) ? field.sourceCommit : origin ? audioMimicry.sourceCommit : audioGeneration.sourceCommit,
    ...(origin ? { originPath: origin.originPath, originCommit: audioMimicry.sourceParent, copiedWithoutChanges: true } : {}),
    supplementalToHistoricalInventory: !pins.has(pin.path) });
}
const fieldTransition = await verifyRuntimeAudioField20261215(root, pinnedMimicryBytes, pinnedAudioBytes);
const entries = [], replacementReceipts = [], currentAudioReceipts = [], currentAudioProducerReceipts = [], currentAudioSoundReceipts = [], currentAudioCompositionReceipts = [];
let unchangedPublicPinsVerified = 0;
for (const file of files) {
  const absolute = path.join(root, file);
  const stat = await fs.lstat(absolute);
  assert.ok(stat.isFile() && !stat.isSymbolicLink(), file);
  assert.equal(await fs.realpath(absolute), absolute, "Runtime input traverses a symlink: " + file);
  const bytes = await fs.readFile(absolute);
  const row = { path: file, bytes: bytes.length, gitBlob: blob(bytes), sha256: hash("sha256", bytes) };
  assert.equal(row.gitBlob, tree.get(file).id, "Working bytes differ from the exact checkout: " + file);
  const replacement = replacements.get(file);
  if (replacement) {
    assert.equal(row.bytes, replacement.current.bytes, "Replacement size differs from the original integration manifest: " + file);
    assert.equal(row.gitBlob, replacement.current.gitBlob);
    assert.equal(row.sha256, replacement.current.sha256);
    replacementReceipts.push({
      path: file, historical: { ...replacement.previous }, current: { ...replacement.current, sourceCommit: manifestSource },
      scope: "Explicit technical source replacement; historical pin verified on the original blob and preserved unchanged. No visual or canonical approval.",
    });
  } else if (file === audioAdmission.path) {
    const audioVerification = await withHistoricalAudio20261215(path.join(root, "public/audio"), historicalPins,
      audioRoot => verifyRuntimeAudioComposition20261210({
      v281Input: {
        atomicInput: {
          mimicryInput: {
            previousInput: { historicalPin: pins.get(file), historicalBytes: historicalAudioBytes, previousBytes: previousAudioBytes,
              currentBytes: pinnedAudioBytes, headGitBlob: audioGeneration.current.gitBlob, scriptBytes: audioScriptBytes, soundBytes: audioSoundBytes },
            currentBytes: pinnedMimicryBytes, headGitBlob: git(["rev-parse", audioMimicry.sourceCommit + ":" + file]), scriptBytes: mimicryScriptBytes, soundBytes: mimicrySoundBytes,
            audioRoot,
          },
          scriptBytes: atomicScriptBytes, headScriptGitBlob: tree.get(audioAtomic.script.path).id,
          sourceCommitBytes: atomicSourceCommitBytes,
        },
        // The V280 component keeps its original source. It is not relabelled
        // as the current composed HEAD containing physical biomask dispatch.
        soundBytes: execFileSync("git", ["cat-file", "blob", audioSoundV281.sound.gitBlob], { cwd: root, maxBuffer: 1024 * 1024 }),
        headSoundGitBlob: git(["rev-parse", audioSoundV281.sourceCommit + ":" + audioSoundV281.sound.path]),
        sourceCommitBytes: execFileSync("git", ["cat-file", "commit", audioSoundV281.sourceCommit], { cwd: root, maxBuffer: 1024 * 1024 }),
      },
      soundBytes: execFileSync("git", ["cat-file", "blob", audioComposition.sound.gitBlob], { cwd: root }),
      headSoundGitBlob: git(["rev-parse", audioComposition.sourceCommit + ":" + audioComposition.sound.path]),
      sourceCommitBytes: execFileSync("git", ["cat-file", "commit", audioComposition.sourceCommit], { cwd: root, maxBuffer: 1024 * 1024 }),
    }));
    currentAudioReceipts.push({ ...audioVerification.historicalReceipt, currentSourceCommit: sourceCommit });
    currentAudioProducerReceipts.push({ ...audioVerification.producerTransition, currentSourceCommit: sourceCommit });
    currentAudioSoundReceipts.push({ ...audioVerification.soundTransition, currentSourceCommit: sourceCommit });
    currentAudioCompositionReceipts.push({ ...audioVerification.compositionTransition, currentSourceCommit: sourceCommit });
  } else if (pins.has(file)) {
    assert.equal(row.bytes, pins.get(file).bytes, "Unlisted public input size changed: " + file);
    assert.equal(row.sha256, pins.get(file).sha256, "Unlisted public input bytes changed: " + file);
    unchangedPublicPinsVerified++;
  }
  entries.push(row);
}
assert.equal(replacementReceipts.length, 4);
assert.equal(currentAudioReceipts.length, 1);
assert.equal(currentAudioProducerReceipts.length, 1);
assert.equal(currentAudioSoundReceipts.length, 1);
assert.equal(currentAudioCompositionReceipts.length, 1);
assert.equal(unchangedPublicPinsVerified, 832);
assert.equal(unchangedPublicPinsVerified + replacementReceipts.length + currentAudioReceipts.length, pins.size);
const report = {
  schema: "yautja.bible-runtime-materialization.v1", status: "PASS", sourceCommit, sourceAppTree: git(["rev-parse", "HEAD:app"]),
  scope: "Exact paths from the historical official runtime inventory read directly from its immutable original Git commit. The current inventory file may evolve independently. Public pins retain 832 unchanged resources, four explicit youngling replacements from the immutable integration manifest, and one independently pinned current audio declaration. Audio retains the 56/57/78-slot receipts and verifies the additive 81-slot producer, its 38 unchanged recordings and three byte-identical copies of existing Congo captures. The 41 earlier clips are reproduced in isolation. The 26 additional synthesized recordings and complete 67-file output are independently verified against the field source. Every changed input is verified against both historical and source Git blobs; original receipts remain unchanged. No asset substitutions or human/canonical approval.",
  historicalInventory: { path: inventoryPath, sourceCommit: historicalMain, gitBlob: blob(inventoryBytes), sha256: hash("sha256", inventoryBytes) },
  replacementRegister: { path: registerPath, gitBlob: blob(registerBytes), sha256: hash("sha256", registerBytes) },
  replacementManifest: { path: manifestPath, gitBlob: manifestBlob, sourceCommit: manifestSource },
  files: entries.length, bytes: entries.reduce((sum, row) => sum + row.bytes, 0),
  unchangedPublicPinsVerified, historicalReplacementPinsVerified: replacementReceipts.length,
  replacementReceipts, currentAudioPinsVerified: currentAudioReceipts.length, currentAudioReceipts,
  currentAudioProducerPinsVerified: currentAudioProducerReceipts.length, currentAudioProducerReceipts,
  currentAudioSlotSourcePinsVerified: currentAudioSoundReceipts.length, currentAudioSoundReceipts,
  currentAudioCompositionPinsVerified: currentAudioCompositionReceipts.length, currentAudioCompositionReceipts,
  fieldTransition, currentAudioSourceReceipts, supplementalCurrentAudioFiles: currentAudioSourceReceipts.filter(row => row.supplementalToHistoricalInventory).length,
  substituteAssets: false, humanArtReview: false, canonCertified: false, entries,
};
const output = path.join(root, "outputs/qa-bible-final-20261203/runtime-materialization.json");
await fs.mkdir(path.dirname(output), { recursive: true });
await fs.writeFile(output, JSON.stringify(report, null, 2) + "\n");
await fs.writeFile(path.join(path.dirname(output), "audio-producer-atomic-transition.json"),
  JSON.stringify(currentAudioProducerReceipts[0], null, 2) + "\n");
await fs.writeFile(path.join(path.dirname(output), "audio-slot-source-transition-v281.json"),
  JSON.stringify(currentAudioSoundReceipts[0], null, 2) + "\n");
await fs.writeFile(path.join(path.dirname(output), "audio-composition-transition-20261210.json"),
  JSON.stringify(currentAudioCompositionReceipts[0], null, 2) + "\n");
console.log(JSON.stringify({ sourceCommit, files: report.files, bytes: report.bytes, unchangedPublicPinsVerified, explicitReplacementsVerified: replacementReceipts.length, currentAudioPinsVerified: currentAudioReceipts.length }));

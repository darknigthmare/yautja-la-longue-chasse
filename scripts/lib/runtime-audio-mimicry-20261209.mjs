import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  RUNTIME_AUDIO_GENERATION_20261208 as previousGeneration,
  runtimeAudioRecordingPins20261208,
  verifyRuntimeAudioGeneration20261208,
} from "./runtime-audio-generation-20261208.mjs";

/** Additive PR298 publication: existing Congo captures are copied byte for byte.
 * The 56/57/78-slot receipts retain their original producers and immutable pins. */
export const RUNTIME_AUDIO_MIMICRY_20261209 = Object.freeze({
  path: previousGeneration.path,
  sourceCommit: "13469367618af6c52c660d9788e2599f584cf56d",
  sourceParent: "290284a2580baf1058cb027208977b5da9cd9639",
  current: Object.freeze({
    bytes: 22528,
    sha256: "39044a0518b9accf6a9344c9ba9d019b2d00aa047a3b3a6110c9a8d0582f4806",
    gitBlob: "32ff533597e5b74250fbb72455bc0f21e64501e1",
  }),
  script: Object.freeze({
    path: "scripts/build-audio-manifest.mjs", bytes: 7242,
    sha256: "184da3a50d2459571c61bed0e8595bbde438f1fe6339c34ff4464d76a5e5c7f6",
    gitBlob: "269f6db700c79f5a5bb7fa90fd9c7f4b8ea933a2",
  }),
  sound: Object.freeze({
    path: "app/game/sound.ts", bytes: 55835,
    sha256: "ba6e67bd78c5844e6f2d9c238e31ef818bdf99995a783eb72f7197116aaa83db",
    gitBlob: "44df195efb746332cb29c919deca7f434cfc0f14",
  }),
  recordings: Object.freeze([
    Object.freeze({ id: "mimicry-congo-releve", path: "public/audio/sfx/mimicry-congo-releve/releve-voix.mp3",
      originPath: "public/game/interface/v212/terre-voix/releve-voix.mp3",
      bytes: 34676, sha256: "1d3b871f7b555d61742db125f571f806a2e2ff02069248bf112fef724c71c6a1",
      gitBlob: "2116a0f537de2c48d047ff00f998e8d4e40bbcde" }),
    Object.freeze({ id: "mimicry-congo-pirogue", path: "public/audio/sfx/mimicry-congo-pirogue/pirogue-voix.mp3",
      originPath: "public/game/interface/v212/terre-voix/pirogue-voix.mp3",
      bytes: 28940, sha256: "1937856c730cc5c9593d201cd06fa0b5bfa1b837a94e2c6cc9bad2557ba83845",
      gitBlob: "fce9c337b8a46132ed9320f5b22f0ddc2b3ab1ba" }),
    Object.freeze({ id: "mimicry-congo-guetteur", path: "public/audio/sfx/mimicry-congo-guetteur/guetteur-voix.mp3",
      originPath: "public/game/interface/v212/terre-voix/guetteur-voix.mp3",
      bytes: 29396, sha256: "878882b44f855beb19314b5fbf128dccac0b6adfbf21eb59725e93cc775d1bb9",
      gitBlob: "9eac471c063cdbd31f1698c7e38f09605da23d0f" }),
  ]),
});

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
function verifyBytes(bytes, pin, label) {
  assert.equal(bytes.length, pin.bytes, label + " size changed");
  assert.equal(sha256(bytes), pin.sha256, label + " SHA256 changed");
  assert.equal(gitBlob(bytes), pin.gitBlob, label + " Git blob changed");
}

/** Full 41-recording materialization, with the original 38 pins still verified. */
export function runtimeAudioRecordingPins20261209(currentBytes, previousBytes) {
  verifyBytes(currentBytes, RUNTIME_AUDIO_MIMICRY_20261209.current, "Mimicry audio manifest");
  const preserved = runtimeAudioRecordingPins20261208(previousBytes);
  const additions = RUNTIME_AUDIO_MIMICRY_20261209.recordings.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 }));
  const pins = [...preserved, ...additions].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  assert.equal(new Set(pins.map(row => row.path)).size, 41);
  const actual = JSON.parse(currentBytes).entries.flatMap(row => row.sources).map(source => {
    assert.ok(source.url.startsWith("/audio/"), "Audio recording must use a local public URL");
    const url = new URL(source.url, "https://local.invalid"), file = "public" + decodeURIComponent(url.pathname);
    assert.ok(/^[A-Za-z0-9._/-]+$/.test(file) && file.split("/").every(part => part && part !== "." && part !== ".."), "Unsafe audio recording path");
    assert.equal(url.searchParams.get("v"), source.sha256.slice(0, 16));
    return { path: file, bytes: source.bytes, sha256: source.sha256 };
  }).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  assert.deepEqual(actual, pins, "Exactly 38 unchanged sources and three native Congo copies are required");
  return pins;
}

export async function verifyRuntimeAudioMimicry20261209({
  previousInput, currentBytes, headGitBlob, scriptBytes, soundBytes, audioRoot,
}) {
  const admission = RUNTIME_AUDIO_MIMICRY_20261209;
  verifyBytes(currentBytes, admission.current, "Mimicry audio manifest");
  verifyBytes(scriptBytes, admission.script, "Mimicry audio producer");
  verifyBytes(soundBytes, admission.sound, "Mimicry audio slot source");
  assert.equal(headGitBlob, admission.current.gitBlob, "HEAD must preserve the exact mimicry audio blob");
  const previousReceipt = await verifyRuntimeAudioGeneration20261208({ ...previousInput, audioRoot });
  const previous = JSON.parse(previousInput.currentBytes), current = JSON.parse(currentBytes);
  assert.equal(current.schemaVersion, 1);
  assert.equal(current.version, sha256(JSON.stringify(current.entries)));
  const addedIds = new Set(admission.recordings.map(row => row.id));
  assert.equal(current.entries.length, 81);
  assert.deepEqual(current.entries.filter(row => !addedIds.has(row.id)), previous.entries,
    "All 78 previous slots, their ordering and 38 recordings must remain exact");
  assert.deepEqual(current.entries.filter(row => addedIds.has(row.id)), admission.recordings.map(recording => ({
    id: recording.id, category: "sfx", folder: "sfx/" + recording.id,
    sources: [{ url: recording.path.slice("public".length) + "?v=" + recording.sha256.slice(0, 16),
      mime: "audio/mpeg", bytes: recording.bytes, sha256: recording.sha256 }], fallback: "procedural",
  })), "Only the three pinned Congo captures may extend the audio inventory");
  runtimeAudioRecordingPins20261209(currentBytes, previousInput.currentBytes);

  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-mimicry-audio-producer-"));
  try {
    const script = path.join(temporary, admission.script.path), sound = path.join(temporary, admission.sound.path);
    await fs.mkdir(path.dirname(script), { recursive: true });
    await fs.mkdir(path.dirname(sound), { recursive: true });
    await fs.writeFile(script, scriptBytes); await fs.writeFile(sound, soundBytes);
    const producer = await import(pathToFileURL(script).href);
    const slots = await producer.expectedAudioSlots(sound);
    const result = await producer.buildAudioManifest({ root: audioRoot, slots, write: false });
    assert.deepEqual(result.ignored, [], "The mimicry audio producer must not ignore unreadable or empty sources");
    const generated = Buffer.from(JSON.stringify(result.manifest, null, 2) + "\n");
    verifyBytes(generated, admission.current, "Reproduced mimicry audio manifest");
    assert.ok(generated.equals(currentBytes), "The PR298 producer must reproduce every manifest byte");
  } finally { await fs.rm(temporary, { recursive: true, force: true }); }
  return {
    path: admission.path, historical: previousReceipt.historical, previousGeneration: previousReceipt,
    current: { ...admission.current, sourceCommit: admission.sourceCommit },
    generation: {
      sourceCommit: admission.sourceCommit, sourceParent: admission.sourceParent, command: "npm run audio:manifest",
      inputs: [{ ...admission.script }, { ...admission.sound }], previousManifestGitBlob: previousGeneration.current.gitBlob,
      slots: 81, preservedSlots: 78, recordings: 41, preservedRecordings: 38,
      addedRecordings: admission.recordings.map(row => ({ ...row, originCommit: admission.sourceParent })),
      reproducedExactBytes: true,
    },
    scope: "Additive PR298 audio publication, reproduced by its exact producer. All earlier 56/57/78-slot receipts are independently reverified and preserved. Three existing Congo captures are copied byte for byte; no substitute recording, artistic approval or canonical certification.",
  };
}

/** Additive disk-publication transition. The PR298 content and its historical
 * producers stay immutable; only the current writer's exact implementation
 * changes, from direct write to same-directory atomic replacement. */
export const RUNTIME_AUDIO_ATOMIC_20261210 = Object.freeze({
  sourceCommit: "98c71781c27bed31c3e8173d0b4a30a98a91471d",
  sourceTree: "32484a117240992e3c8b48b4fb7f638b7ccb5f0d",
  sourceParent: "37489611d3ee77a2b94f36bac95ec333829efda4",
  sourceObject: Object.freeze({
    bytes: 747, sha256: "5b1a50118197410ca71bc9676c13aff91dd7ca6907ab81436a7a0897f620100e",
  }),
  script: Object.freeze({
    path: "scripts/build-audio-manifest.mjs", bytes: 7503,
    sha256: "689aa97aeaa33a3271aaba8f371df99f35be88373d25f87549d7e9e51b5a2fb5",
    gitBlob: "ba0725f9cb3e93fa6a8893c756202f7ba5f87fbe",
  }),
});

export async function verifyRuntimeAudioAtomic20261210({
  mimicryInput, scriptBytes, headScriptGitBlob, sourceCommitBytes,
}) {
  const atomic = RUNTIME_AUDIO_ATOMIC_20261210, admission = RUNTIME_AUDIO_MIMICRY_20261209;
  verifyBytes(scriptBytes, atomic.script, "Atomic audio producer");
  assert.equal(headScriptGitBlob, atomic.script.gitBlob, "HEAD must preserve the exact atomic audio producer");
  assert.ok(Buffer.isBuffer(sourceCommitBytes), "Atomic producer source must be the raw Git commit object");
  assert.equal(sourceCommitBytes.length, atomic.sourceObject.bytes, "Atomic source commit size changed");
  assert.equal(sha256(sourceCommitBytes), atomic.sourceObject.sha256, "Atomic source commit SHA256 changed");
  assert.equal(createHash("sha1").update("commit " + sourceCommitBytes.length + "\0").update(sourceCommitBytes).digest("hex"),
    atomic.sourceCommit, "Atomic source commit Git identity changed");
  const header = sourceCommitBytes.toString("utf8").split("\n\n", 1)[0].split("\n");
  assert.deepEqual(header.filter(line => line.startsWith("tree ")), ["tree " + atomic.sourceTree],
    "Atomic producer must retain its exact published source tree");
  assert.deepEqual(header.filter(line => line.startsWith("parent ")), ["parent " + atomic.sourceParent],
    "Atomic producer must retain its exact published source parent");

  // Reproduce and return the earlier receipt unchanged before qualifying the
  // new writer against exactly the same sound slots and recording bytes.
  const historicalReceipt = await verifyRuntimeAudioMimicry20261209(mimicryInput);
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-atomic-audio-producer-"));
  try {
    const script = path.join(temporary, atomic.script.path), sound = path.join(temporary, admission.sound.path);
    await fs.mkdir(path.dirname(script), { recursive: true });
    await fs.mkdir(path.dirname(sound), { recursive: true });
    await fs.writeFile(script, scriptBytes); await fs.writeFile(sound, mimicryInput.soundBytes);
    const producer = await import(pathToFileURL(script).href);
    const slots = await producer.expectedAudioSlots(sound);
    const result = await producer.buildAudioManifest({ root: mimicryInput.audioRoot, slots, write: false });
    assert.deepEqual(result.ignored, [], "The atomic audio producer must not ignore unreadable or empty sources");
    const generated = Buffer.from(JSON.stringify(result.manifest, null, 2) + "\n");
    verifyBytes(generated, admission.current, "Reproduced atomic audio manifest");
    assert.ok(generated.equals(mimicryInput.currentBytes), "The atomic producer must reproduce every admitted manifest byte");
  } finally { await fs.rm(temporary, { recursive: true, force: true }); }
  return {
    historicalReceipt,
    producerTransition: {
      schema: "yautja.audio-producer-atomic-transition.v1", status: "PASS",
      sourceCommit: atomic.sourceCommit, sourceTree: atomic.sourceTree, sourceParent: atomic.sourceParent,
      sourceObject: { ...atomic.sourceObject },
      previousProducer: { ...admission.script, sourceCommit: admission.sourceCommit },
      currentProducer: { ...atomic.script, sourceCommit: atomic.sourceCommit },
      unchangedManifest: { path: admission.path, ...admission.current },
      unchangedSlotSource: { ...admission.sound },
      slots: 81, recordings: 41,
      recordingPins: runtimeAudioRecordingPins20261209(mimicryInput.currentBytes, mimicryInput.previousInput.currentBytes),
      reproducedExactBytes: true, reproductionWriteMode: false,
      scope: "Exact additive producer transition. All historical 56/57/78/81-slot receipts are independently reverified and returned unchanged. The atomic writer reproduces the same 81-slot manifest from the same 41 recordings. This content reproduction does not replace the separate atomic-write tests or assert artistic approval.",
    },
  };
}

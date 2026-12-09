import assert from "node:assert/strict";
import { createHash } from "node:crypto";

/**
 * Current admission is separate from the immutable 20261203 four-PNG register.
 * c191da3 added the homeworld-city ambience union member, then regenerated the
 * manifest with npm run audio:manifest. Its parent still has the historical
 * 56-slot manifest. No recorded source, URL or source fingerprint changed.
 */
export const RUNTIME_AUDIO_ADMISSION_20261208 = Object.freeze({
  path: "public/audio/manifest.json",
  historicalCommit: "843c3e21a7a7f4f7e23facdeff85818a2e623f84",
  sourceCommit: "c191da38adfe3404bfbc673ffef7ca415c9ffd09",
  sourceParent: "7e67eb986f16b5b1ebf02acba89100f643f205af",
  previous: Object.freeze({
    bytes: 17749,
    sha256: "e3029ef566b8115775b6c77aa3d4cbaf9e13941cc4bd794e67a44459d1416451",
    gitBlob: "d649c0aed88d9e80dac2debaed38501372d9f883",
  }),
  current: Object.freeze({
    bytes: 17917,
    sha256: "bc906fe79c0340ff5511b098127395697328749cf8b867795ac4adf739f011e4",
    gitBlob: "1c98757e5dd2eda33d54ddff12384867e4a2c6a2",
  }),
  producer: Object.freeze({
    command: "npm run audio:manifest",
    script: "scripts/build-audio-manifest.mjs",
    scriptGitBlob: "7a40072107fe128be575d01f01b34ae96a79e21d",
    source: "app/game/sound.ts",
    sourceGitBlob: "f489cc2c39fc0e3c5b80a4cd1c675750b80adb7a",
  }),
});

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
function verifyBytes(bytes, pin, label) {
  assert.equal(bytes.length, pin.bytes, label + " size changed");
  assert.equal(sha256(bytes), pin.sha256, label + " SHA256 changed");
  assert.equal(gitBlob(bytes), pin.gitBlob, label + " Git blob changed");
}

/** The materializer also binds both pins and the producer to their Git commits. */
export function verifyRuntimeAudioAdmission20261208({ historicalPin, historicalBytes, currentBytes, headGitBlob }) {
  const admission = RUNTIME_AUDIO_ADMISSION_20261208;
  assert.deepEqual(historicalPin, {
    path: admission.path, bytes: admission.previous.bytes, sha256: admission.previous.sha256,
  }, "The original audio inventory pin must stay unchanged");
  verifyBytes(historicalBytes, admission.previous, "Historical audio manifest");
  verifyBytes(currentBytes, admission.current, "Current audio manifest");
  assert.equal(headGitBlob, admission.current.gitBlob, "HEAD must preserve the admitted audio source blob");

  const previous = JSON.parse(historicalBytes), current = JSON.parse(currentBytes);
  for (const manifest of [previous, current]) {
    assert.equal(manifest.schemaVersion, 1);
    assert.equal(manifest.version, sha256(JSON.stringify(manifest.entries)), "Audio version must fingerprint its exact ordered entries");
  }
  assert.equal(previous.entries.length, 56);
  const added = current.entries.filter(row => row.category === "ambience" && row.id === "homeworld-city");
  assert.deepEqual(added, [{
    id: "homeworld-city", category: "ambience", folder: "ambience/homeworld-city", sources: [], fallback: "procedural",
  }]);
  assert.equal(current.entries.length, 57);
  assert.deepEqual(current.entries.filter(row => row !== added[0]), previous.entries,
    "The city ambience declaration must preserve every original slot and recorded audio source");
  return {
    path: admission.path,
    historical: { ...admission.previous, sourceCommit: admission.historicalCommit },
    current: { ...admission.current, sourceCommit: admission.sourceCommit },
    sourceParent: admission.sourceParent,
    producer: { ...admission.producer },
    change: { addedSlot: added[0], preservedSlots: previous.entries.length, recordedSourcesUnchanged: true },
    scope: "Exact current audio declaration from its original source commit; historical receipt preserved. No substitute audio, visual approval or canonical certification.",
  };
}

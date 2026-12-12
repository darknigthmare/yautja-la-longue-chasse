import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {RUNTIME_AUDIO_MIMICRY_20261209 as mimicry, RUNTIME_AUDIO_ATOMIC_20261210 as atomic,
  runtimeAudioRecordingPins20261209, verifyRuntimeAudioAtomic20261210} from "./runtime-audio-mimicry-20261209.mjs";

/** V280 added the music bus to scene-owned audio. Its slot source changed, but
 * the atomic producer, 81-slot manifest and all 41 recordings remain identical.
 * Earlier source pins and their verification functions are retained unchanged. */
export const RUNTIME_AUDIO_SOUND_V281 = Object.freeze({
  sourceCommit: "1b909364ba462a39eeb57b0a055b7cfd1f632f11",
  sourceTree: "15225d7edb549e61b629f047ac1e2d59cd9a62f9",
  sourceParent: "0d4edafb8f22e1d61247e94b7f127600c6ca77c8",
  sourceObject: Object.freeze({bytes: 742,
    sha256: "89999a1f1fb89d1b550f1ff9e5e5197d13c08c928810080781f0cb4809d9b014"}),
  sound: Object.freeze({path: "app/game/sound.ts", bytes: 56059,
    sha256: "6b9383109dec0eee651e03f9c85ca405c58d32125e43b16331c945864e999fd1",
    gitBlob: "88393c48a18ab5cc166896aae724a5d981c51562"}),
});

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const objectId = (kind, bytes) => createHash("sha1").update(kind + " " + bytes.length + "\0").update(bytes).digest("hex");
function verifyBytes(bytes, pin, label) {
  assert.ok(Buffer.isBuffer(bytes), label + " must be raw bytes");
  assert.equal(bytes.length, pin.bytes, label + " size changed");
  assert.equal(sha(bytes), pin.sha256, label + " SHA256 changed");
  if (pin.gitBlob) assert.equal(objectId("blob", bytes), pin.gitBlob, label + " Git blob changed");
}

/** Reverify the historical chain first, then reproduce from the exact published
 * V280 sound source without writing or admitting any manifest. */
export async function verifyRuntimeAudioSoundV281({atomicInput, soundBytes, headSoundGitBlob, sourceCommitBytes}) {
  const current = RUNTIME_AUDIO_SOUND_V281;
  verifyBytes(soundBytes, current.sound, "V280 audio slot source");
  assert.equal(headSoundGitBlob, current.sound.gitBlob, "HEAD must preserve the exact V280 audio slot source");
  verifyBytes(sourceCommitBytes, current.sourceObject, "V280 audio source commit");
  assert.equal(objectId("commit", sourceCommitBytes), current.sourceCommit, "V280 source commit Git identity changed");
  const header = sourceCommitBytes.toString("utf8").split("\n\n", 1)[0].split("\n");
  assert.deepEqual(header.filter(line => line.startsWith("tree ")), ["tree " + current.sourceTree]);
  assert.deepEqual(header.filter(line => line.startsWith("parent ")), ["parent " + current.sourceParent]);
  const previous = await verifyRuntimeAudioAtomic20261210(atomicInput);
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-audio-sound-v281-"));
  try {
    const script = path.join(temporary, atomic.script.path), sound = path.join(temporary, current.sound.path);
    const priorSound = path.join(temporary, "previous-sound.ts");
    await fs.mkdir(path.dirname(script), {recursive: true});
    await fs.mkdir(path.dirname(sound), {recursive: true});
    await fs.writeFile(script, atomicInput.scriptBytes);
    await fs.writeFile(sound, soundBytes);
    await fs.writeFile(priorSound, atomicInput.mimicryInput.soundBytes);
    const producer = await import(pathToFileURL(script).href);
    const slots = await producer.expectedAudioSlots(sound);
    assert.deepEqual(slots, await producer.expectedAudioSlots(priorSound), "V280 must preserve every declared audio slot");
    const result = await producer.buildAudioManifest({root: atomicInput.mimicryInput.audioRoot, slots, write: false});
    assert.deepEqual(result.ignored, [], "The V280 audio source must not ignore unreadable or empty recordings");
    const generated = Buffer.from(JSON.stringify(result.manifest, null, 2) + "\n");
    verifyBytes(generated, mimicry.current, "Reproduced V280 audio manifest");
    assert.ok(generated.equals(atomicInput.mimicryInput.currentBytes), "V280 must reproduce every admitted manifest byte");
  } finally { await fs.rm(temporary, {recursive: true, force: true}); }
  return {
    historicalReceipt: previous.historicalReceipt,
    producerTransition: previous.producerTransition,
    soundTransition: {
      schema: "yautja.audio-slot-source-transition.v1", status: "PASS",
      sourceCommit: current.sourceCommit, sourceTree: current.sourceTree, sourceParent: current.sourceParent,
      sourceObject: {...current.sourceObject},
      previousSlotSource: {...mimicry.sound, sourceCommit: mimicry.sourceCommit},
      currentSlotSource: {...current.sound, sourceCommit: current.sourceCommit},
      unchangedProducer: {...atomic.script, sourceCommit: atomic.sourceCommit},
      unchangedManifest: {path: mimicry.path, ...mimicry.current},
      slots: 81, recordings: 41, reproducedExactBytes: true, reproductionWriteMode: false,
      recordingPins: runtimeAudioRecordingPins20261209(atomicInput.mimicryInput.currentBytes,
        atomicInput.mimicryInput.previousInput.currentBytes),
      scope: "Additive V280 scene-bus source transition. All historical 56/57/78/81-slot and atomic-producer receipts are reverified and returned unchanged. The exact V280 sound source produces the same 81 slots and 41 byte-identical recordings. This does not certify playback, artwork, source inventory admission or deployment.",
    },
  };
}

import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {RUNTIME_AUDIO_MIMICRY_20261209 as mimicry, RUNTIME_AUDIO_ATOMIC_20261210 as atomic}
  from "./runtime-audio-mimicry-20261209.mjs";
import {RUNTIME_AUDIO_SOUND_V281 as previousSound, verifyRuntimeAudioSoundV281}
  from "./runtime-audio-sound-v281.mjs";

/** The published seven-PR composition contains both the V280 scene bus and the
 * physical biomask dispatch. Keep every earlier producer and slot-source pin;
 * this additional transition binds the already-published combined sound source. */
export const RUNTIME_AUDIO_COMPOSITION_20261210 = Object.freeze({
  sourceCommit: "d361649b4344638cc45a139bffd2611458d63174",
  sourceTree: "f94a8a08008dd6d9481fbde2cb54c8edcbd76843",
  sourceParent: "bf1a733c20bacfb313c5453b16ddca7f141afa87",
  sourceObject: Object.freeze({bytes: 739,
    sha256: "0c28d861b5d03166e4037b773e7529183318a150c581cb5f5967405aec712976"}),
  sound: Object.freeze({path: "app/game/sound.ts", bytes: 56967,
    sha256: "47feec2b66faa775703396ffb22994eb9761a8b24717303adaa6c56e20b8ceed",
    gitBlob: "f6f7cde0f28882fad1d5c509b4e05b648043c7e0"}),
  proceduralBiomaskCueIds: Object.freeze([
    "mask-unlatch", "mask-air-release", "mask-seat", "mask-connect", "mask-boot",
    "mask-handle", "mask-ground", "mask-damage", "mask-failure",
  ]),
});

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const objectId = (kind, bytes) => createHash("sha1").update(kind + " " + bytes.length + "\0").update(bytes).digest("hex");
function verifyBytes(bytes, pin, label) {
  assert.ok(Buffer.isBuffer(bytes), label + " must be raw bytes");
  assert.equal(bytes.length, pin.bytes, label + " size changed");
  assert.equal(sha(bytes), pin.sha256, label + " SHA256 changed");
  if (pin.gitBlob) assert.equal(objectId("blob", bytes), pin.gitBlob, label + " Git blob changed");
}

/** Reproduce the historical V281 transition first. The current composed source
 * then reproduces the same recorded manifest without overwriting it. The nine
 * biomask cues are procedural dispatches and are reported separately from the
 * 81 recorded-slot declarations; this receipt does not claim playback testing. */
export async function verifyRuntimeAudioComposition20261210({
  v281Input, soundBytes, headSoundGitBlob, sourceCommitBytes,
}) {
  const current = RUNTIME_AUDIO_COMPOSITION_20261210;
  verifyBytes(soundBytes, current.sound, "Composed audio slot source");
  assert.equal(headSoundGitBlob, current.sound.gitBlob, "HEAD must preserve the exact composed audio slot source");
  verifyBytes(sourceCommitBytes, current.sourceObject, "Composed audio source commit");
  assert.equal(objectId("commit", sourceCommitBytes), current.sourceCommit, "Composed source commit Git identity changed");
  const header = sourceCommitBytes.toString("utf8").split("\n\n", 1)[0].split("\n");
  assert.deepEqual(header.filter(line => line.startsWith("tree ")), ["tree " + current.sourceTree]);
  assert.deepEqual(header.filter(line => line.startsWith("parent ")), ["parent " + current.sourceParent]);
  const previous = await verifyRuntimeAudioSoundV281(v281Input);
  const source = soundBytes.toString("utf8");
  const union = source.match(/export type GameSfxId\s*=([\s\S]*?);/)?.[1];
  assert.ok(union && /\|\s*BiomaskSfxIdV1\b/.test(union), "The composed source must retain its biomask cue type");
  const dispatches = [...source.matchAll(/case "([a-z0-9-]+)":/g)].map(([, id]) => id);
  for (const id of current.proceduralBiomaskCueIds) {
    assert.equal(dispatches.filter(value => value === id).length, 1, "A biomask cue needs one current dispatch: " + id);
  }
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-audio-composition-"));
  try {
    const script = path.join(temporary, atomic.script.path), sound = path.join(temporary, current.sound.path);
    const priorSound = path.join(temporary, "previous-v280-sound.ts");
    await fs.mkdir(path.dirname(script), {recursive: true});
    await fs.mkdir(path.dirname(sound), {recursive: true});
    await fs.writeFile(script, v281Input.atomicInput.scriptBytes);
    await fs.writeFile(sound, soundBytes);
    await fs.writeFile(priorSound, v281Input.soundBytes);
    const producer = await import(pathToFileURL(script).href);
    const slots = await producer.expectedAudioSlots(sound);
    assert.deepEqual(slots, await producer.expectedAudioSlots(priorSound), "The composition must preserve every declared recording slot");
    assert.equal(slots.length, 81);
    assert.ok(current.proceduralBiomaskCueIds.every(id => !slots.some(slot => slot.id === id)),
      "Procedural biomask cues must not be counted as recorded-manifest slots");
    const result = await producer.buildAudioManifest({root: v281Input.atomicInput.mimicryInput.audioRoot, slots, write: false});
    assert.deepEqual(result.ignored, [], "The composed audio source must not ignore unreadable or empty recordings");
    const generated = Buffer.from(JSON.stringify(result.manifest, null, 2) + "\n");
    verifyBytes(generated, mimicry.current, "Reproduced composed audio manifest");
    assert.ok(generated.equals(v281Input.atomicInput.mimicryInput.currentBytes), "The composition must reproduce every admitted manifest byte");
  } finally { await fs.rm(temporary, {recursive: true, force: true}); }
  return {
    ...previous,
    compositionTransition: {
      schema: "yautja.audio-composition-transition.v1", status: "PASS",
      sourceCommit: current.sourceCommit, sourceTree: current.sourceTree, sourceParent: current.sourceParent,
      sourceObject: {...current.sourceObject},
      previousSlotSource: {...previousSound.sound, sourceCommit: previousSound.sourceCommit},
      currentSlotSource: {...current.sound, sourceCommit: current.sourceCommit},
      unchangedProducer: {...atomic.script, sourceCommit: atomic.sourceCommit},
      unchangedManifest: {path: mimicry.path, ...mimicry.current},
      slots: 81, recordings: 41, reproducedExactBytes: true, reproductionWriteMode: false,
      recordingPins: previous.soundTransition.recordingPins.map(row => ({...row})),
      proceduralBiomaskCues: {ids: [...current.proceduralBiomaskCueIds], sourceDispatchesVerified: true,
        presentInRecordedManifest: false, playbackExecutedByThisReceipt: false},
      scope: "Additive published composition of the V280 scene bus and physical biomask dispatch. Earlier slot, recording and producer receipts are reverified and returned unchanged. The composed source reproduces all 81 recorded slots and 41 byte-identical recordings. Nine procedural biomask dispatches are identified separately; this receipt does not certify playback, artwork, source inventory admission or deployment.",
    },
  };
}

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { RUNTIME_AUDIO_ADMISSION_20261208 as oldAdmission } from "../scripts/lib/runtime-audio-admission-20261208.mjs";
import { RUNTIME_AUDIO_GENERATION_20261208 as previousGeneration } from "../scripts/lib/runtime-audio-generation-20261208.mjs";
import {
  RUNTIME_AUDIO_MIMICRY_20261209 as admission,
  runtimeAudioRecordingPins20261209,
  verifyRuntimeAudioMimicry20261209,
  RUNTIME_AUDIO_ATOMIC_20261210 as atomic,
  verifyRuntimeAudioAtomic20261210,
} from "../scripts/lib/runtime-audio-mimicry-20261209.mjs";
import {RUNTIME_AUDIO_SOUND_V281 as currentSound, verifyRuntimeAudioSoundV281} from "../scripts/lib/runtime-audio-sound-v281.mjs";
import {RUNTIME_AUDIO_COMPOSITION_20261210 as composedSound, verifyRuntimeAudioComposition20261210} from "../scripts/lib/runtime-audio-composition-20261210.mjs";
import {RUNTIME_AUDIO_FIELD_20261215 as field, runtimeAudioFieldPins20261215} from "../scripts/lib/runtime-audio-field-20261215.mjs";
import {GameAudio} from "../app/game/sound.ts";
import {BIOMASK_SFX_SYNTH_V1, biomaskLifecycleSfxV1} from "../app/game/biomaskPresentationV1.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const gitBytes = args => execFileSync("git", args, { cwd: root, maxBuffer: 64 * 1024 * 1024 });
const git = args => gitBytes(args).toString("utf8").trim();
const bytesFor = pin => gitBytes(["cat-file", "blob", pin.gitBlob]);
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const blob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const currentBytes = bytesFor(admission.current);
const fieldBytes = await fs.readFile(path.join(root, admission.path));
const fieldManifest = { path: admission.path, ...field.current };
const previousInput = {
  historicalPin: { path: oldAdmission.path, bytes: oldAdmission.previous.bytes, sha256: oldAdmission.previous.sha256 },
  historicalBytes: bytesFor(oldAdmission.previous), previousBytes: bytesFor(oldAdmission.current),
  currentBytes: bytesFor(previousGeneration.current), headGitBlob: previousGeneration.current.gitBlob,
  scriptBytes: bytesFor(previousGeneration.script), soundBytes: bytesFor(previousGeneration.sound),
};
const input = {
  previousInput, currentBytes, headGitBlob: git(["rev-parse", admission.sourceCommit + ":" + admission.path]),
  scriptBytes: bytesFor(admission.script),
  soundBytes: bytesFor(admission.sound),
};
const atomicInput = {
  scriptBytes: await fs.readFile(path.join(root, atomic.script.path)),
  headScriptGitBlob: git(["rev-parse", "HEAD:" + atomic.script.path]),
  sourceCommitBytes: gitBytes(["cat-file", "commit", atomic.sourceCommit]),
};
const pins = runtimeAudioRecordingPins20261209(currentBytes, previousInput.currentBytes);
const fieldPins = runtimeAudioFieldPins20261215(fieldBytes, currentBytes, previousInput.currentBytes);

async function mounted(t) {
  const audioRoot = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-mimicry-audio-test-"));
  t.after(() => fs.rm(audioRoot, { recursive: true, force: true }));
  for (const pin of pins) {
    const raw = gitBytes(["show", admission.sourceCommit + ":" + pin.path]);
    assert.equal(raw.length, pin.bytes); assert.equal(digest(raw), pin.sha256);
    assert.equal(git(["rev-parse", "HEAD:" + pin.path]), blob(raw));
    const target = path.join(audioRoot, pin.path.slice("public/audio/".length));
    await fs.mkdir(path.dirname(target), { recursive: true }); await fs.writeFile(target, raw);
  }
  return { ...input, audioRoot };
}

test("the 81-slot publication is tied to its exact PR parent, producer and three unchanged native Congo captures", () => {
  assert.deepEqual(git(["cat-file", "-p", admission.sourceCommit]).split("\n").filter(line => line.startsWith("parent ")),
    ["parent " + admission.sourceParent]);
  assert.equal(git(["rev-parse", admission.sourceParent + ":" + admission.path]), previousGeneration.current.gitBlob);
  for (const pin of [{ path: admission.path, ...admission.current }, admission.script, admission.sound]) {
    assert.equal(git(["rev-parse", admission.sourceCommit + ":" + pin.path]), pin.gitBlob);
    const currentPin = pin.path === admission.script.path ? atomic.script : pin.path === admission.sound.path ? field.sound : fieldManifest;
    assert.equal(git(["rev-parse", "HEAD:" + currentPin.path]), currentPin.gitBlob);
  }
  assert.equal(pins.length, 41);
  for (const recording of admission.recordings) {
    assert.equal(git(["rev-parse", admission.sourceParent + ":" + recording.originPath]), recording.gitBlob);
    assert.equal(git(["rev-parse", admission.sourceCommit + ":" + recording.path]), recording.gitBlob);
    const raw = bytesFor(recording);
    assert.equal(raw.length, recording.bytes); assert.equal(digest(raw), recording.sha256);
  }
});

test("the actual GameClient preflight binds HEAD to 81 slots, 41 historical, 26 field and 14 signal recordings", async () => {
  const workflow = await fs.readFile(path.join(root, ".github/workflows/hunt-closure-v112.yml"), "utf8");
  const step = workflow.slice(workflow.indexOf("- name: Materialize and verify the original assets actually used by this recipe"));
  const body = step.match(/node --input-type=module <<'NODE'\n([\s\S]*?)\n          NODE/)?.[1].replace(/^          /gm, "");
  assert.ok(body, "the production workflow's actual Node materializer is present");
  const halves = body.split("execFileSync('git',['sparse-checkout','add','--stdin']");
  assert.equal(halves.length, 2, "run the real preflight before any checkout mutation");
  const observed = JSON.parse(execFileSync(process.execPath, ["--input-type=module"], {
    cwd: root, encoding: "utf8", timeout: 60000,
    input: halves[0] + "\nconsole.log(JSON.stringify({recordings:recordingPins.length,audioAssets:recordingPins.map(pin=>{const {path,bytes,sha256}=assets.find(row=>row.path===pin.path);return {path,bytes,sha256};}),manifest:assets.find(row=>row.path===trackedCatalog),source:audio.sourceCommit,oldAssets:index.assets.length,preparedAssets:seen.size,producer:atomicAudio.script.gitBlob,producerSource:atomicAudio.sourceCommit}));\n",
  }));
  assert.equal(observed.recordings, 81);
  assert.equal(fieldPins.length, 81);
  for (const pin of pins) assert.deepEqual(fieldPins.find(row => row.path === pin.path), pin);
  assert.deepEqual(observed.audioAssets, fieldPins.map(({path, bytes, sha256}) => ({path, bytes, sha256})));
  assert.deepEqual(observed.manifest, fieldManifest);
  assert.equal(observed.source, admission.sourceCommit);
  assert.equal(observed.producer, atomic.script.gitBlob);
  assert.equal(observed.producerSource, atomic.sourceCommit);
  assert.ok(observed.preparedAssets >= observed.oldAssets);
});

test("both exact producers reproduce 78 and 81 slots while the 56/57-slot receipts remain verified", async t => {
  const receipt = await verifyRuntimeAudioMimicry20261209(await mounted(t));
  assert.equal(receipt.generation.slots, 81); assert.equal(receipt.generation.preservedSlots, 78);
  assert.equal(receipt.generation.recordings, 41); assert.equal(receipt.generation.preservedRecordings, 38);
  assert.equal(receipt.generation.reproducedExactBytes, true);
  assert.equal(receipt.previousGeneration.generation.slots, 78);
  assert.equal(receipt.previousGeneration.generation.preservedSlots, 57);
  assert.equal(receipt.previousGeneration.generation.reproducedExactBytes, true);
  assert.deepEqual(receipt.previousGeneration.previousAdmission.current,
    { ...oldAdmission.current, sourceCommit: oldAdmission.sourceCommit });
  assert.deepEqual(receipt.historical, { ...oldAdmission.previous, sourceCommit: oldAdmission.historicalCommit });
  assert.equal(receipt.generation.addedRecordings.length, 3);
});

test("the new admission rejects stale HEAD, changed manifest bytes and either changed producer source", async () => {
  const altered = Buffer.from(currentBytes); altered[altered.indexOf("mimicry-congo-releve")] ^= 1;
  await assert.rejects(verifyRuntimeAudioMimicry20261209({ ...input, currentBytes: altered }), /Mimicry audio manifest SHA256 changed/);
  await assert.rejects(verifyRuntimeAudioMimicry20261209({ ...input, currentBytes: altered.subarray(1) }), /Mimicry audio manifest size changed/);
  await assert.rejects(verifyRuntimeAudioMimicry20261209({ ...input, headGitBlob: previousGeneration.current.gitBlob }), /HEAD must preserve the exact mimicry/);
  for (const [field, label] of [["scriptBytes", "producer"], ["soundBytes", "slot source"]]) {
    const bytes = Buffer.from(input[field]); bytes[0] ^= 1;
    await assert.rejects(verifyRuntimeAudioMimicry20261209({ ...input, [field]: bytes }), new RegExp("Mimicry audio " + label + " SHA256 changed"));
  }
  await assert.rejects(verifyRuntimeAudioMimicry20261209({ ...input, previousInput: { ...previousInput,
    historicalPin: { ...previousInput.historicalPin, sha256: "0".repeat(64) } } }), /original audio inventory pin must stay unchanged/);
});

test("a missing or byte-corrupted Congo copy cannot reproduce the admitted manifest", async t => {
  const fixture = await mounted(t), recording = admission.recordings[0];
  const target = path.join(fixture.audioRoot, recording.path.slice("public/audio/".length));
  const raw = await fs.readFile(target), altered = Buffer.from(raw); altered[altered.length - 1] ^= 1;
  await fs.writeFile(target, altered);
  await assert.rejects(verifyRuntimeAudioMimicry20261209(fixture), /Reproduced mimicry audio manifest SHA256 changed/);
  await fs.rm(target);
  await assert.rejects(verifyRuntimeAudioMimicry20261209(fixture), /Reproduced mimicry audio manifest size changed/);
  await fs.writeFile(target, raw);
  assert.equal((await verifyRuntimeAudioMimicry20261209(fixture)).generation.reproducedExactBytes, true);
});

test("the additive transition still rejects corruption in any of the original 38 recordings", async t => {
  const fixture = await mounted(t), additions = new Set(admission.recordings.map(row => row.path));
  const original = pins.find(pin => !additions.has(pin.path));
  const target = path.join(fixture.audioRoot, original.path.slice("public/audio/".length));
  const altered = await fs.readFile(target); altered[altered.length - 1] ^= 1; await fs.writeFile(target, altered);
  await assert.rejects(verifyRuntimeAudioMimicry20261209(fixture), /Reproduced current audio manifest SHA256 changed/);
});

test("the atomic producer transition binds its exact source tree, parent and current HEAD producer", () => {
  assert.equal(git(["rev-parse", atomic.sourceCommit + "^{tree}"]), atomic.sourceTree);
  assert.deepEqual(git(["cat-file", "-p", atomic.sourceCommit]).split("\n").filter(line => line.startsWith("parent ")),
    ["parent " + atomic.sourceParent]);
  assert.equal(git(["rev-parse", atomic.sourceParent + ":" + admission.script.path]), admission.script.gitBlob);
  assert.equal(git(["rev-parse", atomic.sourceCommit + ":" + atomic.script.path]), atomic.script.gitBlob);
  assert.equal(git(["rev-parse", "HEAD:" + atomic.script.path]), atomic.script.gitBlob);
  for (const pin of [{ path: admission.path, ...admission.current }, admission.sound]) {
    assert.equal(git(["rev-parse", atomic.sourceParent + ":" + pin.path]), pin.gitBlob);
    assert.equal(git(["rev-parse", atomic.sourceCommit + ":" + pin.path]), pin.gitBlob);
    const headPin = pin.path === admission.sound.path ? field.sound : fieldManifest;
    assert.equal(git(["rev-parse", "HEAD:" + headPin.path]), headPin.gitBlob);
  }
});

test("the atomic writer reproduces the exact same manifest and returns the historical receipt unchanged", async t => {
  const mimicryInput = await mounted(t);
  const previous = await verifyRuntimeAudioMimicry20261209(mimicryInput);
  const verified = await verifyRuntimeAudioAtomic20261210({ ...atomicInput, mimicryInput });
  assert.equal(JSON.stringify(verified.historicalReceipt), JSON.stringify(previous));
  assert.equal(verified.producerTransition.status, "PASS");
  assert.equal(verified.producerTransition.sourceCommit, atomic.sourceCommit);
  assert.equal(verified.producerTransition.sourceTree, atomic.sourceTree);
  assert.equal(verified.producerTransition.sourceParent, atomic.sourceParent);
  assert.equal(verified.producerTransition.previousProducer.gitBlob, admission.script.gitBlob);
  assert.equal(verified.producerTransition.currentProducer.gitBlob, atomic.script.gitBlob);
  assert.deepEqual(verified.producerTransition.unchangedManifest, { path: admission.path, ...admission.current });
  assert.deepEqual(verified.producerTransition.unchangedSlotSource, admission.sound);
  assert.deepEqual(verified.producerTransition.recordingPins, pins);
  assert.equal(verified.producerTransition.slots, 81);
  assert.equal(verified.producerTransition.recordings, 41);
  assert.equal(verified.producerTransition.reproducedExactBytes, true);
  assert.equal(verified.producerTransition.reproductionWriteMode, false);
});

test("the atomic transition rejects the previous writer, changed code, stale HEAD and fabricated source provenance", async () => {
  const unchanged = { ...atomicInput, mimicryInput: input };
  await assert.rejects(verifyRuntimeAudioAtomic20261210({ ...unchanged, scriptBytes: bytesFor(admission.script) }),
    /Atomic audio producer size changed/);
  const altered = Buffer.from(atomicInput.scriptBytes); altered[0] ^= 1;
  await assert.rejects(verifyRuntimeAudioAtomic20261210({ ...unchanged, scriptBytes: altered }),
    /Atomic audio producer SHA256 changed/);
  await assert.rejects(verifyRuntimeAudioAtomic20261210({ ...unchanged, headScriptGitBlob: admission.script.gitBlob }),
    /HEAD must preserve the exact atomic audio producer/);
  const source = Buffer.from(atomicInput.sourceCommitBytes); source[source.indexOf(atomic.sourceParent)] ^= 1;
  await assert.rejects(verifyRuntimeAudioAtomic20261210({ ...unchanged, sourceCommitBytes: source }),
    /Atomic source commit SHA256 changed/);
  await assert.rejects(verifyRuntimeAudioAtomic20261210({ ...unchanged, sourceCommitBytes: source.subarray(1) }),
    /Atomic source commit size changed/);
});

test("the current atomic receipt still requires the historical producer and all original audio pins", async t => {
  const mimicryInput = await mounted(t);
  await assert.rejects(verifyRuntimeAudioAtomic20261210({ ...atomicInput, mimicryInput: {
    ...mimicryInput, scriptBytes: atomicInput.scriptBytes,
  } }), /Mimicry audio producer size changed/);
  await assert.rejects(verifyRuntimeAudioAtomic20261210({ ...atomicInput, mimicryInput: {
    ...mimicryInput, previousInput: { ...mimicryInput.previousInput,
      historicalPin: { ...mimicryInput.previousInput.historicalPin, sha256: "0".repeat(64) } },
  } }), /original audio inventory pin must stay unchanged/);
  const recording = admission.recordings[0], target = path.join(mimicryInput.audioRoot, recording.path.slice("public/audio/".length));
  const original = await fs.readFile(target), changed = Buffer.from(original); changed[changed.length - 1] ^= 1;
  await fs.writeFile(target, changed);
  await assert.rejects(verifyRuntimeAudioAtomic20261210({ ...atomicInput, mimicryInput }),
    /Reproduced mimicry audio manifest SHA256 changed/);
  await fs.writeFile(target, original);
  assert.equal((await verifyRuntimeAudioAtomic20261210({ ...atomicInput, mimicryInput })).producerTransition.reproducedExactBytes, true);
});

const currentSoundInput = {
  // V280 is now historical: verify its original source without relabelling it as HEAD.
  soundBytes: bytesFor(currentSound.sound),
  headSoundGitBlob: git(["rev-parse", currentSound.sourceCommit + ":" + currentSound.sound.path]),
  sourceCommitBytes: gitBytes(["cat-file", "commit", currentSound.sourceCommit]),
};

test("the exact V280 scene-bus sound source reproduces all 81 slots and returns every historical receipt unchanged", async t => {
  assert.equal(git(["rev-parse", currentSound.sourceCommit + "^{tree}"]), currentSound.sourceTree);
  assert.equal(git(["rev-parse", currentSound.sourceParent + ":" + admission.sound.path]), admission.sound.gitBlob);
  assert.equal(git(["rev-parse", currentSound.sourceCommit + ":" + currentSound.sound.path]), currentSound.sound.gitBlob);
  for (const ref of [currentSound.sourceParent, currentSound.sourceCommit]) {
    assert.equal(git(["rev-parse", ref + ":" + admission.path]), admission.current.gitBlob);
    assert.equal(git(["rev-parse", ref + ":" + atomic.script.path]), atomic.script.gitBlob);
  }
  const prior = {...atomicInput, mimicryInput: await mounted(t)};
  const old = await verifyRuntimeAudioAtomic20261210(prior);
  const verified = await verifyRuntimeAudioSoundV281({...currentSoundInput, atomicInput: prior});
  assert.equal(JSON.stringify(verified.historicalReceipt), JSON.stringify(old.historicalReceipt));
  assert.equal(JSON.stringify(verified.producerTransition), JSON.stringify(old.producerTransition));
  assert.equal(verified.soundTransition.status, "PASS");
  assert.equal(verified.soundTransition.sourceCommit, currentSound.sourceCommit);
  assert.equal(verified.soundTransition.slots, 81);
  assert.equal(verified.soundTransition.recordings, 41);
  assert.equal(verified.soundTransition.reproducedExactBytes, true);
  assert.equal(verified.soundTransition.reproductionWriteMode, false);
  assert.deepEqual(verified.soundTransition.recordingPins, pins);
  assert.deepEqual(verified.soundTransition.unchangedManifest, {path: admission.path, ...admission.current});
});

test("the V280 continuation rejects altered sound, stale HEAD and fabricated commit provenance before reproduction", async () => {
  const intact = {...currentSoundInput, atomicInput: {...atomicInput, mimicryInput: input}};
  await assert.rejects(verifyRuntimeAudioSoundV281({...intact, soundBytes: input.soundBytes}), /V280 audio slot source size changed/);
  const altered = Buffer.from(currentSoundInput.soundBytes); altered[0] ^= 1;
  await assert.rejects(verifyRuntimeAudioSoundV281({...intact, soundBytes: altered}), /V280 audio slot source SHA256 changed/);
  await assert.rejects(verifyRuntimeAudioSoundV281({...intact, headSoundGitBlob: admission.sound.gitBlob}), /HEAD must preserve the exact V280/);
  const source = Buffer.from(currentSoundInput.sourceCommitBytes); source[source.indexOf(currentSound.sourceParent)] ^= 1;
  await assert.rejects(verifyRuntimeAudioSoundV281({...intact, sourceCommitBytes: source}), /V280 audio source commit SHA256 changed/);
});

test("the V280 source continuation still requires the historical pins and every original or copied recording", async t => {
  const mimicryInput = await mounted(t), prior = {...atomicInput, mimicryInput};
  const intact = {...currentSoundInput, atomicInput: prior};
  await assert.rejects(verifyRuntimeAudioSoundV281({...intact, atomicInput: {...prior, mimicryInput: {
    ...mimicryInput, soundBytes: currentSoundInput.soundBytes,
  }}}), /Mimicry audio slot source size changed/);
  const additions = new Set(admission.recordings.map(row => row.path));
  for (const recording of [pins.find(row => !additions.has(row.path)), admission.recordings[0]]) {
    const target = path.join(mimicryInput.audioRoot, recording.path.slice("public/audio/".length));
    const original = await fs.readFile(target), altered = Buffer.from(original); altered[altered.length - 1] ^= 1;
    await fs.writeFile(target, altered);
    await assert.rejects(verifyRuntimeAudioSoundV281(intact), /Reproduced (current|mimicry) audio manifest SHA256 changed/);
    await fs.writeFile(target, original);
  }
  assert.equal((await verifyRuntimeAudioSoundV281(intact)).soundTransition.reproducedExactBytes, true);
});

const composedSoundInput = {
  soundBytes: bytesFor(composedSound.sound),
  headSoundGitBlob: git(["rev-parse", composedSound.sourceCommit + ":" + composedSound.sound.path]),
  sourceCommitBytes: gitBytes(["cat-file", "commit", composedSound.sourceCommit]),
};

test("the published composition preserves V280 and all historical receipts while reproducing 81 recorded slots", async t => {
  assert.equal(git(["rev-parse", composedSound.sourceCommit + "^{tree}"]), composedSound.sourceTree);
  assert.equal(git(["rev-parse", composedSound.sourceCommit + ":" + composedSound.sound.path]), composedSound.sound.gitBlob);
  for (const pin of [atomic.script, {path: admission.path, ...admission.current}]) {
    assert.equal(git(["rev-parse", composedSound.sourceCommit + ":" + pin.path]), pin.gitBlob);
  }
  const v281Input = {...currentSoundInput, atomicInput: {...atomicInput, mimicryInput: await mounted(t)}};
  const prior = await verifyRuntimeAudioSoundV281(v281Input);
  const verified = await verifyRuntimeAudioComposition20261210({...composedSoundInput, v281Input});
  for (const key of ["historicalReceipt", "producerTransition", "soundTransition"]) {
    assert.equal(JSON.stringify(verified[key]), JSON.stringify(prior[key]), key + " must retain its original source and bytes");
  }
  const receipt = verified.compositionTransition;
  assert.equal(receipt.status, "PASS");
  assert.equal(receipt.sourceCommit, composedSound.sourceCommit);
  assert.equal(receipt.slots, 81); assert.equal(receipt.recordings, 41);
  assert.equal(receipt.reproducedExactBytes, true); assert.equal(receipt.reproductionWriteMode, false);
  assert.deepEqual(receipt.recordingPins, pins);
  assert.deepEqual(receipt.unchangedManifest, {path: admission.path, ...admission.current});
  assert.deepEqual(receipt.proceduralBiomaskCues.ids, composedSound.proceduralBiomaskCueIds);
  assert.equal(receipt.proceduralBiomaskCues.presentInRecordedManifest, false);
  assert.equal(receipt.proceduralBiomaskCues.playbackExecutedByThisReceipt, false);
});

test("the composed continuation rejects a stale component source, altered sound and fabricated provenance", async () => {
  const v281Input = {...currentSoundInput, atomicInput: {...atomicInput, mimicryInput: input}};
  const intact = {...composedSoundInput, v281Input};
  await assert.rejects(verifyRuntimeAudioComposition20261210({...intact, soundBytes: currentSoundInput.soundBytes}),
    /Composed audio slot source size changed/);
  const changed = Buffer.from(composedSoundInput.soundBytes); changed[0] ^= 1;
  await assert.rejects(verifyRuntimeAudioComposition20261210({...intact, soundBytes: changed}),
    /Composed audio slot source SHA256 changed/);
  await assert.rejects(verifyRuntimeAudioComposition20261210({...intact, headSoundGitBlob: currentSound.sound.gitBlob}),
    /HEAD must preserve the exact composed audio slot source/);
  const commit = Buffer.from(composedSoundInput.sourceCommitBytes); commit[commit.indexOf(composedSound.sourceParent)] ^= 1;
  await assert.rejects(verifyRuntimeAudioComposition20261210({...intact, sourceCommitBytes: commit}),
    /Composed audio source commit SHA256 changed/);
});

test("the composed continuation still rejects altered V280 history and missing or corrupted recordings", async t => {
  const mimicryInput = await mounted(t);
  const v281Input = {...currentSoundInput, atomicInput: {...atomicInput, mimicryInput}};
  const intact = {...composedSoundInput, v281Input};
  await assert.rejects(verifyRuntimeAudioComposition20261210({...intact,
    v281Input: {...v281Input, soundBytes: composedSoundInput.soundBytes}}), /V280 audio slot source size changed/);
  const additions = new Set(admission.recordings.map(row => row.path));
  for (const recording of [pins.find(row => !additions.has(row.path)), admission.recordings[0]]) {
    const target = path.join(mimicryInput.audioRoot, recording.path.slice("public/audio/".length));
    const original = await fs.readFile(target), altered = Buffer.from(original); altered[altered.length - 1] ^= 1;
    await fs.writeFile(target, altered);
    await assert.rejects(verifyRuntimeAudioComposition20261210(intact), /Reproduced (current|mimicry) audio manifest SHA256 changed/);
    await fs.rm(target);
    await assert.rejects(verifyRuntimeAudioComposition20261210(intact), /Reproduced (current|mimicry) audio manifest size changed/);
    await fs.writeFile(target, original);
  }
  assert.equal((await verifyRuntimeAudioComposition20261210(intact)).compositionTransition.reproducedExactBytes, true);
});

test("all nine procedural biomask cues reach GameAudio with distinct bounded synthesis on its effects clock", () => {
  const ids = [...composedSound.proceduralBiomaskCueIds];
  assert.deepEqual(Object.keys(BIOMASK_SFX_SYNTH_V1).sort(), [...ids].sort());
  const eventCues = [
    ["seal-release", "mask-unlatch"], ["air-release", "mask-air-release"], ["attach", "mask-seat"],
    ["connect", "mask-connect"], ["boot", "mask-boot"], ["ground-impact", "mask-ground"],
    ["impact", "mask-damage"], ["failure", "mask-failure"], ["detach", "mask-handle"],
    ["stow", "mask-handle"], ["pickup", "mask-handle"],
  ];
  for (const [type, cue] of eventCues) assert.equal(biomaskLifecycleSfxV1({type}), cue);
  for (const type of ["interrupted", "unknown", "constructor"]) assert.equal(biomaskLifecycleSfxV1({type}), null);
  const signatures = new Set();
  for (const id of ids) {
    const audio = new GameAudio(), voices = [], fileRequests = [];
    try {
      audio.fileAudio.playSfx = cue => { fileRequests.push(cue); return false; };
      audio.readyTime = () => 12;
      audio.tone = (frequency, options) => voices.push({kind: "tone", frequency, ...options});
      audio.noise = options => voices.push({kind: "noise", ...options});
      audio.playSfx(id);
      assert.deepEqual(fileRequests, [id]);
      assert.ok(voices.length > 0 && voices.length <= 2, id);
      for (const voice of voices) {
        assert.ok(Number.isFinite(voice.at) && voice.at >= 12 && voice.at <= 12.5, id);
        assert.ok(Number.isFinite(voice.duration) && voice.duration > 0 && voice.duration <= .5, id);
        assert.ok(Number.isFinite(voice.gain) && voice.gain > 0 && voice.gain <= .1, id);
      }
      signatures.add(JSON.stringify(voices));
    } finally { audio.dispose(); }
  }
  assert.equal(signatures.size, ids.length);
});

test("procedural biomask cues keep suspended transport silent and never duplicate an available recording", () => {
  const audio = new GameAudio(), ids = [...composedSound.proceduralBiomaskCueIds];
  try {
    audio.fileAudio.playSfx = () => false;
    audio.readyTime = () => null;
    audio.tone = audio.noise = () => { throw Error("Biomask synthesis escaped suspended transport"); };
    for (const id of ids) audio.playSfx(id);
    const requests = [];
    audio.fileAudio.playSfx = id => { requests.push(id); return true; };
    audio.readyTime = () => { throw Error("An authored biomask sound was duplicated by synthesis"); };
    for (const id of ids) audio.playSfx(id);
    assert.deepEqual(requests, ids);
  } finally { audio.dispose(); }
});

test("field audio rejects changes to a field clip, its metadata or a historical input", () => {
  const damaged = Buffer.from(fieldBytes);
  const marker = damaged.indexOf("/field.wav");
  assert.ok(marker > 0);
  damaged[marker + 1] ^= 1;
  assert.throws(() => runtimeAudioFieldPins20261215(damaged,currentBytes,previousInput.currentBytes), /SHA256 changed/);
  assert.throws(() => runtimeAudioFieldPins20261215(fieldBytes,currentBytes.subarray(1),previousInput.currentBytes));
  assert.equal(fieldPins.filter(pin=>pin.path.endsWith("/field.wav")).length,26);
});

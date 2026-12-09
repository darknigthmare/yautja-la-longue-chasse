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
} from "../scripts/lib/runtime-audio-mimicry-20261209.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const gitBytes = args => execFileSync("git", args, { cwd: root, maxBuffer: 64 * 1024 * 1024 });
const git = args => gitBytes(args).toString("utf8").trim();
const bytesFor = pin => gitBytes(["cat-file", "blob", pin.gitBlob]);
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const blob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const currentBytes = await fs.readFile(path.join(root, admission.path));
const previousInput = {
  historicalPin: { path: oldAdmission.path, bytes: oldAdmission.previous.bytes, sha256: oldAdmission.previous.sha256 },
  historicalBytes: bytesFor(oldAdmission.previous), previousBytes: bytesFor(oldAdmission.current),
  currentBytes: bytesFor(previousGeneration.current), headGitBlob: previousGeneration.current.gitBlob,
  scriptBytes: bytesFor(previousGeneration.script), soundBytes: bytesFor(previousGeneration.sound),
};
const input = {
  previousInput, currentBytes, headGitBlob: git(["rev-parse", "HEAD:" + admission.path]),
  scriptBytes: await fs.readFile(path.join(root, admission.script.path)),
  soundBytes: await fs.readFile(path.join(root, admission.sound.path)),
};
const pins = runtimeAudioRecordingPins20261209(currentBytes, previousInput.currentBytes);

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
    assert.equal(git(["rev-parse", "HEAD:" + pin.path]), pin.gitBlob);
  }
  assert.equal(pins.length, 41);
  for (const recording of admission.recordings) {
    assert.equal(git(["rev-parse", admission.sourceParent + ":" + recording.originPath]), recording.gitBlob);
    assert.equal(git(["rev-parse", admission.sourceCommit + ":" + recording.path]), recording.gitBlob);
    const raw = bytesFor(recording);
    assert.equal(raw.length, recording.bytes); assert.equal(digest(raw), recording.sha256);
  }
});

test("the actual GameClient workflow preflight binds HEAD to 81 slots and all 41 original or copied recordings", async () => {
  const workflow = await fs.readFile(path.join(root, ".github/workflows/hunt-closure-v112.yml"), "utf8");
  const step = workflow.slice(workflow.indexOf("- name: Materialize and verify the original assets actually used by this recipe"));
  const body = step.match(/node --input-type=module <<'NODE'\n([\s\S]*?)\n          NODE/)?.[1].replace(/^          /gm, "");
  assert.ok(body, "the production workflow's actual Node materializer is present");
  const halves = body.split("execFileSync('git',['sparse-checkout','add','--stdin']");
  assert.equal(halves.length, 2, "run the real preflight before any checkout mutation");
  const observed = JSON.parse(execFileSync(process.execPath, ["--input-type=module"], {
    cwd: root, encoding: "utf8", timeout: 60000,
    input: halves[0] + "\nconsole.log(JSON.stringify({recordings:recordingPins.length,manifest:assets.find(row=>row.path===trackedCatalog),source:audio.sourceCommit,oldAssets:index.assets.length,preparedAssets:seen.size}));\n",
  }));
  assert.equal(observed.recordings, 41);
  assert.deepEqual(observed.manifest, { path: admission.path, ...admission.current });
  assert.equal(observed.source, admission.sourceCommit);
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

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  RUNTIME_AUDIO_ADMISSION_20261208 as previousAdmission,
  verifyRuntimeAudioAdmission20261208,
} from "./runtime-audio-admission-20261208.mjs";

/** 2f71674e contains the 78-slot producer and the earlier 57-slot manifest.
 * It is the generation source, never falsely cited as owning the new blob. */
export const RUNTIME_AUDIO_GENERATION_20261208 = Object.freeze({
  path: previousAdmission.path,
  sourceCommit: "2f71674e80ef8bc039f3d3f0fb7a3780f270177d",
  current: Object.freeze({
    bytes: 21229,
    sha256: "d8e3d4421334ed19308ee367742d5755d1b59e36d544d88d36fe1f9558989d49",
    gitBlob: "bb0987957c3772493bfe0a19b7156f2fe9adc67e",
  }),
  script: Object.freeze({
    path: "scripts/build-audio-manifest.mjs", bytes: 7207,
    sha256: "90eee01da3f116a37ec560a79f111523471aedd4479ca166cfc8db87199f144b",
    gitBlob: "55de32a17698418e3f9792691287a58e6c030c52",
  }),
  sound: Object.freeze({
    path: "app/game/sound.ts", bytes: 55564,
    sha256: "cfa1088ca3cd4810a5adb2fe8eaef164afac153b416502ec0739c5269696d72e",
    gitBlob: "1caafc8a1458de86059aa3e0d56247b5c2d2e55d",
  }),
  addedSlotIds: Object.freeze([
    "mask-flash", "yautja-click", "yautja-growl", "yautja-roar", "yautja-pain", "yautja-breath",
    "yautja-click-01", "yautja-click-02", "yautja-click-03",
    "yautja-growl-01", "yautja-growl-02", "yautja-growl-03",
    "yautja-roar-01", "yautja-roar-02", "yautja-roar-03",
    "yautja-pain-01", "yautja-pain-02", "yautja-pain-03",
    "yautja-breath-01", "yautja-breath-02", "yautja-breath-03",
  ]),
});

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
function verifyBytes(bytes, pin, label) {
  assert.equal(bytes.length, pin.bytes, label + " size changed");
  assert.equal(sha256(bytes), pin.sha256, label + " SHA256 changed");
  assert.equal(gitBlob(bytes), pin.gitBlob, label + " Git blob changed");
}

/** The frozen historical runtime inventory omits twelve recordings which its
 * audio manifest already names. A clean sparse checkout must mount the complete
 * pinned recording set before attempting to reproduce that manifest. */
export function runtimeAudioRecordingPins20261208(currentBytes) {
  verifyBytes(currentBytes, RUNTIME_AUDIO_GENERATION_20261208.current, "Generated current audio manifest");
  const pins = new Map();
  for (const entry of JSON.parse(currentBytes).entries) for (const source of entry.sources) {
    assert.ok(source.url.startsWith("/audio/"), "Audio recording must use a local public URL");
    const url = new URL(source.url, "https://local.invalid");
    const file = "public" + decodeURIComponent(url.pathname);
    assert.ok(/^[A-Za-z0-9._/-]+$/.test(file) && file.split("/").every(part => part && part !== "." && part !== ".."), "Unsafe audio recording path");
    assert.ok(Number.isSafeInteger(source.bytes) && source.bytes > 0 && /^[a-f0-9]{64}$/.test(source.sha256), "Invalid audio recording pin");
    assert.equal(url.searchParams.get("v"), source.sha256.slice(0, 16), "Audio URL must retain its content version");
    assert.ok(!pins.has(file), "Duplicate audio recording path");
    pins.set(file, { path: file, bytes: source.bytes, sha256: source.sha256 });
  }
  assert.equal(pins.size, 38, "All original recordings are required by the pinned producer");
  return [...pins.values()].sort((left, right) => left.path < right.path ? -1 : left.path > right.path ? 1 : 0);
}

export async function verifyRuntimeAudioGeneration20261208({
  historicalPin, historicalBytes, previousBytes, currentBytes, headGitBlob,
  scriptBytes, soundBytes, audioRoot,
}) {
  const generation = RUNTIME_AUDIO_GENERATION_20261208;
  const previousReceipt = verifyRuntimeAudioAdmission20261208({
    historicalPin, historicalBytes, currentBytes: previousBytes,
    headGitBlob: previousAdmission.current.gitBlob,
  });
  verifyBytes(scriptBytes, generation.script, "Audio producer");
  verifyBytes(soundBytes, generation.sound, "Audio slot source");
  verifyBytes(currentBytes, generation.current, "Generated current audio manifest");
  assert.equal(headGitBlob, generation.current.gitBlob, "HEAD must preserve the exact generated audio blob");

  const previous = JSON.parse(previousBytes), current = JSON.parse(currentBytes);
  const addedKeys = new Set(generation.addedSlotIds.map(id => "sfx/" + id));
  assert.equal(current.entries.length, 78);
  assert.deepEqual(current.entries.filter(row => addedKeys.has(row.category + "/" + row.id)),
    generation.addedSlotIds.map(id => ({ id, category: "sfx", folder: "sfx/" + id, sources: [], fallback: "procedural" })),
    "Exactly 21 optional declarations are added; no recording is fabricated");
  assert.deepEqual(current.entries.filter(row => !addedKeys.has(row.category + "/" + row.id)), previous.entries,
    "All 57 prior slots, their ordering and their 38 original recordings must remain exact");
  assert.equal(current.entries.reduce((count, row) => count + row.sources.length, 0), 38);

  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-audio-producer-"));
  try {
    const script = path.join(temporary, generation.script.path), sound = path.join(temporary, generation.sound.path);
    await fs.mkdir(path.dirname(script), { recursive: true });
    await fs.mkdir(path.dirname(sound), { recursive: true });
    await fs.writeFile(script, scriptBytes);
    await fs.writeFile(sound, soundBytes);
    const producer = await import(pathToFileURL(script).href);
    const slots = await producer.expectedAudioSlots(sound);
    const result = await producer.buildAudioManifest({ root: audioRoot, slots, write: false });
    assert.deepEqual(result.ignored, [], "The pinned audio producer must not ignore unreadable or empty sources");
    const generatedBytes = Buffer.from(JSON.stringify(result.manifest, null, 2) + "\n");
    verifyBytes(generatedBytes, generation.current, "Reproduced current audio manifest");
    assert.ok(generatedBytes.equals(currentBytes), "The published producer must reproduce every current manifest byte");
  } finally {
    await fs.rm(temporary, { recursive: true, force: true });
  }
  return {
    path: generation.path,
    historical: previousReceipt.historical,
    previousAdmission: previousReceipt,
    current: { ...generation.current },
    generation: {
      sourceCommit: generation.sourceCommit, command: "npm run audio:manifest",
      inputs: [{ ...generation.script }, { ...generation.sound }],
      previousManifestGitBlob: previousAdmission.current.gitBlob,
      slots: 78, preservedSlots: 57, addedSlotIds: [...generation.addedSlotIds],
      recordings: 38, recordedSourcesUnchanged: true, reproducedExactBytes: true,
    },
    scope: "Current bytes reproduced by the exact published producer and slot source. The original 56-slot receipt and intermediate 57-slot admission remain verified. The producer commit is not claimed to contain the generated 78-slot blob. No substitute recordings or canonical certification.",
  };
}

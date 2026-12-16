import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {buildAudioManifest, expectedAudioSlots} from "../build-audio-manifest.mjs";
import {runtimeAudioRecordingPins20261209} from "./runtime-audio-mimicry-20261209.mjs";

export const RUNTIME_AUDIO_FIELD_20261215 = Object.freeze({
  sourceCommit: "8cf42e1de3a3d1a7884a29350e19b1707db932f3",
  current: Object.freeze({"bytes":28933,"sha256":"da5f507ff0311bf250eda75300fd992f5566f99601f26e7989cfbe24daec1901","gitBlob":"cec683ead66af1866cc72642a38128469fe4467e"}),
  sound: Object.freeze({"path":"app/game/sound.ts","bytes":57115,"sha256":"709377aafc9c067a56c5765b59297a88e386c57a14f44a6d40c14560b795c56f","gitBlob":"e95d41bfe9ad7b93e85bc5adced7a3b871e111ee"}),
  generator: Object.freeze({"path":"scripts/build-field-audio.mjs","bytes":9728,"sha256":"e43143a75453756f28835296283affc86d61f6a17fdd626c82300f2bbae07346","gitBlob":"566b0267e1f1a4c7de02863c759702da9af7e30a"}),
});

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
function verify(bytes, pin, label) {
  assert.equal(bytes.length, pin.bytes, label + " size changed");
  assert.equal(sha256(bytes), pin.sha256, label + " SHA256 changed");
  if (pin.gitBlob) assert.equal(createHash("sha1").update("blob " + bytes.length + "\0")
    .update(bytes).digest("hex"), pin.gitBlob, label + " Git identity changed");
}

// The original 81 entries stay in order. Only previously empty SFX may acquire
// a single generated clip. All metadata and all existing recordings are kept.
export function runtimeAudioFieldPins20261215(currentBytes, mimicryBytes, generatedBytes) {
  verify(currentBytes, RUNTIME_AUDIO_FIELD_20261215.current, "Field audio manifest");
  const historic = runtimeAudioRecordingPins20261209(mimicryBytes, generatedBytes);
  const old = JSON.parse(mimicryBytes).entries;
  const entries = JSON.parse(currentBytes).entries;
  assert.equal(entries.length, 81);
  assert.equal(old.length, entries.length);
  const extra = [];
  for (const [index, entry] of entries.entries()) {
    const before = old[index];
    if (before.sources.length || !entry.sources.length) {
      assert.deepEqual(entry, before);
      continue;
    }
    assert.deepEqual({...entry, sources: []}, before);
    assert.equal(entry.category, "sfx");
    assert.equal(entry.sources.length, 1);
    const [sample] = entry.sources;
    assert.equal(sample.mime, "audio/wav");
    assert.match(entry.id, /^[a-z0-9-]+$/);
    assert.match(sample.sha256, /^[a-f0-9]{64}$/);
    const file = "/audio/sfx/" + entry.id + "/field.wav";
    assert.equal(sample.url, file + "?v=" + sample.sha256.slice(0, 16));
    extra.push({path:"public" + file, bytes:sample.bytes, sha256:sample.sha256});
  }
  assert.equal(historic.length, 41);
  assert.equal(extra.length, 26);
  const all = [...historic, ...extra];
  assert.equal(new Set(all.map(row=>row.path)).size, 67);
  return all;
}

// Historical producers scan directories. Give each one precisely the files it
// published and check their current bytes before copying them into isolation.
export async function withHistoricalAudio20261215(audioRoot, pins, run) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "yautja-prior-audio-"));
  try {
    const root = await fs.realpath(audioRoot);
    for (const pin of pins) {
      const file = pin.path.slice("public/audio/".length);
      assert.ok(pin.path.startsWith("public/audio/") && !file.includes("\\") &&
        file.split("/").every(part=>part && part !== "." && part !== ".."));
      const input = path.join(root, file);
      assert.equal(await fs.realpath(input), input);
      assert.ok((await fs.lstat(input)).isFile());
      const bytes = await fs.readFile(input);
      verify(bytes, pin, pin.path);
      const output = path.join(temp, file);
      await fs.mkdir(path.dirname(output), {recursive:true});
      await fs.writeFile(output, bytes, {flag:"wx"});
    }
    return await run(temp);
  } finally {
    await fs.rm(temp, {recursive:true, force:true});
  }
}

export async function verifyRuntimeAudioField20261215(root, mimicryBytes, generatedBytes) {
  const field = RUNTIME_AUDIO_FIELD_20261215;
  const sound = path.join(root, field.sound.path);
  const audioRoot = path.join(root, "public/audio");
  const bytes = await fs.readFile(path.join(audioRoot, "manifest.json"));
  const pins = runtimeAudioFieldPins20261215(bytes, mimicryBytes, generatedBytes);
  for (const pin of [field.generator, field.sound]) verify(await fs.readFile(path.join(root,pin.path)), pin, pin.path);
  const slots = await expectedAudioSlots(sound);
  assert.equal(slots.length, 81);
  const result = await buildAudioManifest({root:audioRoot,slots,write:false});
  assert.deepEqual(result.ignored, []);
  assert.ok(bytes.equals(Buffer.from(JSON.stringify(result.manifest,null,2)+"\n")),
    "The complete field manifest must reproduce exactly");
  return {sourceCommit:field.sourceCommit, slots:slots.length, recordings:pins.length, preservedRecordings:41,
    addedRecordings:pins.length-41, manifest:field.current, sound:field.sound, generator:field.generator,
    reproducedExactBytes:true, reproductionWriteMode:false};
}

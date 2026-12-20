import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { CUES, RATE, renderCue, cuePath } from "../scripts/build-hunt-signals-20261220.mjs";

const root = new URL("../public/audio/", import.meta.url);
const { entries } = JSON.parse(await readFile(new URL("manifest.json", root)));
const hash = data => createHash("sha256").update(data).digest("hex");

test("Every registered cue has a file and the original slots remain distinct", () => {
  assert.equal(new Set(entries.map(row => row.folder)).size, 81);
  assert.ok(entries.every(row => row.sources.length > 0));
  assert.equal(new Set(CUES.map(cuePath)).size, 14);
});

for (const cue of CUES) test("Reproduce and measure " + cue.id, async () => {
  const path = cuePath(cue);
  const wav = await readFile(new URL(path, root));
  const sha256 = hash(wav);
  const row = entries.find(r => r.id === cue.id && r.category === cue.category);
  assert.deepEqual(row.sources, [{url:"/audio/" + path + "?v=" + sha256.slice(0,16),
    mime:"audio/wav", bytes:wav.length, sha256}]);
  assert.equal(hash(renderCue(cue)), sha256);
  const count = Math.round(RATE * cue.seconds);
  assert.equal(wav.length, count * 2 + 44);
  assert.equal(wav.readUInt32LE(24), RATE);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  let peak = 0, power = 0;
  for (let i=44; i<wav.length; i+=2) {
    const x = wav.readInt16LE(i) / 32768;
    peak = Math.max(peak, Math.abs(x));
    power += x * x;
  }
  assert.ok(peak <= 0.74);
  assert.ok(Math.sqrt(power/count) >= 0.02);
  const jump = Math.abs(wav.readInt16LE(44) - wav.readInt16LE(wav.length-2)) / 32768;
  assert.ok(jump < (cue.category === "sfx" ? 0.001 : 0.03), "boundary jump " + jump);
});

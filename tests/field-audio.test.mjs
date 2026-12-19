import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { FIELD_AUDIO, FIELD_AUDIO_RATE, renderFieldAudio, writeFieldAudio } from "../scripts/build-field-audio.mjs";
import { GameAudio } from "../app/game/sound.ts";
import { attachHuntVocalReceipt, sampleHuntFace } from "../app/game/huntFacePerformance.ts";
import { YAUTJA_SYNTH_CLICK_ACCENTS_V285 } from "../app/game/systems/yautjaVocalTimingV285.ts";

const manifest = JSON.parse(await fs.readFile("public/audio/manifest.json", "utf8"));
const sourceOf = id => manifest.entries.find(e => e.id === id && e.category === "sfx").sources[0];
const readCue = id => fs.readFile("public/audio/sfx/" + id + "/field.wav");

test("26 distinct field renders match the delivered PCM, manifest, headroom and edge fades", async () => {
  const fingerprints = new Set();
  assert.equal(FIELD_AUDIO.filter(s => s.cue).length, 15);
  for (const spec of FIELD_AUDIO) {
    const raw = await readCue(spec.id), source = sourceOf(spec.id);
    assert.deepEqual(new Uint8Array(raw), renderFieldAudio(spec), spec.id);
    const digest = createHash("sha256").update(raw).digest("hex");
    fingerprints.add(digest);
    assert.equal(source.sha256, digest);
    assert.equal(source.bytes, raw.length);
    assert.equal(source.url, "/audio/sfx/" + spec.id + "/field.wav?v=" + digest.slice(0, 16));
    assert.equal(source.mime, "audio/wav");
    assert.equal(raw.toString("ascii", 0, 4), "RIFF");
    assert.equal(raw.toString("ascii", 8, 16), "WAVEfmt ");
    assert.equal(raw.readUInt32LE(4), raw.length - 8);
    assert.equal(raw.readUInt32LE(40), raw.length - 44);
    assert.equal(raw.readUInt16LE(20), 1);
    assert.equal(raw.readUInt16LE(22), 1);
    assert.equal(raw.readUInt16LE(34), 16);
    assert.equal(raw.readUInt32LE(24), FIELD_AUDIO_RATE);
    const count = (raw.length - 44) / 2;
    assert.equal(count / FIELD_AUDIO_RATE, spec.duration);
    const samples = Array.from({ length: count }, (_, n) => raw.readInt16LE(44 + 2 * n) / 32768);
    assert.equal(samples[0], 0); assert.equal(samples.at(-1), 0);
    let sum = 0, square = 0, peak = 0;
    for (const x of samples) { sum += x; square += x * x; peak = Math.max(peak, Math.abs(x)); }
    const rms = Math.sqrt(square / count);
    assert.ok(peak >= .06 && peak < .261, spec.id + " bounded peak");
    assert.ok(rms > .015 && rms < spec.rms + .00001, spec.id + " useful RMS");
    assert.ok(Math.abs(sum / count) < .00001, spec.id + " DC");
    if (spec.cue === "click") {
      for (const [i, a] of YAUTJA_SYNTH_CLICK_ACCENTS_V285.entries()) {
        const begin = Math.round(a.delay * FIELD_AUDIO_RATE);
        const end = begin + Math.round(a.toneDuration * FIELD_AUDIO_RATE);
        const next = Math.round((YAUTJA_SYNTH_CLICK_ACCENTS_V285[i + 1]?.delay ?? spec.duration) * FIELD_AUDIO_RATE);
        assert.ok(samples.slice(begin, end).some(x => Math.abs(x) > .05));
        assert.ok(samples.slice(end, next).every(x => x === 0), "the jaw rests in a real silent gap");
      }
    }
  }
  assert.equal(fingerprints.size, 26);
});

test("offline generation is idempotent and refuses to replace an edited take", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "field-audio-"));
  try {
    const first = await writeFieldAudio(root);
    assert.equal(first.manifest.entries.filter(e => e.sources.length).length, 26);
    assert.equal((await writeFieldAudio(root)).changed, false);
    const file = path.join(root, "sfx", "mask-flash", "field.wav");
    await fs.writeFile(file, "author edit");
    await assert.rejects(writeFieldAudio(root), { code: "EEXIST" });
    assert.equal(await fs.readFile(file, "utf8"), "author edit");
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

// The graph records scheduled buffers. PCM/header checks above are independent
// of this node double and do not claim a browser decode or a listening review.
function graph() {
  const voices = [];
  const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ connect(to) { return to; }, disconnect() {} });
  const game = new GameAudio();
  const context = {
    state: "running", currentTime: 10, sampleRate: FIELD_AUDIO_RATE,
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => ({ ...node(), frequency: param(), Q: param() }),
    createBufferSource: () => ({ ...node(), start() { voices.push(this.buffer); }, stop() {} }),
    close: async () => {},
  };
  game.context = context; game.effects = node(); game.master = node(); game.music = node();
  game.fileAudio.manifest = structuredClone(manifest);
  for (const spec of FIELD_AUDIO) {
    const source = sourceOf(spec.id);
    game.fileAudio.effects.set(spec.id, { state: "ready", source: source.url, attempts: 1,
      buffer: { duration: (source.bytes - 44) / (FIELD_AUDIO_RATE * 2), slot: spec.id } });
  }
  return { game, context, voices };
}
test("every loaded field event reaches its own effects buffer once, including all six suit cues", () => {
  const { game, voices } = graph();
  const direct = FIELD_AUDIO.filter(s => !s.cue);
  for (const spec of direct) game.playSfx(spec.id);
  assert.deepEqual(voices.map(buffer => buffer.slot), direct.map(s => s.id));
  game.dispose();
});

test("all 15 takes retain the selected variant, audio clock and explicit V285 click accents", () => {
  const { game, context, voices } = graph();
  for (const spec of FIELD_AUDIO.filter(s => s.cue)) {
    const voice = game.createYautjaVocalChannel();
    const receipt = voice.cue(spec.cue, { variant: spec.take });
    assert.equal(receipt.source, "recording");
    assert.equal(receipt.variant, spec.take);
    assert.equal(receipt.duration, spec.duration);
    assert.equal(voices.at(-1).slot, spec.id);
    if (spec.cue === "click") {
      const owner = {};
      assert.equal(receipt.clickTiming, "v285");
      attachHuntVocalReceipt(owner, receipt);
      const sample = age => {
        context.currentTime = receipt.startedAt + age;
        return sampleHuntFace(owner, { morph: "classic", now: context.currentTime, reduceMotion: true }).jawOpen;
      };
      for (const a of YAUTJA_SYNTH_CLICK_ACCENTS_V285) {
        assert.ok(sample(a.delay + .017) > .3);
        assert.equal(sample(a.delay + a.toneDuration + .01), 0);
      }
    }
    voice.dispose(); assert.equal(receipt.time(), null);
  }
  const changed = game.fileAudio.manifest.entries.find(e => e.id === "yautja-click-01");
  changed.sources[0].sha256 = "0".repeat(64);
  const other = game.createYautjaVocalChannel().cue("click", { variant: 0 });
  assert.equal(other.source, "recording");
  assert.equal(other.clickTiming, undefined, "a different file in the same slot has no inferred markers");
  game.dispose();
});

import assert from "node:assert/strict";
import test from "node:test";
import { YautjaVocalAudio, yautjaVocalSynthesis } from "../app/game/systems/yautjaVocalAudio.ts";
import {
  attachHuntVocalReceipt, getHuntFacePerformance, sampleHuntFace, setHuntFaceIntent,
  triggerHuntFaceCue,
} from "../app/game/huntFacePerformance.ts";
import { sampleYautjaFaceV267, deformYautjaFacePointV267 } from "../app/game/facialPerformanceV267.ts";

/** Record the production scheduler's actual oscillator onsets and gain attacks.
 * This is a node-level Web Audio double, not a second vocal scheduler. */
function audio() {
  const sources = [];
  const param = () => ({ value: 1, calls: [],
    setValueAtTime(value, at) { this.calls.push({ kind: "set", value, at }); this.value = value; },
    linearRampToValueAtTime(value, at) { this.calls.push({ kind: "attack", value, at }); this.value = value; },
    exponentialRampToValueAtTime(value, at) { this.calls.push({ kind: "release", value, at }); this.value = value; },
    cancelScheduledValues() {},
  });
  const node = () => ({ connections: [], connect(to) { this.connections.push(to); return to; }, disconnect() {} });
  const source = kind => {
    const value = { ...node(), kind, frequency: param(), onended: null,
      start(at) { this.startedAt = at; }, stop(at) { this.stoppedAt = at; } };
    sources.push(value); return value;
  };
  const context = { currentTime: 10, sampleRate: 8000,
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => ({ ...node(), frequency: param(), Q: param() }),
    createOscillator: () => source("tone"),
    createBufferSource: () => source("noise"),
    createBuffer: (_channels, frames) => ({ getChannelData: () => new Float32Array(frames) }),
  };
  const channel = new YautjaVocalAudio({ graph: () => ({ context, effects: node() }), unlock: async () => {} });
  return { context, sources, channel,
    advance(age) {
      context.currentTime = 10 + age;
      for (const value of sources) if (value.stoppedAt <= context.currentTime) value.onended?.();
    },
  };
}
const sample = (owner, now, options = {}) => sampleHuntFace(owner, {
  morph: "classic", now, reduceMotion: true, ...options,
});
const lower = face => ({ jawOpen: face.jawOpen, throatCompression: face.throatCompression, mandibles: face.mandibles });
const zero = { jawOpen: 0, throatCompression: 0, mandibles: { upperLeft: 0, upperRight: 0, lowerLeft: 0, lowerRight: 0 } };
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-10, `${message}: ${a} / ${b}`);

test("each of the four scheduled click attacks has a visible articulation, including the first after rest", () => {
  const f = audio(), owner = {};
  sample(owner, 1);
  const receipt = Object.freeze(f.channel.cue("click"));
  assert.equal(receipt.source, "synth");
  attachHuntVocalReceipt(owner, receipt);
  assert.deepEqual(lower(sample(owner, 1)), zero, "receipt onset remains continuous");
  const tones = f.sources.filter(value => value.kind === "tone");
  assert.equal(tones.length, 4);
  for (const tone of tones) {
    const attack = tone.connections[0].connections[0].gain.calls.find(call => call.kind === "attack");
    f.advance(attack.at - 10);
    const face = sample(owner, 1 + attack.at - 10);
    assert.ok(face.jawOpen > .35, `actual audio attack at ${attack.at - 10}s must open the mandibules: ${face.jawOpen}`);
    assert.ok(face.throatCompression > .15);
    assert.ok(face.mandibles.upperLeft < 0 && face.mandibles.upperRight > 0);
    assert.ok(face.mandibles.lowerLeft > 0 && face.mandibles.lowerRight < 0);
    assert.equal(getHuntFacePerformance(owner).vocalReceipt, receipt);
  }
  f.channel.dispose();
});

test("no extra mandibular click is invented in the three actual silent gaps", () => {
  const f = audio(), owner = {}, receipt = Object.freeze(f.channel.cue("click"));
  attachHuntVocalReceipt(owner, receipt);
  for (const age of [.13, .32, .54]) {
    f.advance(age);
    assert.ok(f.sources.every(value => age < value.startedAt - 10 || age >= value.stoppedAt - 10),
      `${age}s is outside every scheduled tone and noise, including their release tail`);
    assert.deepEqual(lower(sample(owner, 1 + age)), zero, `silent gap at ${age}s must return to rest`);
  }
  f.channel.dispose();
});

test("the audio timings, durations, pitch, noise and mask mix remain exactly the authored four-click pattern", () => {
  for (const variant of [0, 1, 2]) for (const closed of [false, true]) {
    const sound = yautjaVocalSynthesis("click", closed, variant);
    const pitch = 1 + (variant - 1) * .045, gain = closed ? .84 : 1, cutoff = closed ? 1050 : 3400;
    assert.deepEqual(sound, {
      tones: [0, .16, .37, .67].map((delay, i) => ({ frequency: (185 + i * 26) * pitch,
        endFrequency: (125 + i * 12) * pitch, delay, duration: .10 + (i % 2) * .025,
        gain: .05 * gain, type: "triangle", filterFrequency: cutoff })),
      noises: [0, .16, .37, .67].map((delay, i) => ({ delay, duration: .073, gain: .055 * gain,
        filterType: "bandpass", filterFrequency: Math.min(cutoff, 1450 + i * 190), endFilterFrequency: 620 })),
    });
  }
});

test("a delayed received click joins its current accent, never a restarted or stretched scene-time pattern", () => {
  const f = audio(), owner = {};
  const receipt = Object.freeze(f.channel.cue("click", { offsetSeconds: .54 }));
  attachHuntVocalReceipt(owner, receipt);
  assert.deepEqual(lower(sample(owner, 400)), zero);
  f.advance(.148);
  const live = sample(owner, 400.002);
  assert.ok(live.jawOpen > .35, "the fourth accent is due at audio age .688 although scene time moved by only .002s");
  near(receipt.time(), .688, "the original audio age is preserved");
  const rewound = sample(owner, .01);
  assert.deepEqual(lower(rewound), lower(live), "scene rewind cannot shift the received audio accent");
  f.channel.dispose();
});

test("pause freezes the exact displayed click and resumes a stopped receipt by relaxing without replay", () => {
  const f = audio(), owner = {};
  attachHuntVocalReceipt(owner, Object.freeze(f.channel.cue("click")));
  f.advance(.388);
  const before = sample(owner, 1);
  assert.ok(before.jawOpen > .35);
  assert.equal(sample(owner, 1, { paused: true }), before);
  f.channel.stop();
  assert.equal(sample(owner, 20, { paused: true }), before);
  const resumed = sample(owner, 20.1);
  assert.deepEqual(lower(resumed), lower(before));
  const half = sample(owner, 20.18);
  assert.ok(half.jawOpen > 0 && half.jawOpen < before.jawOpen);
  assert.deepEqual(lower(sample(owner, 20.3)), zero);
  assert.deepEqual(lower(sample(owner, 20.67)), zero, "a stopped receipt cannot repeat the fourth click");
});

test("natural end, pre-emption and future callback cannot resurrect a finished click", () => {
  const f = audio(), owner = {}, receipt = Object.freeze(f.channel.cue("click"));
  attachHuntVocalReceipt(owner, receipt);
  for (let frame = 0; frame <= 70; frame++) { f.advance(frame / 60); sample(owner, 1 + frame / 60); }
  assert.equal(receipt.time(), null);
  assert.deepEqual(lower(sample(owner, 2.2)), zero);
  attachHuntVocalReceipt(owner, receipt);
  assert.deepEqual(lower(sample(owner, 2.67)), zero);
  f.channel.stop();
  const next = Object.freeze(f.channel.cue("click")); attachHuntVocalReceipt(owner, next);
  const pain = Object.freeze(f.channel.cue("pain"));
  assert.equal(next.time(), null);
  attachHuntVocalReceipt(owner, pain);
  sample(owner, 3);
  f.advance(1.34);
  assert.equal(sample(owner, 3.17).cue, "pain");
  f.channel.dispose();
});

test("all native families keep explicit clicks with reduced motion and hide only the opaque lower face", () => {
  for (const morph of ["classic", "elder", "super", "feral"]) {
    const owner = {}, receipt = Object.freeze({ cue: "click", source: "synth", duration: 1.1,
      startedAt: 10, time: () => .388 });
    attachHuntVocalReceipt(owner, receipt);
    const open = sample(owner, 1, { morph });
    assert.ok(open.jawOpen > .35, `${morph} retains deliberate clicks with reduced motion`);
    assert.equal(open.leftBlink, 0);
    const opaque = sample(owner, 1.1, { morph, maskWorn: true });
    assert.deepEqual(lower(opaque), zero);
    assert.deepEqual(lower(sample(owner, 1.2, { morph, maskWorn: false })), lower(open));
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
      const a = deformYautjaFacePointV267(x / 20, y / 20, open);
      const b = deformYautjaFacePointV267((x + 1) / 20, y / 20, open);
      const c = deformYautjaFacePointV267(x / 20, (y + 1) / 20, open);
      const d = deformYautjaFacePointV267((x + 1) / 20, (y + 1) / 20, open);
      for (const [p, q, r] of [[a, b, d], [a, d, c]]) assert.ok(
        (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > .0001, `${morph}: triangle remains unfolded`);
    }
  }
});

test("look, deliberate eyelids and exertion stay independent of the four received accents", () => {
  const owner = {}, clock = { age: .37 }, receipt = Object.freeze({ cue: "click", source: "synth",
    duration: 1.1, startedAt: 10, time: () => clock.age });
  attachHuntVocalReceipt(owner, receipt); sample(owner, 1);
  triggerHuntFaceCue(owner, "blink", 1); setHuntFaceIntent(owner, { gaze: { x: .8, y: -.5 }, exertion: .7 });
  clock.age = .388;
  const face = sample(owner, 1.1);
  assert.ok(face.leftBlink > .9 && face.gazeX > .5 && face.gazeY < -.3);
  assert.ok(face.jawOpen > .35);
  assert.equal(getHuntFacePerformance(owner).vocalReceipt, receipt);
  clock.age = .54;
  const gap = sample(owner, 1.2);
  assert.ok(gap.jawOpen > 0 && gap.jawOpen < .03, "only the separately requested physical effort remains in the silent gap");
});

test("recordings without anatomical timing and silent previews retain their generic authored curve", () => {
  for (const [source, duration] of [["recording", 1.1], ["recording", 2.2], [undefined, 1.1]]) {
    const owner = {}, age = .54;
    if (source) attachHuntVocalReceipt(owner, Object.freeze({ cue: "click", source, duration,
      startedAt: 10, time: () => age }));
    else triggerHuntFaceCue(owner, "click", 0, null);
    const face = sample(owner, age);
    const generic = sampleYautjaFaceV267({ morph: "classic", cue: "click", cueAt: 0,
      now: age / duration * 1.1, reduceMotion: true });
    assert.deepEqual(lower(face), lower(generic));
  }
});

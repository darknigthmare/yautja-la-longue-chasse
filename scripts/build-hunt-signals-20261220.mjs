// Original game audio for La Longue Chasse. Render offline in Node, without
// network access, samples, film recordings or dependencies on system codecs.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildAudioManifest } from "./build-audio-manifest.mjs";

export const RATE = 24000;
const voices = { click: 1.1, growl: 1.6, roar: 2.1, pain: .75, breath: 1.4 };
const pod = { arm: .43, cancel: .35, detonate: 1.48 };
// Each cue has eight phrases. Rates are derived from phrase length to
// preserve the downbeat across the loop, including the asymmetrical boss metre.
const scores = {
  galaxy:      { seconds: 48, beats: 6, root: 55,  bass: [0,0,5,3, 0,-2,-5,-2], line: [12,19,26,22,17,15,19,10] },
  exploration: { seconds: 48, beats: 8, root: 49,  bass: [0,5,0,-2, 0,7,5,-2], line: [7,15,12,17,10,19,22,14] },
  combat:      { seconds: 36, beats: 8, root: 55,  bass: [0,0,1,0, 3,1,-2,0], line: [7,12,6,7,13,7,10,6] },
  boss:        { seconds: 32, beats: 7, root: 49,  bass: [0,-1,0,6, 0,-1,3,-2], line: [12,6,7,1,12,1,6,13] },
  homeworld:   { seconds: 48, beats: 6, root: 65.4064, bass: [0,-5,0,3, -2,-5,5,0], line: [12,7,15,19,17,10,7,14] },
};
export const CUES = [
  ...Object.entries(pod).map(([name, seconds]) => ({ id: "pod-" + name, seconds, category: "sfx" })),
  ...Object.entries(voices).map(([name, seconds]) => ({ id: "yautja-" + name, seconds, category: "sfx" })),
  { id: "homeworld-city", seconds: 36, category: "ambience" },
  ...Object.entries(scores).map(([id, s]) => ({ id, seconds: s.seconds, category: "music" })),
];

const table = Float64Array.from({ length: 32768 }, (_, i) => Math.round(1e8 * Math.sin(i * Math.PI / 16384)) / 1e8);
const sin = turns => table[Math.floor(turns * 32768) & 32767];
const pitch = semitones => Math.round(1e6 * 2 ** (semitones / 12)) / 1e6;
const clamp = x => Math.max(0, Math.min(1, x));
function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
const env = (time, duration, attack, release) => ease(time / attack) * ease((duration - time) / release);
function roll(id) {
  let seed = 121147;
  for (const c of id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 2147483648 - 1;
  };
}

function signal(id, mix, random) {
  if (id === "pod-detonate") {
    let low = 0, wash = 0;
    mix(0, 1.48, (t, d) => {
      low += (.31 - .28 * ease(t)) * (random() - low);
      wash += .49 * (random() - wash);
      return env(t, d, .003, 1.43) * (1.45 * low + .22 * wash * clamp(1 - 2 * t)) +
        env(t, .75, .006, .72) * .71 * sin(t * (78 - 33.333 * t)) +
        env(t, .17, .002, .165) * .34 * sin(t * (190 - 406 * t));
    });
    return;
  }
  const up = id === "pod-arm";
  (up ? [330, 495, 660] : [440, 220]).forEach((hz, i) => {
    mix(i * .115, .16, t => {
      const ph = hz * t * (1 + (up ? .05 : -.2) * Math.min(.5, t / .17));
      return env(t, .085, .004, .031) * (sin(ph) + .13 * sin(ph * 3)) +
        env(t, .16, .002, .155) * .18 * sin(t * hz * 2.63) + .12 * env(t, .014, .001, .012) * random();
    });
  });
}

function vocal(id, duration, mix, random) {
  if (id === "yautja-click") {
    [0, .16, .37, .67].forEach((start, i) => {
      const hz = [225, 304, 255, 190][i];
      for (const offset of [0, .024]) {
        let hiss = 0;
        mix(start + offset, .11, t => {
          hiss += .49 * (random() - hiss);
          const phase = t * hz * (1.35 - t * 3.2);
          return (offset ? .35 : 1) * env(t, .11, .001, .109) *
            (.64 * sin(phase) + .23 * sin(4.32 * phase) + .16 * sin(7.23 * phase) + .48 * hiss);
        });
      }
    });
    return;
  }
  let phase = 0, slow = 0, mid = 0, fast = 0;
  const breath = id === "yautja-breath", pain = id === "yautja-pain", roar = id === "yautja-roar";
  mix(0, duration, (t, d) => {
    const x = t / d, noise = random();
    slow += .036 * (noise - slow);
    mid += .17 * (noise - mid);
    fast += .52 * (noise - fast);
    const opening = ease(x * (pain ? 8 : 3.4)) * ease((1 - x) * 1.7);
    phase += ((pain ? 103 : roar ? 66 : 53) + opening * (pain ? 85 : roar ? 63 : 22) +
      3 * sin(5.1 * t) + 2.6 * sin(19 * t) + slow * 14) / RATE;
    const rasp = .38 * (mid - slow) + .16 * (fast - mid);
    if (breath) {
      const intake = env(t, .51, .25, .24);
      const release = env(t - .49, .91, .21, .53);
      return intake * (rasp + .23 * (fast - mid)) + release * (rasp + .36 * slow + .025 * sin(phase));
    }
    const p = phase + .034 * sin(phase * .49) + .048 * slow;
    const folds = .34 * sin(p * .5) + .52 * sin(p) + .25 * sin(p * 2.02) + .14 * sin(3 * p);
    const throat = sin(4 * p + .14 * sin(p)) + .5 * sin(8 * p + .24 * sin(1.5 * p)) + .34 * sin(13 * p);
    return env(t, d, pain ? .012 : .14, d * .32) * (.79 + .18 * sin(phase * .18)) *
      (folds + (.07 + .16 * opening) * throat + (roar ? 1.55 : .8) * rasp);
  });
}

function instruments(mix, random) {
  const ring = (start, hz, gain, length) => {
    const detune = 1 + .003 * random();
    mix(start, length, (t, d) => {
      const ph = t * hz * detune;
      const tail = clamp(1 - t / d);
      return gain * ease(t * 400) * tail * tail * (sin(ph) + .42 * sin(2.64 * ph) +
        tail * (.31 * sin(4.09 * ph) + .11 * sin(6.7 * ph)) + .27 * sin(ph * 1.007));
    });
  };
  const drum = (start, hz, gain, length) => {
    let edge = 0;
    mix(start, length, (t, d) => {
      const snap = clamp(1 - 17 * t);
      edge += .45 * (random() - edge);
      const ph = hz * (t + .04 * (1 - snap * snap));
      return gain * env(t, d, .0015, d) * (sin(ph) + .35 * sin(1.54 * ph) + snap * (.77 * edge + .22 * sin(ph * 3.8)));
    });
  };
  const horn = (start, hz, gain, length, growl) => {
    const flutter = 3 + random();
    mix(start, length, (t, d) => {
      const swell = env(t, d, Math.min(.95, d * .33), d * .5);
      const ph = hz * t - .18 * ease(t * 4) + .019 * sin(t * flutter);
      return gain * swell * (.54 * sin(ph + .035 * sin(ph * 2)) + .38 * sin(ph * 1.006) +
        .22 * sin(ph * 2) + .12 * sin(ph * 3.005) + growl * swell * (.18 * sin(5 * ph) + .14 * sin(7 * ph)));
    });
  };
  return {ring, drum, horn};
}

function city(mix, random) {
  const {ring, drum, horn} = instruments(mix, random);
  // Overlapping wind and distant crowd bands. No spoken dialogue.
  for (let i = 0; i < 12; i++) {
    let rumble = 0, air = 0, mid = 0;
    const gain = .65 + .22 * random();
    mix(i * 3 - 1, 7.5, (t, d) => {
      const n = random();
      rumble += .016 * (n - rumble);
      mid += (.064 + .032 * sin(.27 * t)) * (n - mid);
      air += .32 * (n - air);
      return gain * env(t, d, 3.4, 3.9) * (1.4 * rumble + .38 * mid + .067 * (air - mid));
    });
    if (i % 3 !== 2) horn(3 * i + .4, 91 + random() * 4, .061, 4.2, .14);
  }
  for (const [time, hz, gain] of [[1.1,368,.11],[2,365,.09],[3.36,497,.056],[12.4,271,.09],
    [13.28,283,.106],[17.74,481,.061],[21.5,368,.09],[22.08,372,.082],[31.3,247,.08]]) {
    ring(time, hz, gain, 1.28);
    drum(time, 102, gain * 1.34, .27);
    ring(time + .19, hz, gain * .26, 1.7);
  }
}

function score(id, mix, random) {
  const s = scores[id], {ring, drum, horn} = instruments(mix, random);
  const phrase = s.seconds / 8, beat = phrase / s.beats;
  const boss = id === "boss", battle = boss || id === "combat", home = id === "homeworld";
  for (let bar = 0; bar < 8; bar++) {
    const at = bar * phrase, freq = semis => s.root * pitch(s.bass[bar] + semis);
    const arc = [.53, .65, .71, .58, .92, 1, .9, .51][bar];
    horn(at - .21, freq(0), .32, phrase * 1.25, battle ? .9 : .2);
    horn(at + beat, freq(bar === 5 && boss ? 6 : 7), arc * .21, phrase, .24);
    if (bar % 2 === 0) horn(at, s.root * 2, .12, phrase * 2.2, .3);
    const melody = s.line[bar];
    const shimmer = (offset, ratio, level) => {
      const start = at + beat * offset;
      ring(start, freq(ratio), level, battle ? 1.16 : 2.71);
      ring(start + beat * .75, freq(ratio), level * .26, 1.71);
    };
    if (battle) {
      // Combat uses paired strikes. The larger creature breaks the accent into 3+2+2.
      const hits = boss ? [0,1.5,2.5,3,4,5,6.5] : [0,1,1.5,3,4,4.75,6,7.5];
      hits.forEach((offset, i) => {
        if (arc < .6 && i % 2) return;
        const down = i === 0 || offset === 4 || (boss && offset === 3);
        drum(at + beat * offset + .009 * random(), down ? (boss ? 49 : 68) : 113 + 18 * random(),
          arc * (down ? .87 : .39), down ? .62 : .28);
      });
      if (bar !== 7) for (let i = 0; i < s.beats; i++) {
        const gain = (i % 3 ? .053 : .084) * arc;
        ring(at + (i + .51) * beat, freq(31 + (i % 2) * 2), gain, .1);
      }
      horn(at + 2.4 * beat, freq(melody), .43 * arc, beat * 2.5, 1);
      shimmer(boss ? 5 : 6, melody + 12, .17);
      if (bar === 3 || bar === 6) for (let i = 0; i < 4; i++) {
        drum(at + phrase - (4 - i) * beat / 4, 112 + i * 18, .16 + .035 * i, .23);
      }
    } else if (id === "galaxy") {
      shimmer(0, melody + 12, .19);
      shimmer(2.5, 31, .092);
      if (bar % 2) shimmer(4, s.line[bar - 1] + 12, .15);
      horn(at + 1.65 * beat, freq(melody), .23, 4.4, .06);
    } else if (home) {
      for (const i of [0, 3, 4.5]) drum(at + beat * i, i ? 93 : 59, i ? .18 : .31, .58);
      horn(at + .33 * beat, freq(melody), .28 + arc * .18, beat * 3.8, .51);
      shimmer(3.75, melody + 7, .14);
      shimmer(5, 19, .081);
    } else {
      for (const i of [0, 3, 5.5]) drum(at + beat * i, i ? 146 : 82, i ? .09 : .21, .29);
      shimmer(1, melody + 12, .11);
      shimmer(4.5, 26, .12);
      if (bar % 2) horn(at + 2 * beat, freq(melody), .23, 3.3, .11);
      for (let i = 0; i < 3; i++) ring(at + (6 + i / 3) * beat, 430 + i * 83, .052, .07);
    }
  }
}

function pcm(samples, rms, ceiling) {
  const n = samples.length;
  const bytes = new Uint8Array(44 + 2 * n), view = new DataView(bytes.buffer);
  const put = (at, s) => { for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i); };
  put(0, "RIFF"); put(8, "WAVEfmt "); put(36, "data");
  for (const [at, value] of [[4,bytes.length-8],[16,16],[24,RATE],[28,RATE*2],[40,n*2]]) view.setUint32(at,value,true);
  for (const [at, value] of [[20,1],[22,1],[32,2],[34,16]]) view.setUint16(at,value,true);
  let sum = 0, power = 0, peak = 0;
  for (const x of samples) sum += x;
  for (let i = 0; i < n; i++) {
    const x = samples[i] -= sum / n;
    peak = Math.max(peak, Math.abs(x));
    power += x * x;
  }
  if (!(power > 0) || !Number.isFinite(power)) throw Error("Invalid audio");
  const gain = Math.min(ceiling / peak, rms / Math.sqrt(power / n));
  for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.round(32767 * samples[i] * gain), true);
  return bytes;
}

export function renderCue(spec) {
  const n = Math.round(spec.seconds * RATE), data = new Float64Array(n), random = roll(spec.id);
  // Wrap resonances across both ends, rather than fading the musical pulse out.
  function mix(start, duration, paint) {
    const count = Math.round(duration * RATE);
    let at = (Math.round(start * RATE) + n) % n;
    for (let i = 0; i < count; i++) {
      data[at] += paint(i / RATE, duration);
      if (++at === n) at = 0;
    }
  }
  if (spec.category === "music") score(spec.id, mix, random);
  else if (spec.category === "ambience") city(mix, random);
  else if (spec.id.startsWith("pod-")) signal(spec.id, mix, random);
  else vocal(spec.id, spec.seconds, mix, random);
  if (spec.category !== "sfx") return pcm(data, spec.category === "ambience" ? .056 : .116, .73);
  return pcm(data, spec.id === "pod-detonate" ? .075 : spec.id === "yautja-breath" ? .025 : .043, .33);
}

export const cuePath = row => row.category + "/" + row.id + "/signal.wav";
export async function writeCues(root) {
  for (const spec of CUES) {
    const path = join(root, cuePath(spec)), bytes = renderCue(spec);
    await mkdir(dirname(path), {recursive:true});
    try { await writeFile(path, bytes, {flag:"wx"}); }
    catch (error) {
      if (error.code !== "EEXIST" || !(await readFile(path)).equals(bytes)) throw error;
    }
  }
  return buildAudioManifest({root});
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const root = process.argv[2] ?? fileURLToPath(new URL("../public/audio/", import.meta.url));
  const result = await writeCues(root);
  console.log(CUES.length, result.manifest.version);
}

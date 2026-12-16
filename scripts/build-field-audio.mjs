/** Original short cues for La Longue Chasse. No recordings, codecs, network
 * or runtime synthesis dependencies. Run offline with Node strip-types. */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAudioManifest } from "./build-audio-manifest.mjs";
import { YAUTJA_VOCAL_PRESETS, YAUTJA_VOCAL_RECORDING_SLOTS } from "../app/game/systems/yautjaVocalAudio.ts";
import { YAUTJA_SYNTH_CLICK_ACCENTS_V285 } from "../app/game/systems/yautjaVocalTimingV285.ts";

export const FIELD_AUDIO_RATE = 24000;
const rate = FIELD_AUDIO_RATE, tau = Math.PI * 2;
const bounded = x => Math.max(0, Math.min(1, x));
const smooth = x => { const t = bounded(x); return t * t * (3 - 2 * t); };
const envelope = (t, duration, attack, release) => smooth(t / attack) * smooth((duration - t) / release);

const effects = [
  ["mask-flash", .17, .032], ["field-work", .19, .026], ["field-secure", .29, .034],
  ["canopy-grab", .24, .038], ["canopy-release", .27, .029],
  ["vacuum-step", .16, .026], ["vacuum-impact", .32, .047], ["vacuum-energy", .26, .03],
  ["vacuum-field-warning", .36, .035], ["vacuum-field-active", .41, .035], ["vacuum-field-clear", .36, .032],
];
const voiceLevels = { click: .029, growl: .048, roar: .063, pain: .056, breath: .021 };
export const FIELD_AUDIO = [
  ...effects.map(([id, duration, rms]) => ({ id, duration, rms })),
  ...Object.entries(YAUTJA_VOCAL_RECORDING_SLOTS).flatMap(([cue, slots]) => slots.map((id, take) =>
    ({ id, take, cue, duration: YAUTJA_VOCAL_PRESETS[cue].duration, rms: voiceLevels[cue] }))),
];
function noise(id) {
  let seed = 0x71a1b47d;
  for (const c of id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return seed / 2147483648;
  };
}
// Two-pole resonator. The bandwidth controls the decay of the excited material.
function resonance(frequency, bandwidth) {
  const pole = Math.exp(-Math.PI * bandwidth / rate);
  const a = 2 * pole * Math.cos(tau * frequency / rate), b = pole * pole;
  let previous = 0, before = 0;
  return input => {
    const sample = input * (1 - pole) + a * previous - b * before;
    before = previous; previous = sample;
    return sample;
  };
}
function layer(samples, start, duration, attack, release, generate) {
  const offset = Math.round(start * rate), length = Math.round(duration * rate);
  for (let i = 0; i < length && i + offset < samples.length; i++) {
    const t = i / rate, fraction = i / Math.max(1, length - 1);
    samples[offset + i] += generate(t, fraction) * envelope(t, duration - 1 / rate, attack, release);
  }
}
function fieldEffect(out, id, rnd) {
  function tone(start, length, low, high, gain) {
    layer(out, start, length, .004, length * .53, (t, r) =>
      gain * Math.sin(tau * t * (low + (high - low) * r / 2)) * Math.exp(-2.2 * r));
  }
  function contact(start, length, frequency, width, gain) {
    const shape = resonance(frequency, width);
    layer(out, start, length, .003, length * .3, (_, r) => gain * shape(rnd()) * Math.exp(-3.3 * r));
  }
  switch (id) {
    case "mask-flash":
      tone(0, .13, 560, 1280, .75); tone(.025, .14, 1095, 1510, .16); contact(.01, .09, 2450, 900, .24);
      break;
    case "field-work":
      contact(0, .155, 1400, 780, 1); contact(.064, .12, 810, 410, .54); tone(.003, .075, 297, 180, .2);
      break;
    case "field-secure":
      contact(0, .08, 620, 250, .85); tone(.024, .17, 350, 370, .6); tone(.094, .19, 518, 526, .52);
      break;
    case "canopy-grab":
      contact(0, .16, 280, 180, .57); tone(.01, .135, 120, 71, .76);
      contact(.048, .17, 1610, 830, .7); contact(.084, .15, 2850, 970, .36);
      break;
    case "canopy-release":
      contact(0, .21, 850, 420, .78); contact(.053, .21, 1900, 950, 1.24); tone(.008, .14, 155, 225, .26);
      break;
    case "vacuum-step":
      contact(0, .105, 190, 132, .4); tone(.01, .135, 114, 78, .5);
      break;
    case "vacuum-impact":
      contact(0, .29, 206, 120, .82); tone(.004, .31, 99, 62, .68); contact(.048, .16, 320, 95, .6);
      break;
    case "vacuum-energy":
      tone(0, .235, 345, 159, .68); tone(.015, .24, 519, 254, .22);
      break;
    case "vacuum-field-warning":
      tone(0, .15, 385, 387, .7); tone(.119, .216, 510, 513, .85); tone(.121, .18, 1020, 1026, .13);
      break;
    case "vacuum-field-active":
      tone(0, .185, 145, 137, .55); tone(.116, .285, 96, 91, .78); contact(.016, .35, 155, 66, .32);
      break;
    case "vacuum-field-clear":
      tone(0, .185, 340, 340, .73); tone(.119, .23, 255, 253, .57);
      break;
    default: throw new Error("Unknown field effect " + id);
  }
}
function vocal(out, { cue, take, duration }, rnd) {
  // Three different resonant cavities and glottal contours per family.
  const pitch = [.932, 1, 1.079][take], body = [.88, 1.04, 1.14][take];
  if (cue === "click") {
    const stresses = [[.98, .62, .82, .5], [.65, 1, .48, .9], [.69, .52, .87, 1.05]][take];
    for (const [i, a] of YAUTJA_SYNTH_CLICK_ACCENTS_V285.entries()) {
      const rasp = resonance((1450 + 190 * i) * body, 570), hollow = resonance((470 + 42 * i) * body, 100);
      let phase = 0;
      layer(out, a.delay, a.toneDuration, Math.min(.018, a.toneDuration * .15), a.toneDuration * .68, (t, r) => {
        phase += tau * pitch * (185 + 26 * i - (60 + i * 14) * r) / rate;
        const excit = rnd() * smooth((a.noiseDuration - t) / .012);
        return stresses[i] * Math.exp(-2.1 * r) * (.44 * Math.sin(phase) + .47 * hollow(excit) + 1.24 * rasp(excit));
      });
    }
    return;
  }
  if (cue === "breath") {
    const air = resonance(755 * body, 360), throat = resonance(325 * body, 140);
    const split = [.33, .455, .53][take];
    layer(out, 0, duration, .12, .29, (t, r) => {
      const pressure = r < split ? .64 * Math.sin(Math.PI * r / split) :
        Math.sin(Math.PI * (r - split) / (1 - split));
      const wind = rnd();
      return pressure * ((1 - .68 * r) * air(wind) + (.17 + r * .42) * throat(wind) +
        .054 * Math.sin(tau * pitch * t * (71 - 6 * r)));
    });
    return;
  }
  const pain = cue === "pain", roar = cue === "roar";
  const f0 = (pain ? 141 : roar ? 74 : 91) * pitch;
  const low = resonance((pain ? 620 : roar ? 455 : 335) * body, 103);
  const high = resonance((pain ? 1580 : roar ? 1160 : 880) * body, 255);
  const hiss = resonance((pain ? 2400 : 1780) * body, 720);
  let phase = 0, drift = 0;
  layer(out, 0, duration, pain ? .022 : roar ? .13 : .21, duration * (pain ? .54 : .31), (t, r) => {
    drift = .992 * drift + .008 * rnd();
    const swell = Math.sin(Math.PI * Math.pow(r, [.67, .85, 1.13][take]));
    const bend = 1 - r * (pain ? .47 : .35) + swell * (roar ? .43 : .15);
    phase += tau * f0 * (bend + .035 * Math.sin(tau * (4 + take) * t) + drift * .58) / rate;
    const pulse = Math.max(0, Math.sin(phase)) ** 6 - .15625;
    const breath = rnd() * (.13 + .25 * swell), throat = pulse + breath;
    const tremor = .82 + .18 * Math.sin(tau * (17 + take * 3.2) * t + .7 * Math.sin(phase * .5));
    const voice = .42 * Math.sin(phase) + .18 * Math.sin(phase * .5) + low(throat) +
      (roar ? 1.2 : .73) * high(throat) + .7 * hiss(breath);
    return tremor * (pain ? 1.17 - r : .44 + .65 * swell) * Math.tanh(voice * 1.5);
  });
}
function pcm(samples, rmsLimit) {
  const bytes = new Uint8Array(44 + samples.length * 2), view = new DataView(bytes.buffer);
  const ascii = (offset, text) => { for (let i = 0; i < text.length; i++) bytes[offset + i] = text.charCodeAt(i); };
  ascii(0, "RIFF"); view.setUint32(4, bytes.length - 8, true); ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ascii(36, "data"); view.setUint32(40, samples.length * 2, true);
  // Remove DC only inside audible regions. In particular the click gaps
  // and the ends of every take stay exactly silent after quantisation.
  let sum = 0, weight = 0;
  for (const x of samples) { sum += x; weight += Math.abs(x); }
  if (!(weight > 0)) throw new Error("Silent or non-finite cue");
  let peak = 0, square = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i] -= sum / weight * Math.abs(samples[i]);
    peak = Math.max(peak, Math.abs(x)); square += x * x;
  }
  const gain = Math.min(.26 / peak, rmsLimit / Math.sqrt(square / samples.length));
  for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, Math.round(32767 * samples[i] * gain), true);
  return bytes;
}
export function renderFieldAudio(spec) {
  const out = new Float64Array(Math.round(spec.duration * rate)), rnd = noise(spec.id);
  if (spec.cue) vocal(out, spec, rnd);
  else fieldEffect(out, spec.id, rnd);
  return pcm(out, spec.rms);
}

export async function writeFieldAudio(root) {
  for (const spec of FIELD_AUDIO) {
    const dir = path.join(root, "sfx", spec.id);
    await fs.mkdir(dir, { recursive: true });
    const output = path.join(dir, "field.wav"), wave = renderFieldAudio(spec);
    try { await fs.writeFile(output, wave, { flag: "wx" }); }
    catch (error) {
      if (error.code !== "EEXIST" || !(await fs.readFile(output)).equals(wave)) throw error;
    }
  }
  return buildAudioManifest({ root });
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = process.argv[2] ?? fileURLToPath(new URL("../public/audio/", import.meta.url));
  const result = await writeFieldAudio(root);
  console.log(FIELD_AUDIO.length + " short cues verified. Inventory " + result.manifest.version);
}

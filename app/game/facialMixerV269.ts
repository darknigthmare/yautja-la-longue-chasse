import { YAUTJA_FACE_DURATIONS_V267, YAUTJA_FACE_REGISTRATION_V267, sampleYautjaFaceV267, yautjaFaceFamilyV267, type YautjaFaceCueV267, type YautjaFaceSampleV267 } from "./facialPerformanceV267.ts";
import type { YautjaVocalCue } from "./systems/yautjaVocalAudio";
import { sampleYautjaSynthClickV285 } from "./systems/yautjaVocalTimingV285.ts";

/** Unit directions in the head's own space, not screen/world coordinates. No saved state. */
export interface YautjaFaceIntentV269 {
  gaze?: { x: number; y: number; weight?: number } | null;
  /** Physical effort from the owning simulation; this does not request or invent a sound. */
  exertion?: number;
}
export interface YautjaFaceVoiceV269 {
  /** The actual receipt, or the stable event object for a deliberately silent preview. */
  token: object;
  cue: YautjaVocalCue;
  /** A rendered take can explicitly carry the same timing as the live synth. */
  clickTiming?: "v285";
  source?: "synth" | "recording";
  age: number;
  duration: number;
}
type Layer = Pick<YautjaFaceSampleV267, "jawOpen" | "throatCompression" | "upperFaceTension" | "browLift" | "leftBlink" | "rightBlink" | "mandibles">;
interface Blend { from: Layer; at: number; audioAt: number; duration: number }
export interface YautjaFaceMixerV269 {
  lastInput?: number; clock: number; paused: boolean;
  dead?: boolean; deathBlend?: { from: YautjaFaceSampleV267; at: number };
  voiceToken?: object; voice: Layer; blend?: Blend;
  gazeX: number; gazeY: number; attention: number; exertion: number;
  observeEvent?: number; observeStarted?: number; blinkEvent?: number; blinkStarted?: number;
  sample?: YautjaFaceSampleV267;
}
const finite = (n: number | undefined, fallback = 0) => Number.isFinite(n) ? n! : fallback;
const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, finite(n)));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const neutral = (): Layer => ({ jawOpen: 0, throatCompression: 0, upperFaceTension: 0, browLift: 0, leftBlink: 0, rightBlink: 0, mandibles: { upperLeft: 0, upperRight: 0, lowerLeft: 0, lowerRight: 0 } });
const neutralFace = (family: YautjaFaceSampleV267["family"]): YautjaFaceSampleV267 => ({ ...neutral(), family, cue: "idle", gazeX: 0, gazeY: 0 });
export function createYautjaFaceMixerV269(): YautjaFaceMixerV269 {
  return { clock: 0, paused: false, voice: neutral(), gazeX: 0, gazeY: 0, attention: 0, exertion: 0 };
}
function blendLayers(from: Layer, to: Layer, t: number): Layer {
  const mix = (a: number, b: number) => a + (b - a) * t;
  return { jawOpen: mix(from.jawOpen, to.jawOpen), throatCompression: mix(from.throatCompression, to.throatCompression),
    upperFaceTension: mix(from.upperFaceTension, to.upperFaceTension), browLift: mix(from.browLift, to.browLift),
    leftBlink: mix(from.leftBlink, to.leftBlink), rightBlink: mix(from.rightBlink, to.rightBlink),
    mandibles: { upperLeft: mix(from.mandibles.upperLeft, to.mandibles.upperLeft), upperRight: mix(from.mandibles.upperRight, to.mandibles.upperRight), lowerLeft: mix(from.mandibles.lowerLeft, to.mandibles.lowerLeft), lowerRight: mix(from.mandibles.lowerRight, to.mandibles.lowerRight) } };
}
function jawLayer(family: YautjaFaceSampleV267["family"], jawOpen: number, throatCompression: number): Layer {
  const amount = jawOpen * YAUTJA_FACE_REGISTRATION_V267[family].spread;
  return { ...neutral(), jawOpen, throatCompression, mandibles: { upperLeft: -.21 * amount, upperRight: .19 * amount, lowerLeft: .30 * amount, lowerRight: -.27 * amount } };
}
function voiceLayer(family: YautjaFaceSampleV267["family"], voice?: YautjaFaceVoiceV269): Layer {
  if (!voice) return neutral();
  if (voice.cue === "click" && (voice.source === "synth" || voice.clickTiming === "v285")) {
    const jawOpen = sampleYautjaSynthClickV285(voice.age) * .38;
    if (!jawOpen) return neutral();
    const layer = jawLayer(family, jawOpen, jawOpen * .52), asymmetry = Math.sin(voice.age * 8) * .09;
    layer.mandibles.upperLeft *= 1 + asymmetry; layer.mandibles.upperRight *= 1 - asymmetry;
    layer.mandibles.lowerLeft *= 1 - asymmetry; layer.mandibles.lowerRight *= 1 + asymmetry;
    return layer;
  }
  if (voice.cue === "breath") {
    // One exhalation follows the *received* sound's duration. Anatomical anchors stay unchanged.
    const u = voice.age / voice.duration, envelope = smooth(u / .16) * (1 - smooth((u - .62) / .38));
    return jawLayer(family, envelope * .065, envelope * .16);
  }
  return sampleYautjaFaceV267({ morph: family, cue: voice.cue, cueAt: 0, now: voice.age / voice.duration * YAUTJA_FACE_DURATIONS_V267[voice.cue], reduceMotion: true });
}
/**
 * Four independent layers: audible expression, gaze, eyelids and physical effort.
 * Scene time owns gaze/blinks/effort; only the voiced layer uses the audio clock.
 * A switch begins at the last displayed pose. Invalid/stopped audio is supplied as no voice,
 * which releases the visible pose in 160 ms instead of replaying the simulation-time cue.
 */
export function sampleYautjaFaceMixerV269(mixer: YautjaFaceMixerV269, args: Parameters<typeof sampleYautjaFaceV267>[0] & {
  voice?: YautjaFaceVoiceV269; observeAt?: number; blinkAt?: number; intent?: YautjaFaceIntentV269; paused?: boolean;
  /** Confirmed simulation life state. A corpse must not keep tracking, breathing or blinking. */
  alive?: boolean;
}): YautjaFaceSampleV267 {
  const now = finite(args.now, mixer.lastInput ?? 0), family = yautjaFaceFamilyV267(args.morph);
  if (mixer.lastInput !== undefined && now < mixer.lastInput) Object.assign(mixer, createYautjaFaceMixerV269(), { lastInput: undefined, voiceToken: undefined, blend: undefined, sample: undefined, observeEvent: undefined, observeStarted: undefined, blinkEvent: undefined, blinkStarted: undefined, dead: undefined, deathBlend: undefined });
  const first = mixer.lastInput === undefined;
  let dt = first || mixer.paused || args.paused ? 0 : Math.max(0, now - mixer.lastInput!);
  if (first) mixer.clock = now; else mixer.clock += dt;
  mixer.lastInput = now; mixer.paused = !!args.paused;
  if (args.alive === false) {
    if (!mixer.dead) {
      mixer.dead = true; mixer.deathBlend = { from: mixer.sample ?? neutralFace(family), at: mixer.clock };
      mixer.voiceToken = undefined; mixer.voice = neutral(); mixer.blend = undefined;
      mixer.gazeX = 0; mixer.gazeY = 0; mixer.attention = 0; mixer.exertion = 0;
      mixer.observeEvent = undefined; mixer.observeStarted = undefined; mixer.blinkEvent = undefined; mixer.blinkStarted = undefined;
    }
    // A bounded relaxation uses scene time, then becomes exactly still. In particular,
    // no periodic idle blink or effort oscillation can animate an unattended corpse.
    const from = mixer.deathBlend!.from, amount = smooth((mixer.clock - mixer.deathBlend!.at) / .24);
    const result: YautjaFaceSampleV267 = amount === 1 ? neutralFace(family) : { ...blendLayers(from, neutral(), amount), family, cue: "idle",
      gazeX: from.gazeX * (1 - amount), gazeY: from.gazeY * (1 - amount) };
    if (args.maskWorn) { result.jawOpen = 0; result.throatCompression = 0; result.mandibles = neutral().mandibles; }
    mixer.sample = result; return result;
  }
  if (mixer.dead) {
    // A fresh life can accept a new receipt, but starts at the last displayed pose.
    // The owning runtime consumes old events; no living layer is restored here.
    mixer.dead = false; mixer.deathBlend = undefined;
    mixer.voice = mixer.sample ? { ...mixer.sample, mandibles: { ...mixer.sample.mandibles } } : neutral();
    mixer.blend = { from: mixer.voice, at: mixer.clock, audioAt: 0, duration: .16 };
    mixer.gazeX = mixer.sample?.gazeX ?? 0; mixer.gazeY = mixer.sample?.gazeY ?? 0;
    mixer.attention = 0; mixer.exertion = 0; dt = 0;
  }
  if (args.paused && mixer.sample) return mixer.sample;
  if (args.observeAt !== mixer.observeEvent) { mixer.observeEvent = args.observeAt; mixer.observeStarted = args.observeAt === undefined ? undefined : mixer.clock + args.observeAt - now; }
  if (args.blinkAt !== mixer.blinkEvent) { mixer.blinkEvent = args.blinkAt; mixer.blinkStarted = args.blinkAt === undefined ? undefined : mixer.clock + args.blinkAt - now; }

  const validVoice = args.voice && Number.isFinite(args.voice.age) && args.voice.age >= 0 && Number.isFinite(args.voice.duration) && args.voice.duration > 0 && args.voice.age < args.voice.duration ? args.voice : undefined;
  const target = voiceLayer(family, validVoice), token = validVoice?.token;
  if (token !== mixer.voiceToken) {
    // The usual 100 ms entry would erase the first 15 ms click attack. Its short
    // entry still begins at the displayed pose and follows the received clock.
    const entryDuration = validVoice?.cue === "click" && (validVoice.source === "synth" || validVoice.clickTiming === "v285") ? .015 : .10;
    mixer.blend = first ? undefined : { from: mixer.voice, at: mixer.clock, audioAt: validVoice?.age ?? 0, duration: token ? entryDuration : .16 };
    mixer.voiceToken = token;
  }
  if (mixer.blend) {
    const blendAge = validVoice ? Math.max(0, validVoice.age - mixer.blend.audioAt) : mixer.clock - mixer.blend.at;
    const amount = smooth(blendAge / mixer.blend.duration);
    mixer.voice = blendLayers(mixer.blend.from, target, amount);
    if (amount === 1) mixer.blend = undefined;
  } else mixer.voice = target;

  const observe = sampleYautjaFaceV267({ morph: family, cue: mixer.observeStarted === undefined ? "idle" : "observe", cueAt: mixer.observeStarted, now: mixer.clock, reduceMotion: true });
  const gaze = args.intent?.gaze, weight = gaze ? clamp(gaze.weight ?? 1) : 0;
  const aimX = gaze ? clamp(gaze.x, -1, 1) * weight : observe.gazeX, aimY = gaze ? clamp(gaze.y, -1, 1) * weight : observe.gazeY;
  const attention = gaze ? weight : observe.browLift / .15;
  const follow = 1 - Math.exp(-dt / .085);
  mixer.gazeX += (aimX - mixer.gazeX) * follow; mixer.gazeY += (aimY - mixer.gazeY) * follow; mixer.attention += (attention - mixer.attention) * follow;
  const effort = clamp(args.intent?.exertion ?? 0), effortFollow = 1 - Math.exp(-dt / (effort > mixer.exertion ? .18 : .42));
  mixer.exertion += (effort - mixer.exertion) * effortFollow;
  const breathCycle = args.reduceMotion ? .5 : .35 + .65 * Math.sin(mixer.clock * Math.PI * .85) ** 2;
  const physical = jawLayer(family, mixer.exertion * .04 * breathCycle, mixer.exertion * .12 * breathCycle);
  const eyelids = sampleYautjaFaceV267({ morph: family, cue: mixer.blinkStarted === undefined ? "idle" : "blink", cueAt: mixer.blinkStarted, now: mixer.clock, reduceMotion: args.reduceMotion });
  const voice = mixer.voice, jawFromEffort = Math.max(0, physical.jawOpen - voice.jawOpen), effortShare = physical.jawOpen ? jawFromEffort / physical.jawOpen : 0;
  const masked = !!args.maskWorn, activeGesture: YautjaFaceCueV267 = observe.browLift > .001 ? "observe" : mixer.blinkStarted !== undefined && mixer.clock >= mixer.blinkStarted && mixer.clock - mixer.blinkStarted < YAUTJA_FACE_DURATIONS_V267.blink ? "blink" : "idle";
  const result: YautjaFaceSampleV267 = { family, cue: validVoice && validVoice.cue !== "breath" ? validVoice.cue : activeGesture,
    leftBlink: clamp(Math.max(eyelids.leftBlink, voice.leftBlink)), rightBlink: clamp(Math.max(eyelids.rightBlink, voice.rightBlink)),
    gazeX: mixer.gazeX, gazeY: mixer.gazeY, browLift: clamp(mixer.attention * .15 + voice.browLift, -.15, .15),
    upperFaceTension: clamp(voice.upperFaceTension + mixer.attention * .18 + mixer.exertion * .08),
    jawOpen: masked ? 0 : clamp(voice.jawOpen + jawFromEffort), throatCompression: masked ? 0 : clamp(Math.max(voice.throatCompression, physical.throatCompression)),
    mandibles: { upperLeft: masked ? 0 : voice.mandibles.upperLeft + physical.mandibles.upperLeft * effortShare, upperRight: masked ? 0 : voice.mandibles.upperRight + physical.mandibles.upperRight * effortShare, lowerLeft: masked ? 0 : voice.mandibles.lowerLeft + physical.mandibles.lowerLeft * effortShare, lowerRight: masked ? 0 : voice.mandibles.lowerRight + physical.mandibles.lowerRight * effortShare } };
  mixer.sample = result; return result;
}
